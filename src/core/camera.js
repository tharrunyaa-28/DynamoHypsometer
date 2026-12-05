import { GAME_CONFIG } from "../config.js";

export class Camera {
  constructor({ width = GAME_CONFIG.canvas.width, height = GAME_CONFIG.canvas.height } = {}) {
    this.width = width;
    this.height = height;
    this.x = 0;
    this.y = 0;
  }

  apply(context) {
    context.translate(-this.x, -this.y);
  }

  screenToWorld(clientX, clientY, canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      throw new RangeError("Cannot map coordinates for a canvas with no display size.");
    }

    return {
      x: ((clientX - bounds.left) / bounds.width) * this.width + this.x,
      y: ((clientY - bounds.top) / bounds.height) * this.height + this.y,
    };
  }

  worldToScreen(x, y, canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      throw new RangeError("Cannot map coordinates for a canvas with no display size.");
    }

    return {
      x: bounds.left + ((x - this.x) / this.width) * bounds.width,
      y: bounds.top + ((y - this.y) / this.height) * bounds.height,
    };
  }
}
