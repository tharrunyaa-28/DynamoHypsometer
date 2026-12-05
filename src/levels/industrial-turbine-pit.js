import { renderIndustrialTurbinePit } from "../systems/industrial-environment.js";
import { Flywheel } from "../entities/flywheel.js";
import { Player } from "../entities/player.js";
import { TURBINE_PIT_LAYOUT } from "./turbine-pit-layout.js";

export class IndustrialTurbinePitState {
  constructor({ titleScreen, levelScreen, backButton, onReturnToTitle, inputManager }) {
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.backButton = backButton;
    this.onReturnToTitle = onReturnToTitle;
    this.inputManager = inputManager;
    this.player = new Player(TURBINE_PIT_LAYOUT.spawn);
    this.flywheel = new Flywheel();
    this.active = false;
    this.interactionWasHeld = false;
    this.reverseWasHeld = false;
    this.onBack = () => this.onReturnToTitle();
  }

  enter() {
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = false;
    this.player.reset();
    this.flywheel.reset();
    this.interactionWasHeld = false;
    this.reverseWasHeld = false;
    if (this.active) {
      return;
    }
    this.backButton.addEventListener("click", this.onBack);
    this.active = true;
  }

  update(deltaTime) {
    this.player.update(deltaTime, this.inputManager, TURBINE_PIT_LAYOUT.platforms);
    this.flywheel.update(deltaTime);

    const interactionHeld = this.inputManager.isPressed("KeyE");
    if (interactionHeld && !this.interactionWasHeld) {
      this.flywheel.interact(this.player);
    }
    this.interactionWasHeld = interactionHeld;

    const reverseHeld = this.inputManager.isPressed("KeyR");
    if (reverseHeld && !this.reverseWasHeld) {
      this.flywheel.reverse(this.player);
    }
    this.reverseWasHeld = reverseHeld;
  }

  render(renderer) {
    renderIndustrialTurbinePit(renderer, (draw) => {
      this.flywheel.render(draw);
      this.player.render(draw);
      if (this.flywheel.canPlayerInteract(this.player)) {
        draw.text("E / DRIVE    R / REVERSE", this.flywheel.x, this.flywheel.y - 54, {
          color: "#d3ff45",
          font: "9px monospace",
          align: "center",
        });
      }
    });
  }

  exit() {
    this.levelScreen.hidden = true;
    this.titleScreen.hidden = false;
    if (!this.active) {
      return;
    }
    this.backButton.removeEventListener("click", this.onBack);
    this.active = false;
  }
}
