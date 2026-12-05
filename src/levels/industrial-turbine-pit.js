import { renderIndustrialTurbinePit } from "../systems/industrial-environment.js";
import { Player } from "../entities/player.js";
import { TURBINE_PIT_LAYOUT } from "./turbine-pit-layout.js";

export class IndustrialTurbinePitState {
  constructor({ titleScreen, levelScreen, backButton, onReturnToTitle, inputManager }) {
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.backButton = backButton;
    this.onReturnToTitle = onReturnToTitle;
    this.inputManager = inputManager;
    this.player = new Player(TURBINE_PIT_LAYOUT.spawn);
    this.active = false;
    this.onBack = () => this.onReturnToTitle();
  }

  enter() {
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = false;
    this.player.reset();
    if (this.active) {
      return;
    }
    this.backButton.addEventListener("click", this.onBack);
    this.active = true;
  }

  update(deltaTime) {
    this.player.update(deltaTime, this.inputManager, TURBINE_PIT_LAYOUT.platforms);
  }

  render(renderer) {
    renderIndustrialTurbinePit(renderer, (draw) => this.player.render(draw));
  }

  exit() {
    this.levelScreen.hidden = true;
    this.titleScreen.hidden = false;
    if (!this.active) {
      return;
    }
    this.backButton.removeEventListener("click", this.onBack);
    this.active = false;
  }
}
