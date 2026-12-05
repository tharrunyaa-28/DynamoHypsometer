export class TitleScreenState {
  constructor(
    {
      startButton,
      menuActions,
      instructionsButton,
      instructionsPanel,
      screenMessage,
      titleScreen,
      levelScreen,
      levelSelection,
      guidedStartButton,
      turbinePitButton,
      dualTargetButton,
      levelSelectBackButton,
    },
    onStart,
  ) {
    this.startButton = startButton;
    this.menuActions = menuActions;
    this.instructionsButton = instructionsButton;
    this.instructionsPanel = instructionsPanel;
    this.screenMessage = screenMessage;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.levelSelection = levelSelection;
    this.guidedStartButton = guidedStartButton;
    this.turbinePitButton = turbinePitButton;
    this.dualTargetButton = dualTargetButton;
    this.levelSelectBackButton = levelSelectBackButton;
    this.onStartGame = onStart;
    this.active = false;
    this.returnFocusOnEnter = false;
    this.onStart = () => this.showLevelSelection();
    this.onStartGuided = () => this.startLevel("guided-starter");
    this.onStartTurbinePit = () => this.startLevel("turbine-pit");
    this.onStartDualTarget = () => this.startLevel("dual-target");
    this.onBackToMenu = () => this.showMenu();
    this.onToggleInstructions = () => this.toggleInstructions();
  }

  enter() {
    this.titleScreen.hidden = false;
    this.levelScreen.hidden = true;
    this.levelSelection.hidden = true;
    this.menuActions.hidden = false;
    this.instructionsPanel.hidden = true;
    this.instructionsButton.setAttribute("aria-expanded", "false");
    this.startButton.setAttribute("aria-expanded", "false");
    this.screenMessage.textContent = "A NEW SIGNAL AWAITS";
    if (this.active) {
      return;
    }

    this.startButton.addEventListener("click", this.onStart);
    this.guidedStartButton.addEventListener("click", this.onStartGuided);
    this.turbinePitButton.addEventListener("click", this.onStartTurbinePit);
    this.dualTargetButton?.addEventListener("click", this.onStartDualTarget);
    this.levelSelectBackButton.addEventListener("click", this.onBackToMenu);
    this.instructionsButton.addEventListener("click", this.onToggleInstructions);
    this.active = true;
    if (this.returnFocusOnEnter) {
      this.startButton.focus();
      this.returnFocusOnEnter = false;
    }
  }

  showLevelSelection() {
    this.instructionsPanel.hidden = true;
    this.instructionsButton.setAttribute("aria-expanded", "false");
    this.menuActions.hidden = true;
    this.levelSelection.hidden = false;
    this.startButton.setAttribute("aria-expanded", "true");
    this.screenMessage.textContent = "SELECT A TRAINING ROUTE";
    this.guidedStartButton.focus();
  }

  showMenu() {
    this.levelSelection.hidden = true;
    this.menuActions.hidden = false;
    this.startButton.setAttribute("aria-expanded", "false");
    this.screenMessage.textContent = "A NEW SIGNAL AWAITS";
    this.startButton.focus();
  }

  startLevel(levelName) {
    this.levelSelection.hidden = true;
    this.returnFocusOnEnter = true;
    this.onStartGame(levelName);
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
    this.guidedStartButton.removeEventListener("click", this.onStartGuided);
    this.turbinePitButton.removeEventListener("click", this.onStartTurbinePit);
    this.dualTargetButton?.removeEventListener("click", this.onStartDualTarget);
    this.levelSelectBackButton.removeEventListener("click", this.onBackToMenu);
    this.instructionsButton.removeEventListener("click", this.onToggleInstructions);
    this.active = false;
  }
}
