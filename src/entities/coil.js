import { GAME_CONFIG } from "../config.js";

const { palette } = GAME_CONFIG.environment;

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export class Coil {
  constructor({
    flywheel,
    x = GAME_CONFIG.environment.coil.x,
    y = GAME_CONFIG.environment.coil.y,
    radius = GAME_CONFIG.environment.coil.radius,
    interactionDistance = GAME_CONFIG.environment.coil.interactionDistance,
    minimumAngularVelocity = GAME_CONFIG.environment.coil.minimumAngularVelocity,
    maximumGenerationRate = GAME_CONFIG.environment.coil.maximumGenerationRate,
    maximumEnergy = GAME_CONFIG.environment.coil.maximumEnergy,
  }) {
    if (
      !flywheel ||
      !Number.isFinite(flywheel.angularVelocity) ||
      !Number.isFinite(flywheel.maximumAngularVelocity)
    ) {
      throw new TypeError("Coil requires a flywheel with configured angular velocity.");
    }

    const values = {
      x,
      y,
      radius,
      interactionDistance,
      minimumAngularVelocity,
      maximumGenerationRate,
      maximumEnergy,
    };
    for (const [name, value] of Object.entries(values)) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`Coil ${name} must be a finite number.`);
      }
    }
    if (
      radius <= 0 ||
      interactionDistance <= 0 ||
      minimumAngularVelocity < 0 ||
      maximumGenerationRate <= 0 ||
      maximumEnergy <= 0
    ) {
      throw new RangeError("Coil dimensions and energy parameters are out of range.");
    }

    Object.assign(this, values);
    this.flywheel = flywheel;
    this.reset();
  }

  reset() {
    this.energy = 0;
    this.active = false;
    this.animationTime = 0;
    this.feedbackTime = 0;
    this.charging = false;
  }

  get energyRatio() {
    return this.energy / this.maximumEnergy;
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

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Coil deltaTime must be a non-negative finite number.");
    }

    const angularSpeed = Math.abs(this.flywheel.angularVelocity);
    const operating = this.active && angularSpeed >= this.minimumAngularVelocity;
    if (operating && this.energy < this.maximumEnergy) {
      const speedRatio = clamp(
        angularSpeed / this.flywheel.maximumAngularVelocity,
        0,
        1,
      );
      this.energy = Math.min(
        this.maximumEnergy,
        this.energy + this.maximumGenerationRate * speedRatio * deltaTime,
      );
    }
    this.charging = operating && this.energy < this.maximumEnergy;

    this.feedbackTime = Math.max(0, this.feedbackTime - deltaTime);
    this.animationTime += deltaTime * (this.charging ? 8 : 2);
  }

  consume(amount) {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new RangeError("Coil consumption must be a positive finite amount.");
    }
    if (this.energy < amount) {
      this.feedbackTime = 2;
      return false;
    }
    this.energy -= amount;
    return true;
  }

  render(draw) {
    const { x, y, radius } = this;
    const energized = this.charging;
    const glow = energized ? palette.electricBlue : palette.steel;
    const pulse = energized ? 1 + Math.sin(this.animationTime) * 0.12 : 1;

    draw.circle(x, y, radius + 8, {
      fill: palette.deepCharcoal,
      stroke: energized ? palette.electricBlue : palette.steelDark,
      lineWidth: 3,
    });
    for (let turn = 0; turn < 4; turn += 1) {
      const turnRadius = (radius - 4) * (1 - turn * 0.12);
      draw.circle(x, y, turnRadius, {
        stroke: turn % 2 === 0 ? glow : palette.energyOrange,
        lineWidth: 4,
      });
    }
    draw.circle(x, y, 8 * pulse, {
      fill: energized ? palette.electricBlue : palette.steelDark,
      stroke: palette.steelLight,
      lineWidth: 2,
    });
    if (energized) {
      for (let spark = 0; spark < 4; spark += 1) {
        const angle = this.animationTime + (spark * Math.PI) / 2;
        const innerRadius = radius + 7 + Math.sin(this.animationTime + spark) * 2;
        const outerRadius = innerRadius + 7;
        const startX = x + Math.cos(angle) * innerRadius;
        const startY = y + Math.sin(angle) * innerRadius;
        draw.line(
          startX,
          startY,
          x + Math.cos(angle) * outerRadius,
          y + Math.sin(angle) * outerRadius,
          { color: palette.electricBlue, lineWidth: 2 },
        );
        draw.circle(
          x + Math.cos(angle) * outerRadius,
          y + Math.sin(angle) * outerRadius,
          2,
          { fill: palette.steelLight },
        );
      }
    }

    const barWidth = 68;
    draw.rectangle(x - barWidth / 2, y + radius + 9, barWidth, 7, {
      fill: palette.deepCharcoal,
      stroke: palette.steel,
      lineWidth: 1,
    });
    draw.rectangle(
      x - barWidth / 2 + 1,
      y + radius + 10,
      (barWidth - 2) * this.energyRatio,
      5,
      { fill: this.feedbackTime > 0 ? palette.warningRed : palette.electricBlue },
    );
    draw.text(
      this.feedbackTime > 0
        ? "INSUFFICIENT ENERGY"
        : `${Math.floor(this.energy)} / ${this.maximumEnergy} ENERGY`,
      x,
      y + radius + 29,
      {
        color: this.feedbackTime > 0 ? palette.warningRed : palette.steelLight,
        font: "8px monospace",
        align: "center",
      },
    );
    draw.text(energized ? "COIL / CHARGING" : "COIL / STANDBY", x, y - radius - 8, {
      color: glow,
      font: "8px monospace",
      align: "center",
    });
  }
}
