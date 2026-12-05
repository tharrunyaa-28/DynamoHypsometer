import { GAME_CONFIG } from "../config.js";

const { palette } = GAME_CONFIG.environment;

function assertFinite(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`Bridge ${name} must be finite.`);
  }
}

export class Bridge {
  constructor({
    validation,
    formationDuration = 1.5,
    thickness = 18,
  } = {}) {
    if (!validation || validation.valid !== true || validation.reason !== "bridge-validated") {
      throw new Error("Bridge formation requires validated connections and a matching measurement.");
    }
    if (!Number.isFinite(formationDuration) || formationDuration <= 0) {
      throw new RangeError("Bridge formation duration must be positive.");
    }
    if (!Number.isFinite(thickness) || thickness <= 0) {
      throw new RangeError("Bridge thickness must be positive.");
    }

    const { sourceConnection, targetConnection, measurement, span, differenceMeters } =
      validation;
    for (const [name, connection] of [
      ["source connection", sourceConnection],
      ["target connection", targetConnection],
    ]) {
      if (
        !connection ||
        typeof connection.id !== "string" ||
        typeof connection.elevationId !== "string"
      ) {
        throw new TypeError(`Bridge ${name} is invalid.`);
      }
      assertFinite(connection.x, `${name} x`);
      assertFinite(connection.y, `${name} y`);
    }
    if (!measurement || !Number.isFinite(differenceMeters) || !Number.isFinite(span) || span <= 0) {
      throw new TypeError("Bridge requires a valid measurement and positive span.");
    }

    this.source = Object.freeze({ ...sourceConnection });
    this.target = Object.freeze({ ...targetConnection });
    this.id = `${sourceConnection.id}->${targetConnection.id}`;
    this.measurement = measurement;
    this.span = span;
    this.differenceMeters = differenceMeters;
    this.formationDuration = formationDuration;
    this.thickness = thickness;
    this.progress = 0;
    this.state = "forming";
    this.unstableReason = "";
    this.animationTime = 0;
  }

  get isStable() {
    return this.state === "stable";
  }

  get isComplete() {
    return this.isStable;
  }

  get collisionSurfaces() {
    if (!this.isStable) {
      return [];
    }
    return [{
      id: "formed-bridge",
      x1: this.source.x,
      y1: this.source.y,
      x2: this.target.x,
      y2: this.target.y,
      thickness: this.thickness,
    }];
  }

  update(deltaTime, { validated = true, safe = true } = {}) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Bridge deltaTime must be a non-negative finite number.");
    }
    if (typeof validated !== "boolean" || typeof safe !== "boolean") {
      throw new TypeError("Bridge validation and safety state must be boolean.");
    }

    this.animationTime += deltaTime;
    if (!validated || !safe) {
      this.state = "unstable";
      this.unstableReason = !validated ? "CONNECTION LOST" : "MACHINE UNSAFE";
      return;
    }

    this.unstableReason = "";
    this.progress = Math.min(1, this.progress + deltaTime / this.formationDuration);
    this.state = this.progress >= 1 ? "stable" : "forming";
  }

  render(draw) {
    const endX = this.source.x + (this.target.x - this.source.x) * this.progress;
    const endY = this.source.y + (this.target.y - this.source.y) * this.progress;
    const unstable = this.state === "unstable";
    const color = unstable
      ? palette.warningRed
      : this.state === "stable"
        ? palette.electricBlue
        : palette.energyOrange;
    const lineWidth = this.state === "stable" ? this.thickness : Math.max(4, this.thickness * this.progress);

    if (this.progress > 0) {
      draw.line(this.source.x, this.source.y, endX, endY, {
        color: palette.deepCharcoal,
        lineWidth: lineWidth + 8,
      });
      draw.line(this.source.x, this.source.y, endX, endY, {
        color,
        lineWidth,
      });
      if (this.state === "stable") {
        draw.line(this.source.x, this.source.y, endX, endY, {
          color: palette.steelLight,
          lineWidth: 2,
        });
      }
    }

    const indicatorText =
      this.state === "forming"
        ? `BRIDGE FORMING ${Math.floor(this.progress * 100)}%`
        : this.state === "unstable"
          ? `BRIDGE UNSTABLE / ${this.unstableReason}`
          : `BRIDGE STABLE / ${this.span.toFixed(0)} px / ΔH ${this.differenceMeters.toFixed(1)} m`;
    draw.text(indicatorText, 640, 345, {
      color,
      font: "9px monospace",
      align: "center",
    });
    draw.rectangle(518, 352, 244, 4, {
      fill: palette.steelDark,
    });
    draw.rectangle(519, 353, 242 * this.progress, 2, {
      fill: color,
    });
  }
}
