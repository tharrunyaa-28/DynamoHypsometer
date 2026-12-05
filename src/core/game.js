import { GAME_CONFIG } from "../config.js";
import { AssetManager } from "./asset-manager.js";
import { GameLoop } from "./game-loop.js";
import { InputManager } from "./input-manager.js";
import { Renderer } from "./renderer.js";
import { StateManager } from "./state-manager.js";
import { GameplayHud } from "../ui/gameplay-hud.js";
import { TitleScreenState } from "../ui/title-screen-state.js";
import { IndustrialTurbinePitState } from "../levels/industrial-turbine-pit.js";

export class Game {
  constructor({ canvas, controls }, config = GAME_CONFIG) {
    this.renderer = new Renderer(canvas, config);
    this.inputManager = new InputManager(window, canvas, this.renderer.camera);
    this.assetManager = new AssetManager();
    this.gameplayHud = new GameplayHud(controls.gameplayHud);
    this.stateManager = new StateManager();
    this.gameLoop = new GameLoop({
      update: (deltaTime, elapsedTime) => this.update(deltaTime, elapsedTime),
      render: () => this.render(),
      maxDeltaTime: config.loop.maxDeltaTime,
    });
    this.stateManager.register(
      "title-screen",
      new TitleScreenState(controls, () => this.stateManager.changeTo("turbine-pit")),
    );
    this.stateManager.register(
      "turbine-pit",
      new IndustrialTurbinePitState({
        titleScreen: controls.titleScreen,
        levelScreen: controls.levelScreen,
        backButton: controls.backButton,
        onReturnToTitle: () => this.stateManager.changeTo("title-screen"),
        inputManager: this.inputManager,
        gameplayHud: this.gameplayHud,
      }),
    );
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

    this.stateManager.changeTo("title-screen");
    this.gameLoop.start();
    this.initialized = true;
    return this;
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

    this.gameLoop.stop();
    this.stateManager.dispose();
    this.inputManager.dispose();
    this.assetManager.dispose();
    this.renderer.dispose();
    this.gameplayHud.hide();
    this.initialized = false;
    this.destroyed = true;
  }
}
