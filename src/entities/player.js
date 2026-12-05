import { GAME_CONFIG } from "../config.js";
import {
  horizontalOverlap,
  rectanglesOverlap,
  toCollisionRectangle,
} from "../utils/collision.js";

const { palette, player: playerConfig } = GAME_CONFIG.environment;
const LEFT_KEYS = ["KeyA", "ArrowLeft"];
const RIGHT_KEYS = ["KeyD", "ArrowRight"];
const JUMP_KEYS = ["KeyW", "ArrowUp", "Space"];

function validateBridgeSurfaces(surfaces) {
  if (!Array.isArray(surfaces)) {
    throw new TypeError("Player bridge surfaces must be an array.");
  }
  for (const surface of surfaces) {
    if (
      !surface ||
      !Number.isFinite(surface.x1) ||
      !Number.isFinite(surface.y1) ||
      !Number.isFinite(surface.x2) ||
      !Number.isFinite(surface.y2) ||
      surface.x2 <= surface.x1
    ) {
      throw new TypeError("Player bridge surfaces require finite, left-to-right endpoints.");
    }
  }
  return surfaces;
}

function bridgeSurfaceY(surface, x) {
  const ratio = (x - surface.x1) / (surface.x2 - surface.x1);
  return surface.y1 + (surface.y2 - surface.y1) * ratio;
}

export class Player {
  constructor({
    x,
    y,
    width = playerConfig.width,
    height = playerConfig.height,
    movementSpeed = playerConfig.movementSpeed,
    horizontalAcceleration = playerConfig.horizontalAcceleration,
    friction = playerConfig.friction,
    jumpVelocity = playerConfig.jumpVelocity,
    gravity = playerConfig.gravity,
    maxFallSpeed = playerConfig.maxFallSpeed,
    maxPhysicsStep = playerConfig.maxPhysicsStep,
    fallMargin = playerConfig.fallMargin,
    bounds = GAME_CONFIG.canvas,
  }) {
    const dimensions = {
      x,
      y,
      width,
      height,
      movementSpeed,
      horizontalAcceleration,
      friction,
      jumpVelocity,
      gravity,
      maxFallSpeed,
      maxPhysicsStep,
      fallMargin,
    };
    for (const [name, value] of Object.entries(dimensions)) {
      if (!Number.isFinite(value)) {
        throw new TypeError(`Player ${name} must be a finite number.`);
      }
    }
    if (
      width <= 0 ||
      height <= 0 ||
      movementSpeed <= 0 ||
      horizontalAcceleration <= 0 ||
      friction < 0 ||
      jumpVelocity <= 0 ||
      gravity <= 0 ||
      maxFallSpeed <= 0 ||
      maxPhysicsStep <= 0 ||
      fallMargin < 0
    ) {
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
    this.horizontalAcceleration = horizontalAcceleration;
    this.friction = friction;
    this.jumpVelocity = jumpVelocity;
    this.gravity = gravity;
    this.maxFallSpeed = maxFallSpeed;
    this.maxPhysicsStep = maxPhysicsStep;
    this.fallThreshold = bounds.height + fallMargin;
    this.bounds = bounds;
    this.reset();
  }

  reset() {
    this.x = this.spawn.x;
    this.y = this.spawn.y;
    this.velocityX = 0;
    this.velocityY = 0;
    this.onGround = true;
    this.facingDirection = "right";
    this.state = "idle";
    this.animationTime = 0;
    this.jumpWasHeld = false;
    this.jumpCount = 0;
    this.onBridge = false;
    this.respawnCount = 0;
  }

  update(deltaTime, input, platforms, bridgeSurfaces = []) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Player deltaTime must be a non-negative finite number.");
    }
    if (!input || typeof input.isPressed !== "function" || !Array.isArray(platforms)) {
      throw new TypeError("Player update requires an input manager and platform list.");
    }

    const rectangles = platforms.map(toCollisionRectangle);
    const surfaces = validateBridgeSurfaces(bridgeSurfaces);
    const movingLeft = LEFT_KEYS.some((key) => input.isPressed(key));
    const movingRight = RIGHT_KEYS.some((key) => input.isPressed(key));
    const horizontalInput = Number(movingRight) - Number(movingLeft);
    const jumpHeld = JUMP_KEYS.some((key) => input.isPressed(key));
    const jumpPressed = jumpHeld && !this.jumpWasHeld && this.onGround;
    this.jumpWasHeld = jumpHeld;
    if (horizontalInput !== 0) {
      this.facingDirection = horizontalInput < 0 ? "left" : "right";
    }
    if (jumpPressed) {
      this.velocityY = -this.jumpVelocity;
      this.onGround = false;
      this.jumpCount += 1;
    }

    const stepCount = Math.max(1, Math.ceil(deltaTime / this.maxPhysicsStep));
    const stepDelta = deltaTime / stepCount;
    for (let step = 0; step < stepCount; step += 1) {
      const previousY = this.y;
      const wasGrounded = this.onGround;
      const wasOnBridge = this.onBridge;
      this.onBridge = false;
      this.updateHorizontalVelocity(horizontalInput, stepDelta);
      this.moveHorizontally(
        horizontalInput,
        stepDelta,
        rectangles,
        surfaces,
        wasOnBridge,
      );

      if (wasGrounded && this.followBridgeSurface(surfaces)) {
        continue;
      }
      if (this.onGround && this.hasGroundSupport(rectangles)) {
        this.velocityY = 0;
        continue;
      }

      this.onGround = false;
      this.velocityY = Math.min(
        this.velocityY + this.gravity * stepDelta,
        this.maxFallSpeed,
      );
      this.y += this.velocityY * stepDelta;
      this.resolveVerticalCollision(previousY, rectangles);
      this.resolveBridgeSurface(previousY, surfaces);

      if (this.y > this.fallThreshold) {
        this.respawn();
        this.jumpWasHeld = jumpHeld;
        break;
      }
    }

    if (this.onGround) {
      this.state = Math.abs(this.velocityX) < 0.5 ? "idle" : "walking";
    } else {
      this.state = this.velocityY < 0 ? "jumping" : "falling";
    }
    this.animationTime += deltaTime * (this.state === "walking" ? 9 : 2);
  }

  followBridgeSurface(surfaces) {
    const playerCenterX = this.x + this.width / 2;
    for (const surface of surfaces) {
      if (playerCenterX < surface.x1 || playerCenterX > surface.x2) {
        continue;
      }
      const surfaceY = bridgeSurfaceY(surface, playerCenterX);
      if (Math.abs(this.y + this.height - surfaceY) > 32) {
        continue;
      }
      this.y = surfaceY - this.height;
      this.velocityY = 0;
      this.onGround = true;
      this.onBridge = true;
      return true;
    }
    return false;
  }

  resolveBridgeSurface(previousY, surfaces) {
    if (this.velocityY < 0) {
      return;
    }
    const previousBottom = previousY + this.height;
    const currentBottom = this.y + this.height;
    const centerX = this.x + this.width / 2;
    for (const surface of surfaces) {
      if (centerX < surface.x1 || centerX > surface.x2) {
        continue;
      }
      const surfaceY = bridgeSurfaceY(surface, centerX);
      if (previousBottom <= surfaceY && currentBottom >= surfaceY) {
        this.y = surfaceY - this.height;
        this.velocityY = 0;
        this.onGround = true;
        this.onBridge = true;
        return;
      }
    }
  }

  updateHorizontalVelocity(direction, deltaTime) {
    if (direction === 0) {
      const frictionStep = this.friction * deltaTime;
      this.velocityX =
        Math.abs(this.velocityX) <= frictionStep
          ? 0
          : this.velocityX - Math.sign(this.velocityX) * frictionStep;
      return;
    }

    this.velocityX += direction * this.horizontalAcceleration * deltaTime;
    this.velocityX = Math.max(
      -this.movementSpeed,
      Math.min(this.movementSpeed, this.velocityX),
    );
  }

  moveHorizontally(
    direction,
    deltaTime,
    platforms,
    bridgeSurfaces = [],
    wasOnBridge = false,
  ) {
    if (direction === 0 && this.velocityX === 0) {
      return;
    }

    const previousX = this.x;
    this.x = Math.max(
      0,
      Math.min(this.bounds.width - this.width, this.x + this.velocityX * deltaTime),
    );
    const movingRight = this.velocityX > 0;

    for (const platform of platforms) {
      const bridgeLeadsToPlatform =
        wasOnBridge &&
        bridgeSurfaces.some((surface) => {
          const centerX = this.x + this.width / 2;
          return (
            centerX >= surface.x1 &&
            centerX <= surface.x2 &&
            Math.abs(bridgeSurfaceY(surface, centerX) - platform.y) <= 32
          );
        });
      if (bridgeLeadsToPlatform) {
        continue;
      }

      const verticalOverlap =
        this.y < platform.y + platform.height &&
        this.y + this.height > platform.y;
      if (!verticalOverlap) {
        continue;
      }

      if (
        movingRight &&
        previousX + this.width <= platform.x &&
        this.x + this.width > platform.x
      ) {
        this.x = platform.x - this.width;
        this.velocityX = 0;
      } else if (
        !movingRight &&
        this.velocityX < 0 &&
        previousX >= platform.x + platform.width &&
        this.x < platform.x + platform.width
      ) {
        this.x = platform.x + platform.width;
        this.velocityX = 0;
      }
    }
  }

  resolveVerticalCollision(previousY, platforms) {
    const previousBottom = previousY + this.height;
    const currentBottom = this.y + this.height;
    const previousTop = previousY;
    const currentTop = this.y;

    if (this.velocityY >= 0) {
      const landing = platforms
        .filter(
          (platform) =>
            previousBottom <= platform.y &&
            currentBottom >= platform.y &&
            horizontalOverlap(this, platform),
        )
        .sort((left, right) => left.y - right.y)[0];
      if (landing) {
        this.y = landing.y - this.height;
        this.velocityY = 0;
        this.onGround = true;
        return;
      }
    } else {
      const underside = platforms
        .filter(
          (platform) =>
            previousTop >= platform.y + platform.height &&
            currentTop <= platform.y + platform.height &&
            horizontalOverlap(this, platform),
        )
        .sort((left, right) => right.y - left.y)[0];
      if (underside) {
        this.y = underside.y + underside.height;
        this.velocityY = 0;
      }
    }

    if (this.y < 0) {
      this.y = 0;
      this.velocityY = Math.max(0, this.velocityY);
    }
  }

  hasGroundSupport(platforms) {
    const playerBottom = this.y + this.height;
    const feet = { x: this.x, y: playerBottom - 0.5, width: this.width, height: 1 };
    return platforms.some((platform) => {
      const topSurface = {
        x: platform.x,
        y: platform.y,
        width: platform.width,
        height: 1,
      };
      return Math.abs(playerBottom - platform.y) <= 0.5 && rectanglesOverlap(feet, topSurface);
    });
  }

  respawn() {
    this.x = this.spawn.x;
    this.y = this.spawn.y;
    this.velocityX = 0;
    this.velocityY = 0;
    this.onGround = true;
    this.facingDirection = "right";
    this.state = "idle";
    this.animationTime = 0;
    this.jumpWasHeld = false;
    this.onBridge = false;
    this.respawnCount += 1;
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
