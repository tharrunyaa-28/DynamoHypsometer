export class MenuPageState {
  constructor({ screen, backButton, titleScreen, onBack }) {
    this.screen = screen;
    this.backButton = backButton;
    this.titleScreen = titleScreen;
    this.onBack = onBack;
    this.onBackClick = () => this.onBack();
  }

  enter() {
    this.titleScreen.hidden = true;
    this.screen.hidden = false;
    this.backButton.addEventListener("click", this.onBackClick);
    this.backButton.focus();
  }

  exit() {
    this.backButton.removeEventListener("click", this.onBackClick);
    this.screen.hidden = true;
  }

  render(renderer) {
    renderer.renderTitleBackground();
    renderer.renderWorld();
    renderer.renderForeground();
  }
}
