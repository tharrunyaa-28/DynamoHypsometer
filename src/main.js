import { Game } from "./core/game.js";

const canvas = document.querySelector("#game-canvas");
const startButton = document.querySelector("#start-button");
const instructionsButton = document.querySelector("#instructions-button");
const instructionsPanel = document.querySelector("#instructions-panel");
const screenMessage = document.querySelector("#screen-message");

if (
  !(canvas instanceof HTMLCanvasElement) ||
  !(startButton instanceof HTMLButtonElement) ||
  !(instructionsButton instanceof HTMLButtonElement) ||
  !(instructionsPanel instanceof HTMLElement) ||
  !(screenMessage instanceof HTMLElement)
) {
  throw new Error("The Dynamo Hypsometer title screen is missing required elements.");
}

const createGame = () => {
  const game = new Game({
    canvas,
    controls: {
      startButton,
      instructionsButton,
      instructionsPanel,
      screenMessage,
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
