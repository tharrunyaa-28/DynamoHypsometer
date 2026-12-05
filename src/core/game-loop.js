import { GAME_CONFIG } from "../config.js";

export class GameLoop {
  constructor({
    update,
    render,
    maxDeltaTime = GAME_CONFIG.loop.maxDeltaTime,
    requestAnimationFrame = (callback) => globalThis.requestAnimationFrame(callback),
    cancelAnimationFrame = (frameId) => globalThis.cancelAnimationFrame(frameId),
  }) {
    if (typeof update !== "function" || typeof render !== "function") {
      throw new TypeError("GameLoop requires update and render callbacks.");
    }
    if (!Number.isFinite(maxDeltaTime) || maxDeltaTime <= 0) {
      throw new RangeError("GameLoop maxDeltaTime must be a positive number.");
    }

    this.update = update;
    this.render = render;
    this.maxDeltaTime = maxDeltaTime;
    this.requestAnimationFrame = requestAnimationFrame;
    this.cancelAnimationFrame = cancelAnimationFrame;
    this.running = false;
    this.frameId = null;
    this.lastTimestamp = null;
    this.elapsedTime = 0;
    this.generation = 0;
  }

  start() {
    if (this.running) {
      return;
    }

    this.running = true;
    this.lastTimestamp = null;
    this.elapsedTime = 0;
    this.generation += 1;
    this.scheduleFrame(this.generation);
  }

  stop() {
    if (!this.running && this.frameId === null) {
      return;
    }

    this.running = false;
    this.generation += 1;
    if (this.frameId !== null) {
      this.cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    this.lastTimestamp = null;
    this.elapsedTime = 0;
  }

  scheduleFrame(generation) {
    this.frameId = this.requestAnimationFrame((timestamp) => {
      this.onAnimationFrame(timestamp, generation);
    });
  }

  onAnimationFrame(timestamp, generation) {
    if (!this.running || generation !== this.generation) {
      return;
    }

    this.frameId = null;
    const deltaTime =
      this.lastTimestamp === null
        ? 0
        : Math.min((timestamp - this.lastTimestamp) / 1000, this.maxDeltaTime);
    this.lastTimestamp = timestamp;
    this.elapsedTime += deltaTime;

    try {
      this.update(deltaTime, this.elapsedTime);
      if (this.running && generation === this.generation) {
        this.render(deltaTime, this.elapsedTime);
      }
    } catch (error) {
      this.stop();
      throw error;
    }

    if (this.running && generation === this.generation) {
      this.scheduleFrame(generation);
    }
  }
}
