import assert from "node:assert/strict";
import test from "node:test";
import { Coil } from "../src/entities/coil.js";
import { Flywheel } from "../src/entities/flywheel.js";

function createSystem() {
  const flywheel = new Flywheel({ maximumAngularVelocity: 4 });
  const coil = new Coil({
    flywheel,
    x: 50,
    y: 40,
    interactionDistance: 60,
    minimumAngularVelocity: 2,
    maximumGenerationRate: 20,
    maximumEnergy: 50,
  });
  const player = { x: 0, y: 0, width: 38, height: 58 };
  return { flywheel, coil, player };
}

test("Coil activation requires interaction distance and the flywheel minimum speed", () => {
  const { flywheel, coil, player } = createSystem();
  assert.equal(coil.interact({ x: 500, y: 500, width: 38, height: 58 }), false);
  assert.equal(coil.interact(player), true);

  flywheel.angularVelocity = 1.9;
  coil.update(1);
  assert.equal(coil.energy, 0);
  assert.equal(coil.charging, false);

  flywheel.angularVelocity = 2;
  coil.update(0.5);
  assert.equal(coil.energy, 5);
  assert.equal(coil.charging, true);
});

test("Coil generation scales with flywheel speed and clamps to capacity", () => {
  const { flywheel, coil, player } = createSystem();
  coil.interact(player);

  flywheel.angularVelocity = 2;
  coil.update(0.5);
  const halfSpeedEnergy = coil.energy;
  flywheel.angularVelocity = 4;
  coil.update(0.5);
  assert.equal(coil.energy, halfSpeedEnergy * 3);

  coil.energy = 45;
  coil.update(1);
  assert.equal(coil.energy, coil.maximumEnergy);
  assert.equal(coil.energyRatio, 1);
  assert.equal(coil.charging, false);
});

test("Coil consumption cannot make stored energy negative", () => {
  const { coil } = createSystem();
  coil.energy = 18;

  assert.equal(coil.consume(12), true);
  assert.equal(coil.energy, 6);
  assert.equal(coil.consume(7), false);
  assert.equal(coil.energy, 6);
  assert.equal(coil.feedbackTime, 2);
  coil.update(0.5);
  assert.equal(coil.feedbackTime, 1.5);
  assert.throws(() => coil.consume(0), RangeError);
});

test("Coil rejects construction without its flywheel", () => {
  assert.throws(() => new Coil({}), /requires a flywheel/);
});

test("Charging coil renders animated electrical sparks", () => {
  const { flywheel, coil, player } = createSystem();
  coil.interact(player);
  flywheel.angularVelocity = flywheel.maximumAngularVelocity;
  coil.update(0.1);
  const sparks = [];
  coil.render({
    circle() {},
    rectangle() {},
    text() {},
    line(...coordinates) {
      sparks.push(coordinates);
    },
  });

  assert.equal(coil.charging, true);
  assert.equal(sparks.length, 4);
});
