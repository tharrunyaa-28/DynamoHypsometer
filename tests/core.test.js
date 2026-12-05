import assert from "node:assert/strict";
import test from "node:test";
import { GameLoop } from "../src/core/game-loop.js";
import { InputManager } from "../src/core/input-manager.js";
import { StateManager } from "../src/core/state-manager.js";

function createFrameScheduler() {
  let nextId = 0;
  const callbacks = new Map();
  return {
    requestAnimationFrame(callback) {
      nextId += 1;
      callbacks.set(nextId, callback);
      return nextId;
    },
    cancelAnimationFrame(frameId) {
      callbacks.delete(frameId);
    },
    step(timestamp) {
      const [frameId, callback] = callbacks.entries().next().value ?? [];
      assert.ok(callback, "an animation frame should be scheduled");
      callbacks.delete(frameId);
      callback(timestamp);
    },
    get pendingFrames() {
      return callbacks.size;
    },
  };
}

test("GameLoop separates updates and renders with capped delta time", () => {
  const scheduler = createFrameScheduler();
  const updates = [];
  const renders = [];
  const loop = new GameLoop({
    update: (deltaTime, elapsedTime) => updates.push([deltaTime, elapsedTime]),
    render: (deltaTime, elapsedTime) => renders.push([deltaTime, elapsedTime]),
    maxDeltaTime: 0.1,
    requestAnimationFrame: scheduler.requestAnimationFrame,
    cancelAnimationFrame: scheduler.cancelAnimationFrame,
  });

  loop.start();
  loop.start();
  scheduler.step(1000);
  scheduler.step(1500);

  assert.deepEqual(updates, [[0, 0], [0.1, 0.1]]);
  assert.deepEqual(renders, updates);
  assert.equal(scheduler.pendingFrames, 1);
  loop.stop();
  assert.equal(scheduler.pendingFrames, 0);
});

test("StateManager runs lifecycle hooks and forwards update/render calls", () => {
  const calls = [];
  const manager = new StateManager();
  manager.register("title", {
    enter: () => calls.push("enter"),
    update: (deltaTime) => calls.push(`update:${deltaTime}`),
    render: (renderer) => calls.push(`render:${renderer}`),
    exit: () => calls.push("exit"),
  });

  manager.changeTo("title");
  manager.update(0.016, 0.016);
  manager.render("canvas");
  manager.dispose();
  manager.dispose();

  assert.deepEqual(calls, ["enter", "update:0.016", "render:canvas", "exit"]);
  assert.equal(manager.currentState, null);
});

test("InputManager tracks and clears pressed keys and removes listeners on dispose", () => {
  const target = new EventTarget();
  const manager = new InputManager(target);
  const keyDown = new Event("keydown");
  Object.defineProperty(keyDown, "code", { value: "Space" });
  target.dispatchEvent(keyDown);
  assert.equal(manager.isPressed("Space"), true);

  manager.clear();
  assert.equal(manager.isPressed("Space"), false);
  target.dispatchEvent(keyDown);
  assert.equal(manager.isPressed("Space"), true);
  target.dispatchEvent(new Event("blur"));
  assert.equal(manager.isPressed("Space"), false);

  manager.dispose();
  manager.dispose();
  target.dispatchEvent(keyDown);
  assert.equal(manager.isPressed("Space"), false);
});

test("InputManager records one-shot key presses and modifier state", () => {
  const target = new EventTarget();
  const manager = new InputManager(target);
  const keyDown = (code, shiftKey = false) => {
    const event = new Event("keydown");
    Object.defineProperties(event, {
      code: { value: code },
      shiftKey: { value: shiftKey },
    });
    target.dispatchEvent(event);
  };

  keyDown("KeyE", true);
  keyDown("KeyE", true);
  assert.deepEqual(manager.consumeKeyPress("KeyE"), {
    shiftKey: true,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
  });
  assert.equal(manager.consumeKeyPress("KeyE"), null);

  keyDown("KeyE");
  manager.clear();
  assert.equal(manager.consumeKeyPress("KeyE"), null);
  manager.dispose();
});

test("InputManager clears pointer state on focus loss and document hiding", () => {
  const target = new EventTarget();
  const visibilityTarget = new EventTarget();
  Object.defineProperty(visibilityTarget, "hidden", { value: false, writable: true });
  target.document = visibilityTarget;
  const canvas = new EventTarget();
  canvas.style = { cursor: "grabbing" };
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  const manager = new InputManager(target, canvas, {
    screenToWorld: (x, y) => ({ x, y }),
  });
  const keyDown = new Event("keydown");
  Object.defineProperty(keyDown, "code", { value: "KeyA" });
  const pointerDown = new Event("pointerdown");
  Object.defineProperties(pointerDown, {
    clientX: { value: 30 },
    clientY: { value: 40 },
    button: { value: 0 },
  });

  target.dispatchEvent(keyDown);
  canvas.dispatchEvent(pointerDown);
  target.dispatchEvent(new Event("blur"));
  assert.equal(manager.isPressed("KeyA"), false);
  assert.equal(manager.isPointerDown(), false);
  assert.equal(manager.consumePointerRelease(), null);
  assert.equal(manager.getMousePosition(), null);
  assert.equal(canvas.style.cursor, "");

  target.dispatchEvent(keyDown);
  visibilityTarget.hidden = true;
  visibilityTarget.dispatchEvent(new Event("visibilitychange"));
  assert.equal(manager.isPressed("KeyA"), false);
  manager.dispose();
  visibilityTarget.hidden = false;
  visibilityTarget.dispatchEvent(new Event("visibilitychange"));
});

test("InputManager tracks logical pointer press, drag, and release positions", () => {
  const target = new EventTarget();
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 100 });
  const camera = {
    screenToWorld(clientX, clientY) {
      return { x: clientX - 10, y: clientY - 20 };
    },
  };
  const manager = new InputManager(target, canvas, camera);
  const pointerEvent = (type, { clientX, clientY, button = 0 } = {}) => {
    const event = new Event(type);
    Object.defineProperties(event, {
      clientX: { value: clientX },
      clientY: { value: clientY },
      button: { value: button },
    });
    return event;
  };

  canvas.dispatchEvent(pointerEvent("pointerdown", { clientX: 60, clientY: 50 }));
  assert.equal(manager.isPointerDown(), true);
  assert.deepEqual(manager.consumePointerPress(), { x: 50, y: 30 });
  assert.equal(manager.consumePointerPress(), null);

  canvas.dispatchEvent(pointerEvent("pointermove", { clientX: 80, clientY: 90 }));
  assert.deepEqual(manager.getMousePosition(), { x: 70, y: 70 });
  target.dispatchEvent(pointerEvent("pointerup", { clientX: 100, clientY: 120 }));
  assert.equal(manager.isPointerDown(), false);
  assert.deepEqual(manager.consumePointerRelease(), { x: 90, y: 100 });
  assert.equal(manager.consumePointerRelease(), null);

  manager.dispose();
  target.dispatchEvent(pointerEvent("pointerup", { clientX: 100, clientY: 120 }));
  assert.equal(manager.consumePointerRelease(), null);
});
