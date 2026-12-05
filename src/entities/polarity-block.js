import { GAME_CONFIG } from "../config.js";
import { rectanglesOverlap, toCollisionRectangle } from "../utils/collision.js";

const { palette } = GAME_CONFIG.environment;
const POLARITIES = new Set(["positive", "negative"]);

function assertFiniteValues(values, name) {
  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${name} ${key} must be a finite number.`);
    }
  }
}

export class PolarityBlock {
  constructor({
    id,
    polarity,
    x,
    y,
    width = 40,
    height = 48,
    snapDistance = 64,
    bounds = GAME_CONFIG.canvas,
  }) {
    if (typeof id !== "string" || id.length === 0) {
      throw new TypeError("PolarityBlock requires a non-empty ID.");
    }
    if (!POLARITIES.has(polarity)) {
      throw new RangeError("PolarityBlock polarity must be positive or negative.");
    }
    assertFiniteValues({ x, y, width, height, snapDistance }, "PolarityBlock");
    if (width <= 0 || height <= 0 || snapDistance <= 0) {
      throw new RangeError("PolarityBlock dimensions and snap distance must be positive.");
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
      throw new RangeError("PolarityBlock position must fit inside the game bounds.");
    }

    this.id = id;
    this.polarity = polarity;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.snapDistance = snapDistance;
    this.bounds = bounds;
    this.initialPosition = { x, y };
    this.selected = false;
    this.connectionId = null;
    this.dragOrigin = null;
  }

  reset() {
    this.x = this.initialPosition.x;
    this.y = this.initialPosition.y;
    this.selected = false;
    this.connectionId = null;
    this.dragOrigin = null;
    this.dragOffset = null;
  }

  get rectangle() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  containsPoint(point) {
    return (
      point &&
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      point.x >= this.x &&
      point.x <= this.x + this.width &&
      point.y >= this.y &&
      point.y <= this.y + this.height
    );
  }

  beginDrag(point) {
    if (this.selected || !this.containsPoint(point)) {
      return false;
    }
    this.selected = true;
    this.dragOrigin = {
      x: this.x,
      y: this.y,
      connectionId: this.connectionId,
    };
    this.connectionId = null;
    this.dragOffset = { x: point.x - this.x, y: point.y - this.y };
    return true;
  }

  dragTo(point) {
    if (!this.selected || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      return false;
    }
    this.x = Math.max(
      0,
      Math.min(this.bounds.width - this.width, point.x - this.dragOffset.x),
    );
    this.y = Math.max(
      0,
      Math.min(this.bounds.height - this.height, point.y - this.dragOffset.y),
    );
    return true;
  }

  release(connectionPoints, { otherBlocks = [], platforms = [] } = {}) {
    if (!this.selected) {
      return { snapped: false, reason: "not-selected" };
    }
    if (!Array.isArray(connectionPoints)) {
      throw new TypeError("PolarityBlock release requires connection points.");
    }
    for (const point of connectionPoints) {
      if (
        !point ||
        typeof point.id !== "string" ||
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y)
      ) {
        throw new TypeError("PolarityBlock connection points require an ID and finite coordinates.");
      }
    }

    const candidates = connectionPoints
      .map((point) => ({
        point,
        distance: Math.hypot(
          this.x + this.width / 2 - point.x,
          this.y + this.height - point.y,
        ),
      }))
      .filter(({ distance }) => distance <= this.snapDistance)
      .sort((left, right) => left.distance - right.distance);

    const candidate = candidates.find(
      ({ point }) => !otherBlocks.some((block) => block.connectionId === point.id),
    );
    if (!candidate) {
      return this.rejectDrop(
        candidates.length > 0 ? "connection-occupied" : "outside-snap-range",
      );
    }

    const snappedRectangle = {
      x: candidate.point.x - this.width / 2,
      y: candidate.point.y - this.height,
      width: this.width,
      height: this.height,
    };
    const platformCollision = platforms.some((platform) =>
      rectanglesOverlap(snappedRectangle, toCollisionRectangle(platform)),
    );
    const blockCollision = otherBlocks.some((block) =>
      rectanglesOverlap(snappedRectangle, block.rectangle),
    );
    if (platformCollision || blockCollision) {
      return this.rejectDrop("placement-collision");
    }

    this.x = snappedRectangle.x;
    this.y = snappedRectangle.y;
    this.connectionId = candidate.point.id;
    this.selected = false;
    this.dragOrigin = null;
    this.dragOffset = null;
    return { snapped: true, reason: "snapped", connectionId: this.connectionId };
  }

  rejectDrop(reason) {
    if (this.dragOrigin) {
      this.x = this.dragOrigin.x;
      this.y = this.dragOrigin.y;
      this.connectionId = this.dragOrigin.connectionId;
    }
    this.selected = false;
    this.dragOrigin = null;
    this.dragOffset = null;
    return { snapped: false, reason };
  }

  cancelDrag() {
    return this.rejectDrop("cancelled");
  }

  compatibleWith(other) {
    return Boolean(other && POLARITIES.has(other.polarity) && this.polarity !== other.polarity);
  }

  render(draw, { hovered = false } = {}) {
    const positive = this.polarity === "positive";
    const accent = positive ? palette.electricBlue : palette.energyOrange;
    draw.rectangle(this.x, this.y, this.width, this.height, {
      fill: positive ? palette.deepBlue : "#713b20",
      stroke: this.selected || hovered ? "#d3ff45" : accent,
      lineWidth: this.selected ? 4 : hovered ? 3 : 2,
    });
    draw.rectangle(this.x + 5, this.y + 7, this.width - 10, 4, {
      fill: accent,
    });
    draw.text(positive ? "+" : "−", this.x + this.width / 2, this.y + 31, {
      color: "#f0f2ec",
      font: "24px monospace",
      align: "center",
      baseline: "middle",
    });
    draw.text(positive ? "POS" : "NEG", this.x + this.width / 2, this.y + this.height + 12, {
      color: accent,
      font: "8px monospace",
      align: "center",
    });
    if (this.selected || this.connectionId) {
      const glowColor = this.selected ? "#d3ff45" : accent;
      draw.circle(this.x + this.width / 2, this.y + this.height / 2, 28, {
        fill: this.selected ? "rgba(211, 255, 69, 0.12)" : `${glowColor}22`,
        stroke: glowColor,
        lineWidth: this.selected ? 3 : 2,
      });
    }
  }
}
