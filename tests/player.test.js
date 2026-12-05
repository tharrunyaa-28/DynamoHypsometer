import assert from "node:assert/strict";
import test from "node:test";
import { CanvasDraw } from "../src/core/canvas-draw.js";
import { InputManager } from "../src/core/input-manager.js";
import { Player } from "../src/entities/player.js";

function createInput() {
  const target = new EventTarget();
  const input = new InputManager(target);
  return {
    input,
    press(code) {
      const event = new Event("keydown");
      Object.defineProperty(event, "code", { value: code });
      target.dispatchEvent(event);
    },
    release(code) {
      const event = new Event("keyup");
      Object.defineProperty(event, "code", { value: code });
      target.dispatchEvent(event);
    },
  };
}

function createPlayer(x = 50) {
  return new Player({
    x,
    y: 42,
    width: 38,
    height: 58,
    movementSpeed: 200,
    jumpVelocity: 400,
    gravity: 1200,
    bounds: { width: 500, height: 300 },
  });
}

const platforms = [{ x: 0, y: 100, width: 500, depth: 20 }];

test("Player moves left and right, updates facing and returns to idle", () => {
  const player = createPlayer();
  const controls = createInput();

  controls.press("KeyA");
  player.update(0.1, controls.input, platforms);
  assert.equal(player.x, 30);
  assert.equal(player.facingDirection, "left");
  assert.equal(player.state, "walking");

  controls.release("KeyA");
  controls.press("KeyD");
  player.update(0.1, controls.input, platforms);
  assert.equal(player.x, 50);
  assert.equal(player.facingDirection, "right");
  assert.equal(player.animationTime > 0, true);

  controls.release("KeyD");
  player.update(0.1, controls.input, platforms);
  assert.equal(player.state, "idle");
  controls.input.dispose();
});

test("Player jumps, falls back onto a platform, and does not auto-jump while held", () => {
  const player = createPlayer();
  const controls = createInput();

  controls.press("KeyW");
  player.update(0.1, controls.input, platforms);
  assert.equal(player.state, "jumping");
  assert.ok(player.y < 42);

  for (let frame = 0; frame < 60; frame += 1) {
    player.update(0.01, controls.input, platforms);
  }
  assert.equal(player.onGround, true);
  assert.equal(player.y, 42);
  assert.equal(player.state, "idle");

  controls.release("KeyW");
  player.update(0.01, controls.input, platforms);
  controls.press("ArrowUp");
  player.update(0.01, controls.input, platforms);
  assert.equal(player.state, "jumping");
  controls.input.dispose();
});

test("Player enters falling state and remains inside screen boundaries", () => {
  const player = createPlayer(0);
  const controls = createInput();
  player.onGround = false;
  player.y = 0;
  controls.press("ArrowLeft");
  player.update(0.1, controls.input, platforms);
  assert.equal(player.x, 0);
  assert.equal(player.state, "falling");

  player.x = 462;
  controls.release("ArrowLeft");
  controls.press("KeyD");
  player.onGround = true;
  player.y = 42;
  player.update(0.1, controls.input, platforms);
  assert.equal(player.x, 462);
  assert.equal(player.facingDirection, "right");

  player.onGround = false;
  player.y = 280;
  player.velocityY = 200;
  controls.release("KeyD");
  player.update(0.1, controls.input, []);
  assert.equal(player.y, 242);
  assert.equal(player.state, "idle");
  controls.input.dispose();
});

test("Player draws its explorer character using Canvas primitives", () => {
  const calls = [];
  const context = {};
  for (const method of [
    "save",
    "restore",
    "translate",
    "scale",
    "fillRect",
    "strokeRect",
    "beginPath",
    "arc",
    "fill",
    "stroke",
    "moveTo",
    "lineTo",
  ]) {
    context[method] = (...args) => calls.push([method, ...args]);
  }

  const player = createPlayer();
  const draw = new CanvasDraw(context);
  player.render(draw);
  player.facingDirection = "left";
  player.render(draw);

  assert.ok(calls.some(([method]) => method === "fillRect"));
  assert.ok(calls.some(([method]) => method === "arc"));
  assert.ok(calls.some(([method, scale]) => method === "scale" && scale === 1));
  assert.ok(calls.some(([method, scale]) => method === "scale" && scale === -1));
  assert.equal(calls.filter(([method]) => method === "save").length, calls.filter(([method]) => method === "restore").length);
});
