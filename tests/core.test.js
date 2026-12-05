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

  target.dispatchEvent(new Event("blur"));
  assert.equal(manager.isPressed("Space"), false);

  manager.dispose();
  manager.dispose();
  target.dispatchEvent(keyDown);
  assert.equal(manager.isPressed("Space"), false);
});
