import assert from "node:assert/strict";
import test from "node:test";
import { CanvasDraw } from "../src/core/canvas-draw.js";
import { Flywheel } from "../src/entities/flywheel.js";

const nearbyPlayer = { x: 0, y: 0, width: 38, height: 58 };

test("Flywheel requires interaction distance and toggles activation", () => {
  const flywheel = new Flywheel({ x: 50, y: 40, interactionDistance: 60 });
  assert.equal(flywheel.canPlayerInteract(nearbyPlayer), true);
  assert.equal(flywheel.interact(nearbyPlayer), true);
  assert.equal(flywheel.active, true);
  assert.equal(flywheel.interact(nearbyPlayer), true);
  assert.equal(flywheel.active, false);

  assert.equal(flywheel.interact({ x: 500, y: 500, width: 38, height: 58 }), false);
  assert.equal(flywheel.active, false);
});

test("Flywheel accelerates, reverses direction, and decelerates", () => {
  const flywheel = new Flywheel({
    x: 50,
    y: 40,
    maximumAngularVelocity: 4,
    acceleration: 2,
    deceleration: 4,
  });
  flywheel.interact(nearbyPlayer);
  flywheel.update(0.5);
  assert.equal(flywheel.angularVelocity, 1);
  assert.ok(flywheel.angle > 0);

  flywheel.reverse(nearbyPlayer);
  for (let frame = 0; frame < 24; frame += 1) {
    flywheel.update(0.1);
  }
  assert.equal(flywheel.directionName, "COUNTERCLOCKWISE");
  assert.equal(flywheel.angularVelocity, -4);
  assert.ok(flywheel.revolutionsPerMinute > 0);

  flywheel.interact(nearbyPlayer);
  for (let frame = 0; frame < 10; frame += 1) {
    flywheel.update(0.1);
  }
  assert.equal(flywheel.angularVelocity, 0);
  assert.equal(flywheel.revolutionsPerMinute, 0);
});

test("Flywheel backspins under torque and restores its commanded direction", () => {
  const flywheel = new Flywheel({ x: 50, y: 40 });
  flywheel.interact(nearbyPlayer);
  for (let frame = 0; frame < 30; frame += 1) {
    flywheel.update(0.1);
  }
  assert.ok(flywheel.angularVelocity > 0);

  flywheel.setTorqueBackspin(true, 0.5);
  for (let frame = 0; frame < 40; frame += 1) {
    flywheel.update(0.1);
  }
  assert.equal(flywheel.torqueBackspin, true);
  assert.ok(flywheel.angularVelocity < 0);

  flywheel.setTorqueBackspin(false);
  for (let frame = 0; frame < 40; frame += 1) {
    flywheel.update(0.1);
  }
  assert.equal(flywheel.torqueBackspin, false);
  assert.ok(flywheel.angularVelocity > 0);
});

test("Flywheel rendering rotates its eight spokes around the axle", () => {
  const calls = [];
  const context = {};
  for (const method of ["save", "restore", "translate", "rotate", "beginPath", "arc", "fill", "stroke", "moveTo", "lineTo", "fillText", "setLineDash"]) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  const flywheel = new Flywheel({ x: 50, y: 40 });
  flywheel.interact(nearbyPlayer);
  flywheel.update(0.25);
  flywheel.render(new CanvasDraw(context));

  assert.ok(calls.some(([method, angle]) => method === "rotate" && angle === flywheel.angle));
  assert.equal(calls.filter(([method]) => method === "lineTo").length, 8);
  assert.ok(calls.some(([method]) => method === "setLineDash"));
  assert.ok(calls.some(([method, text]) => method === "fillText" && text.includes("RPM")));
});
