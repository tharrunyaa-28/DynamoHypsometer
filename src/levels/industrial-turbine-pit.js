import { renderIndustrialTurbinePit } from "../systems/industrial-environment.js";

export class IndustrialTurbinePitState {
  constructor({ titleScreen, levelScreen, backButton, onReturnToTitle }) {
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.backButton = backButton;
    this.onReturnToTitle = onReturnToTitle;
    this.active = false;
    this.onBack = () => this.onReturnToTitle();
  }

  enter() {
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = false;
    if (this.active) {
      return;
    }
    this.backButton.addEventListener("click", this.onBack);
    this.active = true;
  }

  render(renderer) {
    renderIndustrialTurbinePit(renderer);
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
