export class PlayingState {
  constructor({
    stateManager,
    levelStates,
    inputManager,
    titleScreen,
    levelScreen,
    onLevelComplete,
  }) {
    this.stateManager = stateManager;
    this.levelStates = levelStates;
    this.inputManager = inputManager;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.onLevelComplete = onLevelComplete;
    this.currentLevelName = null;
    this.preserveCurrentLevel = false;
  }

  get currentLevel() {
    return this.currentLevelName
      ? this.levelStates.get(this.currentLevelName)
      : null;
  }

  startLevel(levelName) {
    if (!this.levelStates.has(levelName)) {
      throw new Error(`No level named "${levelName}" is registered.`);
    }

    this.currentLevelName = levelName;
    this.preserveCurrentLevel = false;
    this.stateManager.changeTo("PLAYING");
  }

  enter() {
    if (this.preserveCurrentLevel && this.currentLevel) {
      this.preserveCurrentLevel = false;
      this.inputManager.clear();
      this.titleScreen.hidden = true;
      this.levelScreen.hidden = false;
      this.levelScreen.focus();
      return;
    }

    const level = this.currentLevel;
    if (!level) {
      throw new Error("A level must be selected before entering PLAYING.");
    }

    level.onLevelComplete = () =>
      this.onLevelComplete(this.currentLevelName, level);
    level.enter();
    this.inputManager.clear();
  }

  update(deltaTime, elapsedTime) {
    this.currentLevel?.update(deltaTime, elapsedTime);
  }

  render(renderer) {
    this.currentLevel?.render(renderer);
  }

  pause() {
    if (this.stateManager.currentName !== "PLAYING" || !this.currentLevel) {
      return;
    }

    this.preserveCurrentLevel = true;
    this.inputManager.clear();
    this.stateManager.changeTo("PAUSED");
  }

  resume() {
    if (this.stateManager.currentName !== "PAUSED" || !this.currentLevel) {
      return;
    }

    this.preserveCurrentLevel = true;
    this.stateManager.changeTo("PLAYING");
  }

  restartFromPause() {
    if (this.stateManager.currentName !== "PAUSED" || !this.currentLevel) {
      return;
    }

    this.currentLevel.restartLevel();
    this.resume();
  }

  restart() {
    if (
      !this.currentLevel ||
      !["PLAYING", "PAUSED"].includes(this.stateManager.currentName)
    ) {
      return;
    }

    this.currentLevel.restartLevel();
    if (this.stateManager.currentName === "PAUSED") {
      this.resume();
      return;
    }
    this.inputManager.clear();
  }

  discardCurrentLevel(clearSelection = true) {
    this.preserveCurrentLevel = false;
    this.currentLevel?.exit();
    this.inputManager.clear();
    if (clearSelection) {
      this.currentLevelName = null;
    }
  }

  exit() {
    if (!this.preserveCurrentLevel) {
      this.currentLevel?.exit();
    }
  }
}
