export class LevelSelectState {
  constructor({
    screen,
    titleScreen,
    levelScreen,
    backButton,
    guidedStartButton,
    turbinePitButton,
    dualTargetButton,
    guidedStatus,
    dualTargetStatus,
    progressStore,
    onSelectLevel,
  }) {
    this.screen = screen;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.backButton = backButton;
    this.guidedStartButton = guidedStartButton;
    this.turbinePitButton = turbinePitButton;
    this.dualTargetButton = dualTargetButton;
    this.guidedStatus = guidedStatus;
    this.dualTargetStatus = dualTargetStatus;
    this.progressStore = progressStore;
    this.onSelectLevel = onSelectLevel;
    this.active = false;
    this.onStartGuided = () => this.onSelectLevel("guided-starter");
    this.onStartTurbinePit = () => this.onSelectLevel("turbine-pit");
    this.onStartDualTarget = () => this.onSelectLevel("dual-target");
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

    this.guidedStartButton.addEventListener("click", this.onStartGuided);
    this.turbinePitButton.addEventListener("click", this.onStartTurbinePit);
    this.dualTargetButton.addEventListener("click", this.onStartDualTarget);
    this.backButton.addEventListener("click", this.onBack);
    this.active = true;
    this.guidedStartButton.focus();
  }

  updateProgressLabels() {
    const guidedComplete = this.progressStore.isCompleted("guided-starter");
    const dualTargetUnlocked = this.progressStore.isUnlocked("dual-target");
    const dualTargetComplete = this.progressStore.isCompleted("dual-target");
    this.guidedStatus.textContent = guidedComplete ? "COMPLETE" : "UNLOCKED";
    this.dualTargetStatus.textContent = !dualTargetUnlocked
      ? "LOCKED"
      : dualTargetComplete
        ? "COMPLETE"
        : "UNLOCKED";
    this.dualTargetButton.disabled = !dualTargetUnlocked;
    this.dualTargetButton.setAttribute(
      "aria-label",
      `Level 2 dual-target challenge, ${this.dualTargetStatus.textContent.toLowerCase()}`,
    );
  }

  exit() {
    this.screen.hidden = true;
    if (!this.active) {
      return;
    }

    this.guidedStartButton.removeEventListener("click", this.onStartGuided);
    this.turbinePitButton.removeEventListener("click", this.onStartTurbinePit);
    this.dualTargetButton.removeEventListener("click", this.onStartDualTarget);
    this.backButton.removeEventListener("click", this.onBack);
    this.active = false;
  }
}
