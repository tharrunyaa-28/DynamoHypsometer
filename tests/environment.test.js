import assert from "node:assert/strict";
import test from "node:test";
import { CanvasDraw } from "../src/core/canvas-draw.js";
import {
  drawBarometricTube,
  drawIndustrialMachine,
  drawMechanicalPipe,
  drawMetalPlatform,
  drawTurbine,
  drawWarningIndicator,
} from "../src/entities/industrial-machinery.js";
import { renderIndustrialTurbinePit } from "../src/systems/industrial-environment.js";

function createRecordingDraw() {
  const calls = [];
  const context = {};
  for (const method of [
    "save",
    "restore",
    "fillRect",
    "strokeRect",
    "beginPath",
    "arc",
    "fill",
    "stroke",
    "moveTo",
    "lineTo",
    "closePath",
    "fillText",
    "drawImage",
    "translate",
  ]) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  return { draw: new CanvasDraw(context), calls };
}

test("industrial components render with Canvas primitives and no image assets", () => {
  const { draw, calls } = createRecordingDraw();
  drawIndustrialMachine(draw, { x: 10, y: 20, width: 220, height: 110 });
  drawMetalPlatform(draw, 20, 140, 320);
  drawMechanicalPipe(draw, [{ x: 30, y: 200 }, { x: 80, y: 200 }, { x: 80, y: 260 }]);
  drawBarometricTube(draw, 100, 280, 180);
  drawWarningIndicator(draw, 400, 20, "LOCKOUT");
  drawTurbine(draw, 640, 450, 62);

  assert.ok(calls.some(([method]) => method === "fillRect"));
  assert.ok(calls.some(([method]) => method === "stroke"));
  assert.ok(calls.some(([method]) => method === "closePath"));
  assert.ok(calls.some(([method, label]) => method === "fillText" && label === "LOCKOUT"));
  assert.equal(calls.some(([method]) => method === "drawImage"), false);
});

test("turbine pit renderer invokes background, world, and foreground layers in order", () => {
  const { draw, calls } = createRecordingDraw();
  const layers = [];
  const renderer = {
    renderBackground(callback) {
      layers.push("background");
      callback(draw);
    },
    renderWorld(callback) {
      layers.push("world");
      callback(draw);
    },
    renderForeground(callback) {
      layers.push("foreground");
      callback(draw);
    },
  };

  renderIndustrialTurbinePit(renderer);

  assert.deepEqual(layers, ["background", "world", "world", "foreground"]);
  assert.ok(calls.length > 500, "the environment should contain detailed scene geometry");
  assert.ok(calls.some(([method, text]) => method === "fillText" && text === "RUN STATE: STANDBY"));
});
