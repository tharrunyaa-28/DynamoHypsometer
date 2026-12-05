import { GAME_CONFIG } from "../config.js";

const { palette, player: playerConfig } = GAME_CONFIG.environment;
const LEFT_KEYS = ["KeyA", "ArrowLeft"];
const RIGHT_KEYS = ["KeyD", "ArrowRight"];
const JUMP_KEYS = ["KeyW", "ArrowUp", "Space"];

export class Player {
  constructor({
    x,
    y,
    width = playerConfig.width,
    height = playerConfig.height,
    movementSpeed = playerConfig.movementSpeed,
    jumpVelocity = playerConfig.jumpVelocity,
    gravity = playerConfig.gravity,
    maxFallSpeed = playerConfig.maxFallSpeed,
    bounds = GAME_CONFIG.canvas,
  }) {
    const dimensions = { x, y, width, height, movementSpeed, jumpVelocity, gravity, maxFallSpeed };
    for (const [name, value] of Object.entries(dimensions)) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`Player ${name} must be a finite number.`);
      }
    }
    if (width <= 0 || height <= 0 || movementSpeed < 0 || jumpVelocity <= 0 || gravity <= 0 || maxFallSpeed <= 0) {
      throw new RangeError("Player dimensions and movement parameters must be positive.");
    }
    if (
      !bounds ||
      !Number.isFinite(bounds.width) ||
      !Number.isFinite(bounds.height) ||
      bounds.width < width ||
      bounds.height < height ||
      x < 0 ||
      y < 0 ||
      x + width > bounds.width ||
      y + height > bounds.height
    ) {
      throw new RangeError("Player spawn and bounds must fit inside the game screen.");
    }

    this.spawn = { x, y };
    this.width = width;
    this.height = height;
    this.movementSpeed = movementSpeed;
    this.jumpVelocity = jumpVelocity;
    this.gravity = gravity;
    this.maxFallSpeed = maxFallSpeed;
    this.bounds = bounds;
    this.reset();
  }

  reset() {
    this.x = this.spawn.x;
    this.y = this.spawn.y;
    this.velocityY = 0;
    this.onGround = true;
    this.facingDirection = "right";
    this.state = "idle";
    this.animationTime = 0;
    this.jumpWasHeld = false;
  }

  update(deltaTime, input, platforms) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Player deltaTime must be a non-negative finite number.");
    }
    if (!input || typeof input.isPressed !== "function" || !Array.isArray(platforms)) {
      throw new TypeError("Player update requires an input manager and platform list.");
    }

    const movingLeft = LEFT_KEYS.some((key) => input.isPressed(key));
    const movingRight = RIGHT_KEYS.some((key) => input.isPressed(key));
    const horizontalInput = Number(movingRight) - Number(movingLeft);
    const jumpHeld = JUMP_KEYS.some((key) => input.isPressed(key));
    const jumpPressed = jumpHeld && !this.jumpWasHeld;
    const previousBottom = this.y + this.height;

    if (horizontalInput !== 0) {
      this.facingDirection = horizontalInput < 0 ? "left" : "right";
    }
    this.x = Math.max(
      0,
      Math.min(
        this.bounds.width - this.width,
        this.x + horizontalInput * this.movementSpeed * deltaTime,
      ),
    );

    if (jumpPressed && this.onGround) {
      this.velocityY = -this.jumpVelocity;
      this.onGround = false;
    }
    this.jumpWasHeld = jumpHeld;

    if (this.onGround) {
      const supportingPlatform = platforms.find(
        (platform) =>
          Math.abs(this.y + this.height - platform.y) <= 1.5 &&
          this.overlapsPlatform(platform),
      );
      if (!supportingPlatform) {
        this.onGround = false;
      }
    }

    if (!this.onGround) {
      this.velocityY = Math.min(this.velocityY + this.gravity * deltaTime, this.maxFallSpeed);
      this.y += this.velocityY * deltaTime;
      if (this.velocityY >= 0) {
        const landing = platforms
          .filter(
            (platform) =>
              previousBottom <= platform.y &&
              this.y + this.height >= platform.y &&
              this.overlapsPlatform(platform),
          )
          .sort((left, right) => left.y - right.y)[0];
        if (landing) {
          this.y = landing.y - this.height;
          this.velocityY = 0;
          this.onGround = true;
        }
      }
    }

    if (this.y < 0) {
      this.y = 0;
      this.velocityY = 0;
    }
    if (this.y + this.height >= this.bounds.height) {
      this.y = this.bounds.height - this.height;
      this.velocityY = 0;
      this.onGround = true;
    }

    if (this.onGround) {
      this.state = horizontalInput === 0 ? "idle" : "walking";
    } else {
      this.state = this.velocityY < 0 ? "jumping" : "falling";
    }
    this.animationTime += deltaTime * (this.state === "walking" ? 9 : 2);
  }

  overlapsPlatform(platform) {
    return this.x + this.width > platform.x && this.x < platform.x + platform.width;
  }

  render(draw) {
    const context = draw.context;
    const centerX = this.x + this.width / 2;
    const walkCycle = this.state === "walking" ? Math.sin(this.animationTime) * 5 : 0;
    const bob = this.state === "idle" ? Math.sin(this.animationTime * 2) * 1.2 : 0;
    const y = this.y + bob;
    const facingScale = this.facingDirection === "left" ? -1 : 1;

    context.save();
    try {
      context.translate(centerX, 0);
      context.scale(facingScale, 1);

      const armSwing = this.state === "walking" ? Math.sin(this.animationTime + Math.PI) * 5 : 0;
      const airborneArmLift = this.state === "jumping" ? -5 : 0;

      draw.line(-10, y + 34, -15 - armSwing, y + 45 + airborneArmLift, {
        color: palette.steelLight,
        lineWidth: 6,
        lineCap: "round",
      });
      draw.line(10, y + 34, 15 + armSwing, y + 45 + airborneArmLift, {
        color: palette.steelLight,
        lineWidth: 6,
        lineCap: "round",
      });

      draw.rectangle(-18, y + 21, 8, 21, {
        fill: palette.steelDark,
        stroke: palette.steelLight,
        lineWidth: 2,
      });
      draw.circle(-14, y + 26, 2, { fill: palette.electricBlue });

      draw.line(-6, y + 43, -8 - walkCycle, y + 54, {
        color: palette.steelLight,
        lineWidth: 7,
        lineCap: "round",
      });
      draw.line(6, y + 43, 8 + walkCycle, y + 54, {
        color: palette.steelLight,
        lineWidth: 7,
        lineCap: "round",
      });
      draw.rectangle(-15 - walkCycle, y + 51, 12, 6, { fill: palette.deepCharcoal });
      draw.rectangle(3 + walkCycle, y + 51, 12, 6, { fill: palette.deepCharcoal });

      draw.rectangle(-12, y + 20, 24, 26, {
        fill: palette.steel,
        stroke: palette.steelLight,
        lineWidth: 2,
      });
      draw.rectangle(-11, y + 30, 22, 4, { fill: palette.energyOrange });
      draw.rectangle(-4, y + 36, 8, 5, { fill: palette.deepBlue });
      draw.circle(0, y + 12, 9, { fill: "#c79168", stroke: palette.deepCharcoal, lineWidth: 2 });
      draw.rectangle(-12, y + 4, 24, 7, {
        fill: palette.energyOrange,
        stroke: palette.deepCharcoal,
        lineWidth: 2,
      });
      draw.rectangle(-7, y, 14, 5, { fill: palette.energyOrange });
      draw.rectangle(1, y + 11, 6, 3, { fill: palette.electricBlue });
      draw.circle(0, y + 3, 3, { fill: palette.electricBlue });
    } finally {
      context.restore();
    }
  }
}
