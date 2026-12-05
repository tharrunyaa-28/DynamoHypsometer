export class LevelSelectState {
  constructor({
    screen,
    titleScreen,
    levelScreen,
    backButton,
    storyLevelButtons,
    turbinePitButton,
    progressStore,
    onSelectLevel,
  }) {
    this.screen = screen;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.backButton = backButton;
    this.storyLevelButtons = storyLevelButtons;
    this.turbinePitButton = turbinePitButton;
    this.progressStore = progressStore;
    this.onSelectLevel = onSelectLevel;
    this.active = false;
    this.levelButtonHandlers = storyLevelButtons.map(({ levelId, button }) => ({
      button,
      onStart: () => this.onSelectLevel(levelId),
    }));
    this.onStartTurbinePit = () => this.onSelectLevel("turbine-pit");
    this.onBack = () => this.onSelectLevel(null);
  }

  enter() {
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = true;
    this.screen.hidden = false;
    this.updateProgressLabels();
    if (this.active) {
      return;
    }

    for (const { button, onStart } of this.levelButtonHandlers) {
      button.addEventListener("click", onStart);
    }
    this.turbinePitButton.addEventListener("click", this.onStartTurbinePit);
    this.backButton.addEventListener("click", this.onBack);
    this.active = true;
    this.storyLevelButtons[0].button.focus();
  }

  updateProgressLabels() {
    for (const { levelId, label, button, status } of this.storyLevelButtons) {
      const unlocked = this.progressStore.isUnlocked(levelId);
      const complete = this.progressStore.isCompleted(levelId);
      const statusText = complete ? "COMPLETE" : unlocked ? "UNLOCKED" : "LOCKED";
      status.textContent = statusText;
      button.disabled = !unlocked;
      button.setAttribute(
        "aria-label",
        `${label}, ${statusText.toLowerCase()}`,
      );
    }
  }

  exit() {
    this.screen.hidden = true;
    if (!this.active) {
      return;
    }

    for (const { button, onStart } of this.levelButtonHandlers) {
      button.removeEventListener("click", onStart);
    }
    this.turbinePitButton.removeEventListener("click", this.onStartTurbinePit);
    this.backButton.removeEventListener("click", this.onBack);
    this.active = false;
  }
}
