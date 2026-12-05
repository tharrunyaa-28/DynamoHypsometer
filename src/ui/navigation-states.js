const NEXT_LEVEL = new Map([
  ["guided-starter", "dual-target"],
  ["dual-target", "triple-cascade"],
  ["triple-cascade", "pressure-maze"],
  ["pressure-maze", "core-ascent"],
]);

export class PausedState {
  constructor({
    screen,
    resumeButton,
    restartButton,
    menuButton,
    playingState,
    audioManager,
    onMainMenu,
  }) {
    this.screen = screen;
    this.resumeButton = resumeButton;
    this.restartButton = restartButton;
    this.menuButton = menuButton;
    this.playingState = playingState;
    this.audioManager = audioManager;
    this.onMainMenu = onMainMenu;
    this.active = false;
    this.onResume = () => this.playingState.resume();
    this.onRestart = () => this.playingState.restartFromPause();
    this.onMenu = () => this.onMainMenu();
  }

  enter() {
    this.screen.hidden = false;
    this.playingState.levelScreen.inert = true;
    this.audioManager.pauseGameplay();
    if (this.active) {
      return;
    }
    this.resumeButton.addEventListener("click", this.onResume);
    this.restartButton.addEventListener("click", this.onRestart);
    this.menuButton.addEventListener("click", this.onMenu);
    this.active = true;
    this.resumeButton.focus();
  }

  render(renderer) {
    this.playingState.render(renderer);
  }

  exit() {
    this.screen.hidden = true;
    this.playingState.levelScreen.inert = false;
    this.audioManager.resumeGameplay();
    if (!this.active) {
      return;
    }
    this.resumeButton.removeEventListener("click", this.onResume);
    this.restartButton.removeEventListener("click", this.onRestart);
    this.menuButton.removeEventListener("click", this.onMenu);
    this.active = false;
  }
}

export class LevelCompleteState {
  constructor({
    dialog,
    restartButton,
    nextLevelButton,
    mainMenuButton,
    objectiveSummary,
    progressStore,
    playingState,
    titleScreen,
    levelScreen,
    levelSelectScreen,
    pauseScreen,
    gameplayHud,
    onMainMenu,
  }) {
    this.dialog = dialog;
    this.restartButton = restartButton;
    this.nextLevelButton = nextLevelButton;
    this.mainMenuButton = mainMenuButton;
    this.objectiveSummary = objectiveSummary;
    this.progressStore = progressStore;
    this.playingState = playingState;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.levelSelectScreen = levelSelectScreen;
    this.pauseScreen = pauseScreen;
    this.gameplayHud = gameplayHud;
    this.onMainMenu = onMainMenu;
    this.completedLevelName = null;
    this.onRestart = () => this.playingState.startLevel(this.completedLevelName);
    this.onNextLevel = () =>
      this.playingState.startLevel(NEXT_LEVEL.get(this.completedLevelName));
    this.onMenu = () => this.onMainMenu();
    this.onCancel = (event) => event.preventDefault();
  }

  setCompletedLevel(levelName) {
    if (!this.playingState.levelStates.has(levelName)) {
      throw new Error(`Cannot show completion for unknown level "${levelName}".`);
    }
    this.completedLevelName = levelName;
    const snapshot = this.playingState.levelStates.get(levelName).getHudSnapshot();
    this.objectiveSummary.textContent = snapshot.completedObjectives;
  }

  enter() {
    if (!this.completedLevelName) {
      throw new Error("A completed level must be selected before LEVEL_COMPLETE.");
    }
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = true;
    this.levelSelectScreen.hidden = true;
    this.pauseScreen.hidden = true;
    this.gameplayHud.hide();
    const nextLevelName = NEXT_LEVEL.get(this.completedLevelName);
    this.nextLevelButton.hidden = !(
      nextLevelName && this.progressStore.isUnlocked(nextLevelName)
    );
    this.dialog.showModal();
    this.restartButton.focus();
    this.restartButton.addEventListener("click", this.onRestart);
    this.nextLevelButton.addEventListener("click", this.onNextLevel);
    this.mainMenuButton.addEventListener("click", this.onMenu);
    this.dialog.addEventListener("cancel", this.onCancel);
  }

  exit() {
    this.restartButton.removeEventListener("click", this.onRestart);
    this.nextLevelButton.removeEventListener("click", this.onNextLevel);
    this.mainMenuButton.removeEventListener("click", this.onMenu);
    this.dialog.removeEventListener("cancel", this.onCancel);
    if (this.dialog.open) {
      this.dialog.close();
    }
  }
}

export class GameOverState {
  constructor({
    dialog,
    retryButton,
    mainMenuButton,
    playingState,
    titleScreen,
    levelScreen,
    levelSelectScreen,
    pauseScreen,
    gameplayHud,
    onMainMenu,
  }) {
    this.dialog = dialog;
    this.retryButton = retryButton;
    this.mainMenuButton = mainMenuButton;
    this.playingState = playingState;
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.levelSelectScreen = levelSelectScreen;
    this.pauseScreen = pauseScreen;
    this.gameplayHud = gameplayHud;
    this.onMainMenu = onMainMenu;
    this.retryTarget = null;
    this.onRetry = () => this.playingState.startLevel(this.retryTarget);
    this.onMenu = () => this.onMainMenu();
    this.onCancel = (event) => event.preventDefault();
  }

  setRetryTarget(levelName) {
    if (!this.playingState.levelStates.has(levelName)) {
      throw new Error(`Cannot retry unknown level "${levelName}".`);
    }
    this.retryTarget = levelName;
  }

  enter() {
    if (!this.retryTarget) {
      throw new Error("A retry level must be selected before GAME_OVER.");
    }
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = true;
    this.levelSelectScreen.hidden = true;
    this.pauseScreen.hidden = true;
    this.gameplayHud.hide();
    this.dialog.showModal();
    this.retryButton.focus();
    this.retryButton.addEventListener("click", this.onRetry);
    this.mainMenuButton.addEventListener("click", this.onMenu);
    this.dialog.addEventListener("cancel", this.onCancel);
  }

  exit() {
    this.retryButton.removeEventListener("click", this.onRetry);
    this.mainMenuButton.removeEventListener("click", this.onMenu);
    this.dialog.removeEventListener("cancel", this.onCancel);
    if (this.dialog.open) {
      this.dialog.close();
    }
  }
}
