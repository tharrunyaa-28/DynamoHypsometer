import { GAME_CONFIG } from "../config.js";
import { Camera } from "./camera.js";
import { CanvasDraw } from "./canvas-draw.js";

export class Renderer {
  constructor(canvas, config = GAME_CONFIG) {
    this.canvas = canvas;
    this.config = config;
    this.context = canvas.getContext("2d");
    if (!this.context) {
      throw new Error("This browser does not support the Canvas 2D context.");
    }

    this.camera = new Camera(config.canvas);
    this.draw = new CanvasDraw(this.context);
    this.debugGridEnabled = config.debug.grid;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.resize();
  }

  resize() {
    const { width: logicalWidth, height: logicalHeight, maxDevicePixelRatio } =
      this.config.canvas;
    const bounds = this.canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio);
    const width = Math.max(1, Math.round(bounds.width * pixelRatio));
    const height = Math.max(1, Math.round(bounds.height * pixelRatio));

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    this.context.setTransform(width / logicalWidth, 0, 0, height / logicalHeight, 0, 0);
  }

  beginFrame() {
    const { width, height } = this.config.canvas;
    this.context.clearRect(0, 0, width, height);
    this.draw.rectangle(0, 0, width, height, { fill: this.config.render.background });
  }

  renderBackground(renderLayer = () => {}) {
    this.renderLayer(renderLayer);
  }

  renderWorld(renderLayer = () => {}) {
    this.renderLayer((draw, camera) => {
      this.context.save();
      try {
        camera.apply(this.context);
        renderLayer(draw, camera);
      } finally {
        this.context.restore();
      }
    });
  }

  renderForeground(renderLayer = () => {}) {
    this.renderLayer(renderLayer);
  }

  renderLayer(renderLayer) {
    if (typeof renderLayer !== "function") {
      throw new TypeError("A render layer must be a function.");
    }
    this.context.save();
    try {
      renderLayer(this.draw, this.camera);
    } finally {
      this.context.restore();
    }
  }

  setDebugGrid(enabled) {
    this.debugGridEnabled = Boolean(enabled);
  }

  renderDebugOverlay() {
    if (!this.debugGridEnabled) {
      return;
    }

    const { width, height } = this.config.canvas;
    const { gridSpacing } = this.config.render;
    this.renderForeground((draw) => {
      for (let x = 0; x <= width; x += gridSpacing) {
        draw.line(x, 0, x, height, { color: "rgba(211, 255, 69, 0.22)" });
      }
      for (let y = 0; y <= height; y += gridSpacing) {
        draw.line(0, y, width, y, { color: "rgba(211, 255, 69, 0.22)" });
      }
      draw.text(`${width} × ${height} DEBUG GRID`, 16, height - 16, {
        color: "#d3ff45",
        font: "12px monospace",
      });
    });
  }

  renderTitleBackground() {
    const { width, height } = this.config.canvas;
    const { context } = this;
    const { render } = this.config;
    const centerX = width / 2;
    const centerY = height / 2;

    this.renderBackground(() => {
      const glow = context.createRadialGradient(centerX, centerY, 40, centerX, centerY, 650);
      glow.addColorStop(0, render.glowCenter);
      glow.addColorStop(1, render.glowEdge);
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      context.lineWidth = 1;
      context.strokeStyle = render.grid;
      context.beginPath();
      for (let x = 0; x <= width; x += render.gridSpacing) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += render.gridSpacing) {
        context.moveTo(0, y);
        context.lineTo(width, y);
      }
      context.stroke();

      context.strokeStyle = render.rings;
      context.beginPath();
      context.arc(centerX, centerY, 210, 0, Math.PI * 2);
      context.arc(centerX, centerY, 218, 0, Math.PI * 2);
      context.moveTo(centerX - 290, centerY);
      context.lineTo(centerX + 290, centerY);
      context.moveTo(centerX, centerY - 290);
      context.lineTo(centerX, centerY + 290);
      context.stroke();

      context.strokeStyle = render.reticle;
      context.lineWidth = 2;
      this.drawReticle(centerX, centerY, 20);
      this.drawCornerMarks();
    });
  }

  drawReticle(centerX, centerY, radius) {
    const { context } = this;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.moveTo(centerX - radius - 13, centerY);
    context.lineTo(centerX - radius + 1, centerY);
    context.moveTo(centerX + radius - 1, centerY);
    context.lineTo(centerX + radius + 13, centerY);
    context.moveTo(centerX, centerY - radius - 13);
    context.lineTo(centerX, centerY - radius + 1);
    context.moveTo(centerX, centerY + radius - 1);
    context.lineTo(centerX, centerY + radius + 13);
    context.stroke();
  }

  drawCornerMarks() {
    const { width, height } = this.config.canvas;
    const { context } = this;
    const inset = 36;
    const length = 22;
    const corners = [
      [inset, inset, 1, 1],
      [width - inset, inset, -1, 1],
      [inset, height - inset, 1, -1],
      [width - inset, height - inset, -1, -1],
    ];

    context.beginPath();
    for (const [x, y, horizontal, vertical] of corners) {
      context.moveTo(x + horizontal * length, y);
      context.lineTo(x, y);
      context.lineTo(x, y + vertical * length);
    }
    context.stroke();
  }

  dispose() {
    this.resizeObserver.disconnect();
  }
}
