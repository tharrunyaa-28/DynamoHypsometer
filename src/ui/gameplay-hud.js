const HUD_FIELDS = [
  "level",
  "playerStatus",
  "flywheelSpeed",
  "coilEnergy",
  "currentElevation",
  "targetElevation",
  "measuredDifference",
  "measurementProgress",
  "bridgeStability",
  "completedObjectives",
  "torqueWarning",
  "objective",
  "instructions",
];

export class GameplayHud {
  constructor(root) {
    if (!root || typeof root.querySelector !== "function") {
      throw new TypeError("GameplayHud requires a DOM root element.");
    }

    this.root = root;
    this.fields = new Map();
    for (const field of HUD_FIELDS) {
      const element = root.querySelector(`[data-hud-value="${field}"]`);
      if (!element || typeof element.textContent !== "string") {
        throw new Error(`GameplayHud is missing the "${field}" display.`);
      }
      this.fields.set(field, element);
    }
  }

  update(snapshot) {
    if (!snapshot || typeof snapshot !== "object") {
      throw new TypeError("GameplayHud requires a status snapshot.");
    }
    for (const [field, element] of this.fields) {
      const value = snapshot[field];
      if (typeof value !== "string") {
        throw new TypeError(`GameplayHud "${field}" value must be a string.`);
      }
      if (element.textContent !== value) {
        element.textContent = value;
      }
    }
    this.root.hidden = false;
  }

  hide() {
    this.root.hidden = true;
  }
}
