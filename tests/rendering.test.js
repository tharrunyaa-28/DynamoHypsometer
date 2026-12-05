import assert from "node:assert/strict";
import test from "node:test";
import { Camera } from "../src/core/camera.js";
import { CanvasDraw } from "../src/core/canvas-draw.js";
import { InputManager } from "../src/core/input-manager.js";

function createRecordingContext() {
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
  return { context, calls };
}

test("CanvasDraw supports primitive, text, and cropped sprite rendering", () => {
  const { context, calls } = createRecordingContext();
  const draw = new CanvasDraw(context);
  const image = {};

  draw.rectangle(1, 2, 3, 4, { fill: "#111", stroke: "#222" });
  draw.circle(5, 6, 7, { fill: "#333" });
  draw.line(8, 9, 10, 11);
  draw.polygon([{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }], { stroke: "#444" });
  draw.text("label", 12, 13);
  draw.sprite(image, 14, 15, 16, 17, { x: 1, y: 2, width: 3, height: 4 });

  assert.ok(calls.some(([method]) => method === "fillRect"));
  assert.ok(calls.some(([method]) => method === "arc"));
  assert.ok(calls.some(([method]) => method === "closePath"));
  assert.ok(calls.some(([method, text]) => method === "fillText" && text === "label"));
  assert.ok(
    calls.some(([method, sprite, sourceX]) => method === "drawImage" && sprite === image && sourceX === 1),
  );
  assert.equal(calls.filter(([method]) => method === "save").length, 5);
  assert.equal(calls.filter(([method]) => method === "restore").length, 5);
});

test("CanvasDraw rejects invalid geometry", () => {
  const { context } = createRecordingContext();
  const draw = new CanvasDraw(context);

  assert.throws(() => draw.circle(0, 0, -1), RangeError);
  assert.throws(() => draw.polygon([{ x: 0, y: 0 }]), TypeError);
  assert.throws(() => draw.rectangle(Number.NaN, 0, 1, 1), TypeError);
});

test("Camera maps pointer coordinates through the fixed logical viewport", () => {
  const camera = new Camera({ width: 1280, height: 720 });
  const canvas = {
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 640, height: 360 }),
  };

  assert.deepEqual(camera.screenToWorld(420, 230, canvas), { x: 640, y: 360 });
  assert.deepEqual(camera.worldToScreen(640, 360, canvas), { x: 420, y: 230 });
  camera.x = 100;
  camera.y = 40;
  assert.deepEqual(camera.screenToWorld(420, 230, canvas), { x: 740, y: 400 });
});

test("InputManager tracks logical pointer coordinates and clears them on leave", () => {
  const target = new EventTarget();
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 640, height: 360 });
  const camera = new Camera();
  const input = new InputManager(target, canvas, camera);
  const pointerMove = new Event("pointermove");
  Object.defineProperties(pointerMove, {
    clientX: { value: 330 },
    clientY: { value: 200 },
  });
  canvas.dispatchEvent(pointerMove);
  assert.deepEqual(input.getMousePosition(), { x: 640, y: 360 });

  canvas.dispatchEvent(new Event("pointerleave"));
  assert.equal(input.getMousePosition(), null);
  input.dispose();
});
