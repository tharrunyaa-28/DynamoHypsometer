export class TitleScreenState {
  constructor(
    { startButton, instructionsButton, instructionsPanel, screenMessage, titleScreen, levelScreen },
    onStart,
  ) {
    this.startButton = startButton;
    this.instructionsButton = instructionsButton;
    this.instructionsPanel = instructionsPanel;
    this.screenMessage = screenMessage;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.onStartGame = onStart;
    this.active = false;
    this.onStart = () => this.onStartGame();
    this.onToggleInstructions = () => this.toggleInstructions();
  }

  enter() {
    this.titleScreen.hidden = false;
    this.levelScreen.hidden = true;
    if (this.active) {
      return;
    }

    this.startButton.addEventListener("click", this.onStart);
    this.instructionsButton.addEventListener("click", this.onToggleInstructions);
    this.active = true;
  }

  toggleInstructions() {
    const isExpanded = this.instructionsButton.getAttribute("aria-expanded") === "true";
    this.instructionsButton.setAttribute("aria-expanded", String(!isExpanded));
    this.instructionsPanel.hidden = isExpanded;
    this.screenMessage.textContent = isExpanded ? "A NEW SIGNAL AWAITS" : "FIELD NOTES OPEN";
  }

  render(renderer) {
    renderer.renderTitleBackground();
    renderer.renderWorld();
    renderer.renderForeground();
  }

  exit() {
    if (!this.active) {
      return;
    }

    this.startButton.removeEventListener("click", this.onStart);
    this.instructionsButton.removeEventListener("click", this.onToggleInstructions);
    this.active = false;
  }
}
