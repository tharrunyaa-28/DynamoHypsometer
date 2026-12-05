import { GAME_CONFIG } from "../config.js";

const { palette } = GAME_CONFIG.environment;

export class TorqueHazard {
  constructor({
    flywheel,
    enabled = GAME_CONFIG.environment.torqueHazard.enabled,
    interval = GAME_CONFIG.environment.torqueHazard.interval,
    warningDuration = GAME_CONFIG.environment.torqueHazard.warningDuration,
    hazardDuration = GAME_CONFIG.environment.torqueHazard.hazardDuration,
    recoveryDuration = GAME_CONFIG.environment.torqueHazard.recoveryDuration,
    backspinRatio = GAME_CONFIG.environment.torqueHazard.backspinRatio,
  } = {}) {
    if (!flywheel || typeof flywheel.setTorqueBackspin !== "function") {
      throw new TypeError("TorqueHazard requires a flywheel with backspin control.");
    }
    if (typeof enabled !== "boolean") {
      throw new TypeError("TorqueHazard enabled state must be boolean.");
    }
    const values = {
      interval,
      warningDuration,
      hazardDuration,
      recoveryDuration,
      backspinRatio,
    };
    for (const [name, value] of Object.entries(values)) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`TorqueHazard ${name} must be finite.`);
      }
    }
    if (
      interval <= warningDuration + hazardDuration + recoveryDuration ||
      warningDuration <= 0 ||
      hazardDuration <= 0 ||
      recoveryDuration <= 0 ||
      backspinRatio <= 0 ||
      backspinRatio > 1
    ) {
      throw new RangeError("TorqueHazard durations and backspin ratio are out of range.");
    }

    this.flywheel = flywheel;
    this.enabled = enabled;
    Object.assign(this, values);
    this.cycleDuration = interval;
    this.safeDuration = interval - warningDuration - hazardDuration - recoveryDuration;
    this.reset();
  }

  reset() {
    this.cycleElapsed = 0;
    this.totalElapsed = 0;
    this.animationTime = 0;
    this.state = this.enabled ? "SAFE" : "DISABLED";
    this.flywheel.setTorqueBackspin(false, this.backspinRatio);
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("TorqueHazard deltaTime must be a non-negative finite number.");
    }
    this.animationTime += deltaTime;
    if (!this.enabled) {
      this.state = "DISABLED";
      this.flywheel.setTorqueBackspin(false, this.backspinRatio);
      return;
    }

    this.totalElapsed += deltaTime;
    this.cycleElapsed = (this.cycleElapsed + deltaTime) % this.cycleDuration;
    if (this.cycleElapsed < this.safeDuration) {
      this.state = "SAFE";
    } else if (this.cycleElapsed < this.safeDuration + this.warningDuration) {
      this.state = "WARNING";
    } else if (
      this.cycleElapsed <
      this.safeDuration + this.warningDuration + this.hazardDuration
    ) {
      this.state = "BACKSPIN";
    } else {
      this.state = "RECOVERY";
    }
    this.flywheel.setTorqueBackspin(
      this.state === "BACKSPIN",
      this.backspinRatio,
    );
  }

  get isUnsafe() {
    return this.state === "WARNING" || this.state === "BACKSPIN";
  }

  get isBackspinning() {
    return this.state === "BACKSPIN";
  }

  get timeRemaining() {
    if (this.state === "SAFE") {
      return this.safeDuration - this.cycleElapsed;
    }
    if (this.state === "WARNING") {
      return this.safeDuration + this.warningDuration - this.cycleElapsed;
    }
    if (this.state === "BACKSPIN") {
      return (
        this.safeDuration +
        this.warningDuration +
        this.hazardDuration -
        this.cycleElapsed
      );
    }
    if (this.state === "RECOVERY") {
      return this.cycleDuration - this.cycleElapsed;
    }
    return Infinity;
  }

  canStartMeasurement(scanDuration) {
    if (!Number.isFinite(scanDuration) || scanDuration <= 0) {
      throw new RangeError("TorqueHazard measurement duration must be positive.");
    }
    return (
      !this.enabled ||
      (this.state === "SAFE" && this.timeRemaining >= scanDuration)
    );
  }

  interruptMeasurement(hypsometer) {
    if (!this.isBackspinning || !hypsometer || typeof hypsometer.interruptMeasurement !== "function") {
      return false;
    }
    return hypsometer.interruptMeasurement();
  }

  render(draw) {
    if (this.state === "SAFE" || this.state === "DISABLED") {
      return;
    }

    const { x, y, radius } = this.flywheel;
    const color =
      this.state === "BACKSPIN"
        ? palette.warningRed
        : this.state === "WARNING"
          ? palette.energyOrange
          : palette.electricBlue;
    const warningPulse =
      this.state === "WARNING"
        ? (Math.sin(this.animationTime * 14) + 1) / 2
        : 0;
    draw.circle(x, y, radius + 15 + warningPulse * 4, {
      stroke: color,
      lineWidth: this.state === "BACKSPIN" ? 4 : 2 + warningPulse * 2,
    });
    const label =
      this.state === "WARNING"
        ? `TORQUE WARNING / ${this.timeRemaining.toFixed(1)} s`
        : this.state === "BACKSPIN"
          ? "BACKSPIN / MEASUREMENT LOCKOUT"
          : "TORQUE RECOVERY";
    draw.text(label, x, y - 70, {
      color,
      font: "9px monospace",
      align: "center",
    });
  }
}
