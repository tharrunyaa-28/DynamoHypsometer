import { GAME_CONFIG } from "../config.js";
import { MenuPageState } from "../ui/menu-page-state.js";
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
import { ReturnMenuConfirmation } from "../ui/return-menu-confirmation.js";
import { TitleScreenState } from "../ui/title-screen-state.js";
import { GuidedStarterLevelState } from "../levels/guided-starter-level.js";
import { IndustrialTurbinePitState } from "../levels/industrial-turbine-pit.js";
import { DualTargetSplitLaneState } from "../levels/dual-target-split-lane.js";
import { ADVANCED_LEVEL_DEFINITIONS } from "../levels/advanced-levels.js";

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
      onReturnToTitle: () => this.requestMainMenu(),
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
      ...ADVANCED_LEVEL_DEFINITIONS.map((definition) => [
        definition.id,
        new DualTargetSplitLaneState(levelControls, definition),
      ]),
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
      onInstructions: () => this.stateManager.changeTo("INSTRUCTIONS"),
      onControls: () => this.stateManager.changeTo("CONTROLS"),
      audioSettings: this.audioSettings,
      onAudioSettingsChange: () => this.audioManager.applySettings(),
    });
    this.instructionsScreenState = new MenuPageState({
      screen: controls.instructionsScreen,
      backButton: controls.instructionsBackButton,
      titleScreen: controls.titleScreen,
      onBack: () => {
        this.titleScreenState.rememberFocus(controls.instructionsButton);
        this.stateManager.changeTo("MAIN_MENU");
      },
    });
    this.controlsScreenState = new MenuPageState({
      screen: controls.controlsScreen,
      backButton: controls.controlsBackButton,
      titleScreen: controls.titleScreen,
      onBack: () => {
        this.titleScreenState.rememberFocus(controls.controlsButton);
        this.stateManager.changeTo("MAIN_MENU");
      },
    });
    this.levelSelectState = new LevelSelectState({
      screen: controls.levelSelectScreen,
      titleScreen: controls.titleScreen,
      levelScreen: controls.levelScreen,
      backButton: controls.levelSelectBackButton,
      storyLevelButtons: controls.storyLevelButtons,
      turbinePitButton: controls.turbinePitButton,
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
      onMainMenu: () => this.requestMainMenu(),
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
      onMainMenu: () => this.requestMainMenu(),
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
      onMainMenu: () => this.requestMainMenu(),
    });

    this.returnMenuConfirmation = new ReturnMenuConfirmation({
      dialog: controls.returnMenuDialog,
      confirmButton: controls.confirmReturnMenuButton,
      cancelButton: controls.cancelReturnMenuButton,
    });
    this.stateManager.register("MAIN_MENU", this.titleScreenState);
    this.stateManager.register("LEVEL_SELECT", this.levelSelectState);
    this.stateManager.register("INSTRUCTIONS", this.instructionsScreenState);
    this.stateManager.register("CONTROLS", this.controlsScreenState);
    this.stateManager.register("PLAYING", this.playingState);
    this.stateManager.register("PAUSED", this.pausedState);
    this.stateManager.register("LEVEL_COMPLETE", this.levelCompleteState);
    this.stateManager.register("GAME_OVER", this.gameOverState);
    this.onGlobalKeyDown = (event) => {
      if (this.returnMenuConfirmation.isOpen) {
        if (event.code === "Escape") {
          event.preventDefault();
          this.returnMenuConfirmation.cancel();
        }
        return;
      }
      if (event.code === "Escape" && this.stateManager.currentName === "PLAYING") {
        event.preventDefault();
        this.playingState.pause();
      } else if (event.code === "Escape" && this.stateManager.currentName === "PAUSED") {
        event.preventDefault();
        this.playingState.resume();
      } else if (
        event.code === "KeyR" &&
        !event.repeat &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        ["PLAYING", "PAUSED"].includes(this.stateManager.currentName)
      ) {
        event.preventDefault();
        this.playingState.restart();
      }
    };
    this.onWindowBlur = () => {
      this.inputManager.clear();
      if (
        this.stateManager.currentName === "PLAYING" &&
        !this.returnMenuConfirmation.isOpen
      ) {
        this.playingState.pause();
      }
    };
    this.onVisibilityChange = () => {
      if (document.hidden) {
        this.onWindowBlur();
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
    window.addEventListener("blur", this.onWindowBlur);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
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
    if (this.returnMenuConfirmation.isOpen) {
      return;
    }
    this.stateManager.update(deltaTime, elapsedTime);
  }

  requestMainMenu() {
    const wasPlaying = this.stateManager.currentName === "PLAYING";
    return this.returnMenuConfirmation.request({
      onOpen: () => {
        this.inputManager.clear();
        if (wasPlaying) {
          this.audioManager.pauseGameplay();
        }
      },
      onCancel: () => {
        this.inputManager.clear();
        if (wasPlaying) {
          this.audioManager.resumeGameplay();
        }
      },
      onConfirm: () => {
        this.playingState.discardCurrentLevel();
        this.stateManager.changeTo("MAIN_MENU");
      },
    });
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
    window.removeEventListener("blur", this.onWindowBlur);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.gameLoop.stop();
    this.returnMenuConfirmation.dispose();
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
