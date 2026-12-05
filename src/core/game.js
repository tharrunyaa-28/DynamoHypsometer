import { GAME_CONFIG } from "../config.js";
import { AssetManager } from "./asset-manager.js";
import { AudioManager } from "./audio-manager.js";
import { GameLoop } from "./game-loop.js";
import { InputManager } from "./input-manager.js";
import { PlayingState } from "./playing-state.js";
import { ProgressStore } from "./progress-store.js";
import { Renderer } from "./renderer.js";
import { StateManager } from "./state-manager.js";
import { GameplayHud } from "../ui/gameplay-hud.js";
import { LevelSelectState } from "../ui/level-select-state.js";
import {
  GameOverState,
  LevelCompleteState,
  PausedState,
} from "../ui/navigation-states.js";
import { TitleScreenState } from "../ui/title-screen-state.js";
import { GuidedStarterLevelState } from "../levels/guided-starter-level.js";
import { IndustrialTurbinePitState } from "../levels/industrial-turbine-pit.js";
import { DualTargetSplitLaneState } from "../levels/dual-target-split-lane.js";

export class Game {
  constructor({ canvas, controls }, config = GAME_CONFIG) {
    this.renderer = new Renderer(canvas, config);
    this.inputManager = new InputManager(window, canvas, this.renderer.camera);
    this.assetManager = new AssetManager();
    this.gameplayHud = new GameplayHud(controls.gameplayHud);
    this.progressStore = new ProgressStore(window.localStorage);
    this.audioSettings = { muted: false, volume: 0.6 };
    this.audioManager = new AudioManager({
      settings: this.audioSettings,
      onStatus: (status) => {
        controls.audioStatus.textContent = status;
      },
    });
    this.stateManager = new StateManager();
    this.gameLoop = new GameLoop({
      update: (deltaTime, elapsedTime) => this.update(deltaTime, elapsedTime),
      render: () => this.render(),
      maxDeltaTime: config.loop.maxDeltaTime,
    });

    const levelControls = {
      titleScreen: controls.titleScreen,
      levelScreen: controls.levelScreen,
      levelIndex: controls.levelIndex,
      levelHeading: controls.levelHeading,
      environmentSubtitle: controls.environmentSubtitle,
      environmentWarning: controls.environmentWarning,
      environmentNote: controls.environmentNote,
      backButton: controls.backButton,
      onReturnToTitle: () => this.stateManager.changeTo("MAIN_MENU"),
      inputManager: this.inputManager,
      audioManager: this.audioManager,
      gameplayHud: this.gameplayHud,
      levelCompleteDialog: controls.levelCompleteDialog,
      restartButton: controls.restartButton,
      completeTitleButton: controls.completeTitleButton,
    };
    const levelStates = new Map([
      ["turbine-pit", new IndustrialTurbinePitState(levelControls)],
      ["guided-starter", new GuidedStarterLevelState(levelControls)],
      ["dual-target", new DualTargetSplitLaneState(levelControls)],
    ]);

    this.playingState = new PlayingState({
      stateManager: this.stateManager,
      levelStates,
      inputManager: this.inputManager,
      titleScreen: controls.titleScreen,
      levelScreen: controls.levelScreen,
      onLevelComplete: (levelName) => this.completeLevel(levelName),
    });

    this.titleScreenState = new TitleScreenState(controls, {
      onStartGame: (levelName) => this.startLevel(levelName),
      onLevelSelect: () => this.stateManager.changeTo("LEVEL_SELECT"),
      audioSettings: this.audioSettings,
      onAudioSettingsChange: () => this.audioManager.applySettings(),
    });
    this.levelSelectState = new LevelSelectState({
      screen: controls.levelSelectScreen,
      titleScreen: controls.titleScreen,
      levelScreen: controls.levelScreen,
      backButton: controls.levelSelectBackButton,
      guidedStartButton: controls.guidedStartButton,
      turbinePitButton: controls.turbinePitButton,
      dualTargetButton: controls.dualTargetButton,
      guidedStatus: controls.guidedStatus,
      dualTargetStatus: controls.dualTargetStatus,
      progressStore: this.progressStore,
      onSelectLevel: (levelName) => {
        if (levelName === null) {
          this.stateManager.changeTo("MAIN_MENU");
          return;
        }
        this.startLevel(levelName);
      },
    });
    this.pausedState = new PausedState({
      screen: controls.pauseScreen,
      resumeButton: controls.resumeButton,
      restartButton: controls.pauseRestartButton,
      menuButton: controls.pauseMenuButton,
      playingState: this.playingState,
      audioManager: this.audioManager,
      onMainMenu: () => this.stateManager.changeTo("MAIN_MENU"),
    });
    this.levelCompleteState = new LevelCompleteState({
      dialog: controls.levelCompleteDialog,
      restartButton: controls.restartButton,
      nextLevelButton: controls.nextLevelButton,
      mainMenuButton: controls.completeTitleButton,
      objectiveSummary: controls.completedObjectives,
      progressStore: this.progressStore,
      playingState: this.playingState,
      titleScreen: controls.titleScreen,
      levelScreen: controls.levelScreen,
      levelSelectScreen: controls.levelSelectScreen,
      pauseScreen: controls.pauseScreen,
      gameplayHud: this.gameplayHud,
      onMainMenu: () => this.stateManager.changeTo("MAIN_MENU"),
    });
    this.gameOverState = new GameOverState({
      dialog: controls.gameOverDialog,
      retryButton: controls.retryButton,
      mainMenuButton: controls.gameOverMenuButton,
      playingState: this.playingState,
      titleScreen: controls.titleScreen,
      levelScreen: controls.levelScreen,
      levelSelectScreen: controls.levelSelectScreen,
      pauseScreen: controls.pauseScreen,
      gameplayHud: this.gameplayHud,
      onMainMenu: () => this.stateManager.changeTo("MAIN_MENU"),
    });

    this.stateManager.register("MAIN_MENU", this.titleScreenState);
    this.stateManager.register("LEVEL_SELECT", this.levelSelectState);
    this.stateManager.register("PLAYING", this.playingState);
    this.stateManager.register("PAUSED", this.pausedState);
    this.stateManager.register("LEVEL_COMPLETE", this.levelCompleteState);
    this.stateManager.register("GAME_OVER", this.gameOverState);
    this.onGlobalKeyDown = (event) => {
      if (event.code !== "Escape") {
        return;
      }
      if (this.stateManager.currentName === "PLAYING") {
        event.preventDefault();
        this.playingState.pause();
      } else if (this.stateManager.currentName === "PAUSED") {
        event.preventDefault();
        this.playingState.resume();
      }
    };
    this.initialized = false;
    this.destroyed = false;
  }

  initialize() {
    if (this.destroyed) {
      throw new Error("A destroyed game instance cannot be initialized.");
    }
    if (this.initialized) {
      return this;
    }

    this.audioManager.attachTo(window);
    window.addEventListener("keydown", this.onGlobalKeyDown);
    this.stateManager.changeTo("MAIN_MENU");
    this.gameLoop.start();
    this.initialized = true;
    return this;
  }

  startLevel(levelName) {
    if (!this.progressStore.isUnlocked(levelName)) {
      throw new Error(`Level "${levelName}" is locked.`);
    }
    this.playingState.startLevel(levelName);
  }

  completeLevel(levelName) {
    this.audioManager.play("levelComplete");
    this.progressStore.markCompleted(levelName);
    this.levelCompleteState.setCompletedLevel(levelName);
    this.stateManager.changeTo("LEVEL_COMPLETE");
  }

  showGameOver() {
    const levelName = this.playingState.currentLevelName;
    if (!levelName) {
      throw new Error("Game Over is only available after a level has started.");
    }
    this.gameOverState.setRetryTarget(levelName);
    if (this.stateManager.currentName === "PAUSED") {
      this.playingState.discardCurrentLevel(false);
    }
    this.stateManager.changeTo("GAME_OVER");
  }

  update(deltaTime, elapsedTime) {
    this.stateManager.update(deltaTime, elapsedTime);
  }

  render() {
    this.renderer.beginFrame();
    this.stateManager.render(this.renderer);
    this.renderer.renderDebugOverlay();
  }

  destroy() {
    if (this.destroyed) {
      return;
    }

    window.removeEventListener("keydown", this.onGlobalKeyDown);
    this.gameLoop.stop();
    this.stateManager.dispose();
    this.playingState.discardCurrentLevel(false);
    this.audioManager.dispose();
    this.inputManager.dispose();
    this.assetManager.dispose();
    this.renderer.dispose();
    this.gameplayHud.hide();
    this.initialized = false;
    this.destroyed = true;
  }
}
