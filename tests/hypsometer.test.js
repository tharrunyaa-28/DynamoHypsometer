import assert from "node:assert/strict";
import test from "node:test";
import { Coil } from "../src/entities/coil.js";
import { Flywheel } from "../src/entities/flywheel.js";
import { Hypsometer } from "../src/systems/hypsometer.js";
import { TURBINE_PIT_LAYOUT } from "../src/levels/turbine-pit-layout.js";

function createSystem() {
  const flywheel = new Flywheel();
  const coil = new Coil({ flywheel });
  const hypsometer = new Hypsometer({
    coil,
    ...TURBINE_PIT_LAYOUT.elevation,
  });
  return { coil, hypsometer };
}

test("Hypsometer calculates elevations and signed differences in meters", () => {
  const { hypsometer } = createSystem();
  assert.equal(hypsometer.calculateElevation("west-deck"), 5);
  assert.equal(hypsometer.calculateElevation("upper-east-shelf"), 14.8);
  assert.equal(hypsometer.calculateDifference("west-deck", "upper-east-shelf"), 9.8);
  assert.equal(hypsometer.calculateDifference("upper-east-shelf", "west-deck"), -9.8);
  assert.throws(() => hypsometer.calculateElevation("unknown"), /Unknown elevation point/);
});

test("Hypsometer consumes energy and records a successful scan after its duration", () => {
  const { coil, hypsometer } = createSystem();
  coil.energy = hypsometer.energyCost + 5;

  assert.equal(hypsometer.startMeasurement(), true);
  assert.equal(coil.energy, 5);
  assert.equal(hypsometer.status, "SCANNING");
  hypsometer.update(hypsometer.scanDuration / 2);
  assert.equal(hypsometer.progress, 0.5);
  assert.equal(hypsometer.results.length, 0);

  hypsometer.update(hypsometer.scanDuration / 2);
  assert.equal(hypsometer.status, "COMPLETE");
  assert.equal(hypsometer.progress, 1);
  assert.deepEqual(hypsometer.results[0], {
    sourceId: "west-deck",
    targetId: "upper-east-shelf",
    sourceElevationMeters: 5,
    targetElevationMeters: 14.8,
    differenceMeters: 9.8,
  });
  assert.equal(hypsometer.hasSuccessfulMeasurement("west-deck", "upper-east-shelf"), true);
  assert.equal(hypsometer.hasSuccessfulMeasurement("upper-east-shelf", "west-deck"), false);
});

test("Hypsometer rejects invalid and underpowered scans without consuming energy", () => {
  const { coil, hypsometer } = createSystem();
  coil.energy = 10;

  assert.equal(hypsometer.startMeasurement(), false);
  assert.equal(hypsometer.status, "INSUFFICIENT ENERGY");
  assert.equal(coil.energy, 10);
  assert.equal(coil.feedbackTime, 2);

  assert.equal(hypsometer.startMeasurement("west-deck", "west-deck"), false);
  assert.equal(hypsometer.status, "INVALID");
  assert.equal(hypsometer.startMeasurement("unknown", "upper-east-shelf"), false);
  assert.equal(hypsometer.status, "INVALID");
  assert.equal(coil.energy, 10);
});

test("Hypsometer rejects overlapping scans and preserves completed results", () => {
  const { coil, hypsometer } = createSystem();
  coil.energy = 100;
  assert.equal(hypsometer.startMeasurement(), true);
  const remainingEnergy = coil.energy;
  assert.equal(hypsometer.startMeasurement(), false);
  assert.equal(hypsometer.status, "BUSY");
  assert.equal(coil.energy, remainingEnergy);

  hypsometer.update(hypsometer.scanDuration);
  const result = hypsometer.results[0];
  hypsometer.update(1);
  assert.equal(hypsometer.results[0], result);
  hypsometer.reset();
  assert.equal(hypsometer.results.length, 0);
  assert.equal(hypsometer.status, "IDLE");
});

test("Scanning Hypsometer renders a pulsing beam and scan-end markers", () => {
  const { coil, hypsometer } = createSystem();
  coil.energy = hypsometer.energyCost;
  assert.equal(hypsometer.startMeasurement(), true);
  const scanLines = [];
  hypsometer.render({
    rectangle() {},
    text() {},
    line(...args) {
      scanLines.push(args);
    },
  });

  assert.equal(scanLines.length, 4);
  assert.match(scanLines[0][4].color, /rgba/);
});
