import { Game } from "./core/game.js";

const canvas = document.querySelector("#game-canvas");
const startButton = document.querySelector("#start-button");
const menuActions = document.querySelector("#menu-actions");
const instructionsButton = document.querySelector("#instructions-button");
const instructionsPanel = document.querySelector("#instructions-panel");
const screenMessage = document.querySelector("#screen-message");
const titleScreen = document.querySelector("#title-screen");
const levelScreen = document.querySelector("#level-screen");
const backButton = document.querySelector("#back-button");
const gameplayHud = document.querySelector("#gameplay-hud");
const levelSelection = document.querySelector("#level-selection");
const guidedStartButton = document.querySelector("#guided-start-button");
const turbinePitButton = document.querySelector("#turbine-pit-button");
const dualTargetButton = document.querySelector("#dual-target-button");
const levelSelectBackButton = document.querySelector("#level-select-back-button");
const levelIndex = document.querySelector("#level-index");
const levelHeading = document.querySelector("#level-heading");
const environmentSubtitle = document.querySelector("#environment-subtitle");
const environmentWarning = document.querySelector("#environment-warning");
const environmentNote = document.querySelector("#environment-note");
const levelCompleteDialog = document.querySelector("#level-complete-dialog");
const restartButton = document.querySelector("#restart-level-button");
const completeTitleButton = document.querySelector("#complete-title-button");

if (
  !(canvas instanceof HTMLCanvasElement) ||
  !(startButton instanceof HTMLButtonElement) ||
  !(menuActions instanceof HTMLElement) ||
  !(instructionsButton instanceof HTMLButtonElement) ||
  !(instructionsPanel instanceof HTMLElement) ||
  !(screenMessage instanceof HTMLElement) ||
  !(titleScreen instanceof HTMLElement) ||
  !(levelScreen instanceof HTMLElement) ||
  !(backButton instanceof HTMLButtonElement) ||
  !(gameplayHud instanceof HTMLElement) ||
  !(levelSelection instanceof HTMLElement) ||
  !(guidedStartButton instanceof HTMLButtonElement) ||
  !(turbinePitButton instanceof HTMLButtonElement) ||
  !(dualTargetButton instanceof HTMLButtonElement) ||
  !(levelSelectBackButton instanceof HTMLButtonElement) ||
  !(levelIndex instanceof HTMLElement) ||
  !(levelHeading instanceof HTMLElement) ||
  !(environmentSubtitle instanceof HTMLElement) ||
  !(environmentWarning instanceof HTMLElement) ||
  !(environmentNote instanceof HTMLElement) ||
  !(levelCompleteDialog instanceof HTMLDialogElement) ||
  !(restartButton instanceof HTMLButtonElement) ||
  !(completeTitleButton instanceof HTMLButtonElement)
) {
  throw new Error("The Dynamo Hypsometer interface is missing required elements.");
}

const createGame = () => {
  const game = new Game({
    canvas,
    controls: {
      startButton,
      menuActions,
      instructionsButton,
      instructionsPanel,
      screenMessage,
      titleScreen,
      levelScreen,
      backButton,
      gameplayHud,
      levelSelection,
      guidedStartButton,
      turbinePitButton,
      dualTargetButton,
      levelSelectBackButton,
      levelIndex,
      levelHeading,
      environmentSubtitle,
      environmentWarning,
      environmentNote,
      levelCompleteDialog,
      restartButton,
      completeTitleButton,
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
