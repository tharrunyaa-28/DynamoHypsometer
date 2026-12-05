import assert from "node:assert/strict";
import test from "node:test";
import { Coil } from "../src/entities/coil.js";
import { Flywheel } from "../src/entities/flywheel.js";
import { Hypsometer } from "../src/systems/hypsometer.js";
import { TorqueHazard } from "../src/systems/torque-hazard.js";
import { TURBINE_PIT_LAYOUT } from "../src/levels/turbine-pit-layout.js";

function createHazard(overrides = {}) {
  const flywheel = new Flywheel();
  const hazard = new TorqueHazard({
    flywheel,
    interval: 10,
    warningDuration: 2,
    hazardDuration: 3,
    recoveryDuration: 2,
    ...overrides,
  });
  return { flywheel, hazard };
}

test("Torque hazards announce, backspin, recover, and return to a safe window", () => {
  const { flywheel, hazard } = createHazard();
  assert.equal(hazard.state, "SAFE");
  assert.equal(hazard.canStartMeasurement(2.5), true);

  hazard.update(3);
  assert.equal(hazard.state, "WARNING");
  assert.equal(hazard.isUnsafe, true);
  assert.equal(hazard.canStartMeasurement(2.5), false);
  assert.equal(flywheel.torqueBackspin, false);

  hazard.update(2);
  assert.equal(hazard.state, "BACKSPIN");
  assert.equal(hazard.isBackspinning, true);
  assert.equal(flywheel.torqueBackspin, true);

  hazard.update(3);
  assert.equal(hazard.state, "RECOVERY");
  assert.equal(hazard.isUnsafe, false);
  assert.equal(flywheel.torqueBackspin, false);
  hazard.update(2);
  assert.equal(hazard.state, "SAFE");
  assert.equal(hazard.canStartMeasurement(2.5), true);
});

test("Torque hazards reject scans that cannot finish before the safe window closes", () => {
  const { hazard } = createHazard();
  hazard.update(hazard.safeDuration - 0.5);

  assert.equal(hazard.state, "SAFE");
  assert.equal(hazard.timeRemaining, 0.5);
  assert.equal(hazard.canStartMeasurement(1), false);
  assert.equal(hazard.canStartMeasurement(0.5), true);
});

test("Torque hazards interrupt scans and never create results while unsafe", () => {
  const { flywheel, hazard } = createHazard();
  const coil = new Coil({ flywheel });
  const hypsometer = new Hypsometer({
    coil,
    ...TURBINE_PIT_LAYOUT.elevation,
    canMeasure: () => hazard.canStartMeasurement(TURBINE_PIT_LAYOUT.elevation.scanDuration),
  });
  coil.energy = hypsometer.energyCost * 2;

  assert.equal(hypsometer.startMeasurement(), true);
  hypsometer.update(0.5);
  hazard.update(3);
  assert.equal(hazard.state, "WARNING");
  assert.equal(hypsometer.startMeasurement(), false);
  assert.equal(hypsometer.status, "BUSY");
  assert.equal(hazard.interruptMeasurement(hypsometer), false);

  hazard.update(2);
  assert.equal(hazard.state, "BACKSPIN");
  assert.equal(hazard.interruptMeasurement(hypsometer), true);
  assert.equal(hypsometer.status, "INTERRUPTED");
  assert.equal(hypsometer.startMeasurement(), false);
  assert.equal(hypsometer.status, "UNSAFE MACHINE");
  assert.equal(hypsometer.activeMeasurement, null);
  assert.equal(hypsometer.progress, 0);
  assert.equal(hypsometer.results.length, 0);
  assert.equal(coil.energy, 30);
});

test("Torque hazard schedules are configurable, resettable, and safely disabled", () => {
  const { flywheel, hazard } = createHazard({ enabled: false });
  assert.equal(hazard.state, "DISABLED");
  assert.equal(hazard.canStartMeasurement(2.5), true);
  hazard.update(1000);
  assert.equal(hazard.state, "DISABLED");
  assert.equal(flywheel.torqueBackspin, false);

  const scheduled = createHazard({ interval: 12, warningDuration: 3 });
  scheduled.hazard.update(5);
  assert.equal(scheduled.hazard.state, "WARNING");
  scheduled.hazard.reset();
  assert.equal(scheduled.hazard.state, "SAFE");
  assert.equal(scheduled.hazard.cycleElapsed, 0);
  scheduled.hazard.update(1_000_000);
  assert.ok(["SAFE", "WARNING", "BACKSPIN", "RECOVERY"].includes(scheduled.hazard.state));
  assert.equal(
    scheduled.flywheel.torqueBackspin,
    scheduled.hazard.state === "BACKSPIN",
  );
});

test("Torque warnings render status and backspin feedback", () => {
  const { hazard } = createHazard();
  const labels = [];
  const colors = [];
  const draw = {
    circle(_x, _y, _radius, options) {
      colors.push(options.stroke);
    },
    text(value, _x, _y, options) {
      labels.push({ value, color: options.color });
    },
  };

  hazard.update(3);
  hazard.render(draw);
  assert.match(labels.at(-1).value, /TORQUE WARNING/);
  assert.ok(colors.length > 0);

  hazard.update(2);
  hazard.render(draw);
  assert.match(labels.at(-1).value, /BACKSPIN/);
});

test("Torque warnings render around the configured flywheel position", () => {
  const flywheel = new Flywheel({ x: 123, y: 234, radius: 20 });
  const hazard = new TorqueHazard({
    flywheel,
    interval: 10,
    warningDuration: 2,
    hazardDuration: 3,
    recoveryDuration: 2,
  });
  const circles = [];
  const draw = {
    circle(x, y, radius) {
      circles.push({ x, y, radius });
    },
    text() {},
  };

  hazard.update(hazard.safeDuration);
  hazard.render(draw);
  assert.equal(circles[0].x, 123);
  assert.equal(circles[0].y, 234);
  assert.ok(circles[0].radius >= 35 && circles[0].radius <= 39);
});

test("Torque warning ring visibly pulses over time", () => {
  const { hazard } = createHazard();
  const radii = [];
  const draw = {
    circle(_x, _y, radius) {
      radii.push(radius);
    },
    text() {},
  };

  hazard.update(hazard.safeDuration);
  hazard.render(draw);
  hazard.update(0.1);
  hazard.render(draw);

  assert.notEqual(radii[0], radii[1]);
});
