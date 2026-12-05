import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./config.js";

const GRID_SPACING = 64;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    if (!this.context) {
      throw new Error("This browser does not support the Canvas 2D context.");
    }

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    this.resize();
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(bounds.width * pixelRatio));
    const height = Math.max(1, Math.round(bounds.height * pixelRatio));

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    this.context.setTransform(
      (width / CANVAS_WIDTH),
      0,
      0,
      (height / CANVAS_HEIGHT),
      0,
      0,
    );
    this.draw();
  }

  draw() {
    const context = this.context;
    context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    context.fillStyle = "#141c1d";
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const glow = context.createRadialGradient(640, 350, 40, 640, 350, 650);
    glow.addColorStop(0, "rgba(90, 112, 91, 0.19)");
    glow.addColorStop(1, "rgba(12, 18, 19, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    context.lineWidth = 1;
    context.strokeStyle = "rgba(166, 185, 164, 0.055)";
    context.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += GRID_SPACING) {
      context.moveTo(x, 0);
      context.lineTo(x, CANVAS_HEIGHT);
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += GRID_SPACING) {
      context.moveTo(0, y);
      context.lineTo(CANVAS_WIDTH, y);
    }
    context.stroke();

    context.strokeStyle = "rgba(211, 255, 69, 0.16)";
    context.beginPath();
    context.arc(640, 350, 210, 0, Math.PI * 2);
    context.arc(640, 350, 218, 0, Math.PI * 2);
    context.moveTo(350, 350);
    context.lineTo(930, 350);
    context.moveTo(640, 60);
    context.lineTo(640, 640);
    context.stroke();

    context.strokeStyle = "rgba(211, 255, 69, 0.55)";
    context.lineWidth = 2;
    this.drawReticle(context, 640, 350, 20);
    this.drawCornerMarks(context);
  }

  drawReticle(context, centerX, centerY, radius) {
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

  drawCornerMarks(context) {
    const inset = 36;
    const length = 22;
    const corners = [
      [inset, inset, 1, 1],
      [CANVAS_WIDTH - inset, inset, -1, 1],
      [inset, CANVAS_HEIGHT - inset, 1, -1],
      [CANVAS_WIDTH - inset, CANVAS_HEIGHT - inset, -1, -1],
    ];

    context.beginPath();
    for (const [x, y, horizontal, vertical] of corners) {
      context.moveTo(x + horizontal * length, y);
      context.lineTo(x, y);
      context.lineTo(x, y + vertical * length);
    }
    context.stroke();
  }
}
