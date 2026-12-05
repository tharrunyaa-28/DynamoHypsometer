import { Game } from "./core/game.js";

const canvas = document.querySelector("#game-canvas");
const startButton = document.querySelector("#start-button");
const levelSelectButton = document.querySelector("#level-select-button");
const menuActions = document.querySelector("#menu-actions");
const instructionsButton = document.querySelector("#instructions-button");
const instructionsScreen = document.querySelector("#instructions-screen");
const instructionsBackButton = document.querySelector("#instructions-back-button");
const controlsButton = document.querySelector("#controls-button");
const controlsScreen = document.querySelector("#controls-screen");
const controlsBackButton = document.querySelector("#controls-back-button");
const screenMessage = document.querySelector("#screen-message");
const titleScreen = document.querySelector("#title-screen");
const levelScreen = document.querySelector("#level-screen");
const levelSelectScreen = document.querySelector("#level-select-screen");
const backButton = document.querySelector("#back-button");
const gameplayHud = document.querySelector("#gameplay-hud");
const turbinePitButton = document.querySelector("#turbine-pit-button");
const levelSelectBackButton = document.querySelector("#level-select-back-button");
const storyLevelButtons = Array.from(
  document.querySelectorAll(".story-level-button, #guided-start-button, #dual-target-button"),
).map((button) => {
  const status = button.querySelector(".level-status, #guided-status, #dual-target-status");
  const title = button.querySelector(".level-title");
  if (
    !(button instanceof HTMLButtonElement) ||
    !(status instanceof HTMLElement) ||
    !(title instanceof HTMLElement)
  ) {
    throw new Error("The level selector is missing a story level control.");
  }
  return {
    levelId: button.dataset.levelId,
    label: title.textContent.trim(),
    button,
    status,
  };
});
const levelIndex = document.querySelector("#level-index");
const levelHeading = document.querySelector("#level-heading");
const environmentSubtitle = document.querySelector("#environment-subtitle");
const environmentWarning = document.querySelector("#environment-warning");
const environmentNote = document.querySelector("#environment-note");
const levelCompleteDialog = document.querySelector("#level-complete-dialog");
const restartButton = document.querySelector("#restart-level-button");
const nextLevelButton = document.querySelector("#next-level-button");
const completeTitleButton = document.querySelector("#complete-title-button");
const completedObjectives = document.querySelector("#completed-objectives-summary");
const pauseScreen = document.querySelector("#pause-screen");
const resumeButton = document.querySelector("#resume-button");
const pauseRestartButton = document.querySelector("#pause-restart-button");
const pauseMenuButton = document.querySelector("#pause-menu-button");
const gameOverDialog = document.querySelector("#game-over-dialog");
const retryButton = document.querySelector("#retry-button");
const gameOverMenuButton = document.querySelector("#game-over-menu-button");
const returnMenuDialog = document.querySelector("#return-menu-dialog");
const confirmReturnMenuButton = document.querySelector("#confirm-return-menu-button");
const cancelReturnMenuButton = document.querySelector("#cancel-return-menu-button");
const audioSettingsButton = document.querySelector("#audio-settings-button");
const audioSettingsPanel = document.querySelector("#audio-settings-panel");
const muteAudioButton = document.querySelector("#mute-audio-button");
const audioVolume = document.querySelector("#audio-volume");
const audioVolumeValue = document.querySelector("#audio-volume-value");
const audioStatus = document.querySelector("#audio-status");

if (
  !(canvas instanceof HTMLCanvasElement) ||
  !(startButton instanceof HTMLButtonElement) ||
  !(levelSelectButton instanceof HTMLButtonElement) ||
  !(menuActions instanceof HTMLElement) ||
  !(instructionsButton instanceof HTMLButtonElement) ||
  !(instructionsScreen instanceof HTMLElement) ||
  !(instructionsBackButton instanceof HTMLButtonElement) ||
  !(controlsButton instanceof HTMLButtonElement) ||
  !(controlsScreen instanceof HTMLElement) ||
  !(controlsBackButton instanceof HTMLButtonElement) ||
  !(screenMessage instanceof HTMLElement) ||
  !(titleScreen instanceof HTMLElement) ||
  !(levelScreen instanceof HTMLElement) ||
  !(levelSelectScreen instanceof HTMLElement) ||
  !(backButton instanceof HTMLButtonElement) ||
  !(gameplayHud instanceof HTMLElement) ||
  !(turbinePitButton instanceof HTMLButtonElement) ||
  storyLevelButtons.length !== 5 ||
  storyLevelButtons.some(({ levelId }) => !levelId) ||
  !(levelSelectBackButton instanceof HTMLButtonElement) ||
  !(levelIndex instanceof HTMLElement) ||
  !(levelHeading instanceof HTMLElement) ||
  !(environmentSubtitle instanceof HTMLElement) ||
  !(environmentWarning instanceof HTMLElement) ||
  !(environmentNote instanceof HTMLElement) ||
  !(levelCompleteDialog instanceof HTMLDialogElement) ||
  !(restartButton instanceof HTMLButtonElement) ||
  !(nextLevelButton instanceof HTMLButtonElement) ||
  !(completeTitleButton instanceof HTMLButtonElement) ||
  !(completedObjectives instanceof HTMLElement) ||
  !(pauseScreen instanceof HTMLElement) ||
  !(resumeButton instanceof HTMLButtonElement) ||
  !(pauseRestartButton instanceof HTMLButtonElement) ||
  !(pauseMenuButton instanceof HTMLButtonElement) ||
  !(gameOverDialog instanceof HTMLDialogElement) ||
  !(retryButton instanceof HTMLButtonElement) ||
  !(gameOverMenuButton instanceof HTMLButtonElement) ||
  !(returnMenuDialog instanceof HTMLDialogElement) ||
  !(confirmReturnMenuButton instanceof HTMLButtonElement) ||
  !(cancelReturnMenuButton instanceof HTMLButtonElement) ||
  !(audioSettingsButton instanceof HTMLButtonElement) ||
  !(audioSettingsPanel instanceof HTMLElement) ||
  !(muteAudioButton instanceof HTMLButtonElement) ||
  !(audioVolume instanceof HTMLInputElement) ||
  !(audioVolumeValue instanceof HTMLElement) ||
  !(audioStatus instanceof HTMLElement)
) {
  throw new Error("The Dynamo Hypsometer interface is missing required elements.");
}

const createGame = () => {
  const game = new Game({
    canvas,
    controls: {
      startButton,
      levelSelectButton,
      menuActions,
      instructionsButton,
      instructionsScreen,
      instructionsBackButton,
      controlsButton,
      controlsScreen,
      controlsBackButton,
      screenMessage,
      titleScreen,
      levelScreen,
      levelSelectScreen,
      backButton,
      gameplayHud,
      turbinePitButton,
      storyLevelButtons,
      levelSelectBackButton,
      levelIndex,
      levelHeading,
      environmentSubtitle,
      environmentWarning,
      environmentNote,
      levelCompleteDialog,
      restartButton,
      nextLevelButton,
      completeTitleButton,
      completedObjectives,
      pauseScreen,
      resumeButton,
      pauseRestartButton,
      pauseMenuButton,
      gameOverDialog,
      retryButton,
      gameOverMenuButton,
      returnMenuDialog,
      confirmReturnMenuButton,
      cancelReturnMenuButton,
      audioSettingsButton,
      audioSettingsPanel,
      muteAudioButton,
      audioVolume,
      audioVolumeValue,
      audioStatus,
    },
  });
  game.initialize();
  return game;
};

let game = createGame();
window.addEventListener("pagehide", () => game.destroy());
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    game = createGame();
  }
});
