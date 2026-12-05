import { Game } from "./game.js";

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

new Game(canvas);

startButton.addEventListener("click", () => {
  screenMessage.textContent = "GAMEPLAY WILL BE AVAILABLE IN A LATER PHASE";
});

instructionsButton.addEventListener("click", () => {
  const isExpanded = instructionsButton.getAttribute("aria-expanded") === "true";
  instructionsButton.setAttribute("aria-expanded", String(!isExpanded));
  instructionsPanel.hidden = isExpanded;
  screenMessage.textContent = isExpanded ? "A NEW SIGNAL AWAITS" : "FIELD NOTES OPEN";
});
