import { GAME_CONFIG } from "../config.js";

const TWO_PI = Math.PI * 2;
const { palette } = GAME_CONFIG.environment;

function approach(value, target, amount) {
  let nextValue;
  if (value < target) {
    nextValue = Math.min(value + amount, target);
  } else {
    nextValue = Math.max(value - amount, target);
  }
  return Math.abs(nextValue - target) < 1e-10 ? target : nextValue;
}

export class Flywheel {
  constructor({
    x = GAME_CONFIG.environment.flywheel.x,
    y = GAME_CONFIG.environment.flywheel.y,
    radius = GAME_CONFIG.environment.flywheel.radius,
    interactionDistance = GAME_CONFIG.environment.flywheel.interactionDistance,
    maximumAngularVelocity = GAME_CONFIG.environment.flywheel.maximumAngularVelocity,
    acceleration = GAME_CONFIG.environment.flywheel.acceleration,
    deceleration = GAME_CONFIG.environment.flywheel.deceleration,
    backspinRatio = GAME_CONFIG.environment.torqueHazard.backspinRatio,
  } = {}) {
    const values = {
      x,
      y,
      radius,
      interactionDistance,
      maximumAngularVelocity,
      acceleration,
      deceleration,
      backspinRatio,
    };
    for (const [name, value] of Object.entries(values)) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`Flywheel ${name} must be a finite number.`);
      }
    }
    if (
      radius <= 0 ||
      interactionDistance <= 0 ||
      maximumAngularVelocity <= 0 ||
      acceleration <= 0 ||
      deceleration <= 0 ||
      backspinRatio <= 0 ||
      backspinRatio > 1
    ) {
      throw new RangeError("Flywheel dimensions and rotation parameters must be positive.");
    }

    Object.assign(this, values);
    this.reset();
  }

  reset() {
    this.angle = 0;
    this.angularVelocity = 0;
    this.direction = 1;
    this.active = false;
    this.torqueBackspin = false;
  }

  get directionName() {
    return this.direction > 0 ? "CLOCKWISE" : "COUNTERCLOCKWISE";
  }

  get revolutionsPerMinute() {
    return (Math.abs(this.angularVelocity) * 60) / TWO_PI;
  }

  canPlayerInteract(player) {
    if (
      !player ||
      !Number.isFinite(player.x) ||
      !Number.isFinite(player.y) ||
      !Number.isFinite(player.width) ||
      !Number.isFinite(player.height)
    ) {
      return false;
    }
    const playerX = player.x + player.width / 2;
    const playerY = player.y + player.height / 2;
    return Math.hypot(playerX - this.x, playerY - this.y) <= this.interactionDistance;
  }

  interact(player) {
    if (!this.canPlayerInteract(player)) {
      return false;
    }
    this.active = !this.active;
    return true;
  }

  reverse(player) {
    if (!this.canPlayerInteract(player)) {
      return false;
    }
    this.direction *= -1;
    return true;
  }

  setTorqueBackspin(enabled, ratio = this.backspinRatio) {
    if (typeof enabled !== "boolean") {
      throw new TypeError("Flywheel backspin state must be boolean.");
    }
    if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 1) {
      throw new RangeError("Flywheel backspin ratio must be greater than zero and at most one.");
    }
    this.torqueBackspin = enabled;
    this.backspinRatio = ratio;
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Flywheel deltaTime must be a non-negative finite number.");
    }

    const intendedDirection = this.torqueBackspin ? -this.direction : this.direction;
    const targetVelocity = this.active
      ? intendedDirection *
        this.maximumAngularVelocity *
        (this.torqueBackspin ? this.backspinRatio : 1)
      : 0;
    const reversing =
      this.active &&
      this.angularVelocity !== 0 &&
      Math.sign(this.angularVelocity) !== intendedDirection;
    const velocityTarget = reversing ? 0 : targetVelocity;
    const rate = this.active && !reversing ? this.acceleration : this.deceleration;
    this.angularVelocity = approach(this.angularVelocity, velocityTarget, rate * deltaTime);
    this.angle = (this.angle + this.angularVelocity * deltaTime) % TWO_PI;
    if (this.angle < 0) {
      this.angle += TWO_PI;
    }
  }

  render(draw) {
    const context = draw.context;
    const { x, y, radius } = this;
    context.save();
    try {
      context.translate(x, y);
      context.rotate(this.angle);
      draw.circle(0, 0, radius - 5, {
        fill: palette.steelDark,
        stroke: palette.steelLight,
        lineWidth: 4,
      });
      for (let spoke = 0; spoke < 8; spoke += 1) {
        const angle = (spoke * TWO_PI) / 8;
        draw.line(
          Math.cos(angle) * 9,
          Math.sin(angle) * 9,
          Math.cos(angle) * (radius - 10),
          Math.sin(angle) * (radius - 10),
          { color: palette.steelLight, lineWidth: 4 },
        );
      }
      draw.circle(0, 0, 10, {
        fill: palette.energyOrange,
        stroke: palette.deepCharcoal,
        lineWidth: 3,
      });
    } finally {
      context.restore();
    }

    draw.circle(x, y, radius, {
      stroke: this.active ? palette.energyOrange : palette.steel,
      lineWidth: 3,
    });
    if (this.active && Math.abs(this.angularVelocity) > 0.05) {
      context.save();
      try {
        context.translate(x, y);
        context.rotate(-this.angle * 1.5);
        context.globalAlpha = Math.min(0.75, Math.abs(this.angularVelocity) / 4);
        context.strokeStyle = palette.energyOrange;
        context.lineWidth = 2;
        context.setLineDash([6, 9]);
        context.lineDashOffset = this.angle * 18;
        context.beginPath();
        context.arc(0, 0, radius + 8, 0.2, 1.15);
        context.arc(0, 0, radius + 8, Math.PI + 0.2, Math.PI + 1.15);
        context.stroke();
      } finally {
        context.restore();
      }
    }
    draw.text("FLYWHEEL", x, y + radius + 16, {
      color: palette.steelLight,
      font: "9px monospace",
      align: "center",
    });
    draw.text(
      `${Math.round(this.revolutionsPerMinute)} RPM  /  ${
        this.torqueBackspin ? "BACKSPIN" : this.directionName
      }`,
      x,
      y + radius + 30,
      {
        color: this.active ? palette.energyOrange : palette.steelLight,
        font: "8px monospace",
        align: "center",
      },
    );
  }
}
