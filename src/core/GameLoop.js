/**
 * @fileoverview Fixed-timestep game loop using requestAnimationFrame with
 * frame-delta clamping so physics stays consistent across refresh rates.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class GameLoop {
    constructor(updateFn, renderFn) {
      this.updateFn = updateFn;
      this.renderFn = renderFn;
      this.fixedDt = NS.Config.FIXED_DT;
      this.maxFrameDt = NS.Config.MAX_FRAME_DT;

      this._running = false;
      this._rafId = 0;
      this._lastTime = 0;
      this._accumulator = 0;
      this._tick = this._tick.bind(this);
    }

    start() {
      if (this._running) return;
      this._running = true;
      this._lastTime = performance.now();
      this._accumulator = 0;
      this._rafId = global.requestAnimationFrame(this._tick);
    }

    stop() {
      this._running = false;
      if (this._rafId) {
        global.cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
    }

    _tick(now) {
      if (!this._running) return;

      const rawDt = (now - this._lastTime) / 1000;
      this._lastTime = now;
      const frameDt = Math.min(this.maxFrameDt, Math.max(0, rawDt));

      this._accumulator += frameDt;
      while (this._accumulator >= this.fixedDt) {
        this.updateFn(this.fixedDt);
        this._accumulator -= this.fixedDt;
      }

      const alpha = this._accumulator / this.fixedDt;
      this.renderFn(alpha, frameDt);

      this._rafId = global.requestAnimationFrame(this._tick);
    }
  }

  NS.GameLoop = GameLoop;
})(window);
