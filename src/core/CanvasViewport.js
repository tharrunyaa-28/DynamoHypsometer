/**
 * @fileoverview DPR-aware responsive canvas scaler that maintains a centered
 * logical playfield across desktop, tablet, and mobile aspect ratios.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class CanvasViewport {
    constructor(canvas, worldWidth, worldHeight) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.worldWidth = worldWidth;
      this.worldHeight = worldHeight;

      this.cssWidth = 1;
      this.cssHeight = 1;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this._resizeHandler = this.resize.bind(this);
      this.resize();
      global.addEventListener("resize", this._resizeHandler);
      if (global.ResizeObserver && canvas.parentElement) {
        this._ro = new global.ResizeObserver(this._resizeHandler);
        this._ro.observe(canvas.parentElement);
      }
    }

    destroy() {
      global.removeEventListener("resize", this._resizeHandler);
      if (this._ro) this._ro.disconnect();
    }

    resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: global.innerWidth, height: global.innerHeight };
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(320, Math.round(rect.height));
      const dpr = Math.min(NS.Config.MAX_DPR, global.devicePixelRatio || 1);

      this.cssWidth = w;
      this.cssHeight = h;
      this.dpr = dpr;

      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Fit full logical height/width comfortably while leaving breathing room for instruments
      const scaleX = w / this.worldWidth;
      const scaleY = h / this.worldHeight;
      this.scale = Math.min(scaleX, scaleY);
      this.offsetX = (w - this.worldWidth * this.scale) * 0.5;
      this.offsetY = (h - this.worldHeight * this.scale) * 0.5;
    }

    /**
     * Begin drawing in logical world space with optional camera shake offset.
     */
    beginWorld(shakeX, shakeY) {
      this.ctx.save();
      this.ctx.translate(this.offsetX + (shakeX || 0) * this.scale, this.offsetY + (shakeY || 0) * this.scale);
      this.ctx.scale(this.scale, this.scale);
    }

    endWorld() {
      this.ctx.restore();
    }
  }

  NS.CanvasViewport = CanvasViewport;
})(window);
