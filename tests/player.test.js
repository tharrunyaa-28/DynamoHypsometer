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
    horizontalAcceleration: 1000,
    friction: 500,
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
  assert.ok(player.x < 50);
  assert.ok(player.velocityX < 0);
  assert.equal(player.facingDirection, "left");
  assert.equal(player.state, "walking");

  controls.release("KeyA");
  const velocityBeforeFriction = Math.abs(player.velocityX);
  player.update(0.1, controls.input, platforms);
  assert.ok(Math.abs(player.velocityX) < velocityBeforeFriction);

  player.update(0.1, controls.input, platforms);
  assert.equal(player.state, "idle");

  controls.press("KeyD");
  player.update(0.1, controls.input, platforms);
  assert.ok(player.x > 0);
  assert.ok(player.velocityX > 0);
  assert.equal(player.facingDirection, "right");
  assert.equal(player.animationTime > 0, true);
  controls.input.dispose();
});

test("Player jumps, lands, and prevents double jumping", () => {
  const player = createPlayer();
  const controls = createInput();

  controls.press("KeyW");
  player.update(0.05, controls.input, platforms);
  assert.equal(player.state, "jumping");
  assert.ok(player.y < 42);
  const velocityDuringJump = player.velocityY;
  controls.release("KeyW");
  player.update(0.05, controls.input, platforms);
  controls.press("ArrowUp");
  player.update(0.05, controls.input, platforms);
  assert.ok(player.velocityY > velocityDuringJump, "a second jump press must not reset vertical velocity");

  controls.release("ArrowUp");
  for (let frame = 0; frame < 100; frame += 1) {
    player.update(0.01, controls.input, platforms);
  }
  assert.equal(player.onGround, true);
  assert.equal(player.y, 42);
  assert.equal(player.state, "idle");
  controls.input.dispose();
});

test("Player enters falling state and remains inside horizontal screen boundaries", () => {
  const player = createPlayer(0);
  const controls = createInput();
  player.onGround = false;
  player.y = 0;
  controls.press("ArrowLeft");
  player.update(0.1, controls.input, platforms);
  assert.equal(player.x, 0);
  assert.equal(player.state, "falling");

  player.x = 462;
  player.velocityX = 100;
  controls.release("ArrowLeft");
  controls.press("KeyD");
  player.onGround = true;
  player.y = 42;
  player.update(0.1, controls.input, platforms);
  assert.equal(player.x, 462);
  assert.equal(player.facingDirection, "right");
  controls.input.dispose();
});

test("Player resolves side and underside platform collisions and cannot tunnel", () => {
  const player = createPlayer();
  const controls = createInput();
  const wallPlatform = [{ x: 100, y: 0, width: 20, depth: 200 }];
  player.y = 50;
  player.onGround = false;
  controls.press("KeyD");
  for (let frame = 0; frame < 30; frame += 1) {
    player.update(0.01, controls.input, wallPlatform);
  }
  assert.equal(player.x, 62);
  assert.equal(player.velocityX, 0);

  const fallingPlayer = createPlayer();
  fallingPlayer.y = 0;
  fallingPlayer.onGround = false;
  fallingPlayer.velocityY = 2400;
  fallingPlayer.update(0.1, controls.input, platforms);
  assert.equal(fallingPlayer.y, 42);
  assert.equal(fallingPlayer.velocityY, 0);
  assert.equal(fallingPlayer.onGround, true);

  const undersidePlayer = createPlayer();
  undersidePlayer.y = 122;
  undersidePlayer.onGround = false;
  undersidePlayer.velocityY = -600;
  undersidePlayer.update(0.01, controls.input, platforms);
  assert.ok(undersidePlayer.y >= 120);
  controls.input.dispose();
});

test("Player crosses a stable bridge using its sloped collision surface", () => {
  const unsupportedPlayer = createPlayer();
  const controls = createInput();
  const levelPlatforms = [
    { x: 0, y: 100, width: 110, depth: 20 },
    { x: 300, y: 60, width: 200, depth: 20 },
  ];
  controls.press("KeyD");
  for (let frame = 0; frame < 100; frame += 1) {
    unsupportedPlayer.update(1 / 120, controls.input, levelPlatforms);
  }
  assert.equal(unsupportedPlayer.onGround, false);
  assert.equal(unsupportedPlayer.onBridge, false);
  assert.ok(unsupportedPlayer.x < 300);

  const player = createPlayer();
  const bridgeSurfaces = [{ x1: 100, y1: 100, x2: 300, y2: 60 }];
  for (let frame = 0; frame < 240; frame += 1) {
    player.update(1 / 120, controls.input, levelPlatforms, bridgeSurfaces);
  }

  assert.ok(player.x >= 300);
  assert.equal(player.onGround, true);
  assert.ok(Math.abs(player.y - 2) < 0.1);
  assert.equal(player.onBridge, false);
  controls.input.dispose();
});

test("Player respawns at its start after falling below the level", () => {
  const player = createPlayer();
  const controls = createInput();
  controls.press("KeyD");
  player.update(0.5, controls.input, platforms);
  controls.release("KeyD");

  for (let frame = 0; frame < 40 && player.respawnCount === 0; frame += 1) {
    player.update(0.05, controls.input, []);
  }

  assert.equal(player.respawnCount, 1);
  assert.equal(player.x, player.spawn.x);
  assert.equal(player.y, player.spawn.y);
  assert.equal(player.velocityX, 0);
  assert.equal(player.velocityY, 0);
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
