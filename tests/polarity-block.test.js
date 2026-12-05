import assert from "node:assert/strict";
import test from "node:test";
import { Bridge } from "../src/entities/bridge.js";
import { Coil } from "../src/entities/coil.js";
import { Flywheel } from "../src/entities/flywheel.js";
import { PolarityBlock } from "../src/entities/polarity-block.js";
import { Hypsometer } from "../src/systems/hypsometer.js";
import { validateBridge } from "../src/systems/bridge-validation.js";
import { TURBINE_PIT_LAYOUT } from "../src/levels/turbine-pit-layout.js";

const [west, east] = TURBINE_PIT_LAYOUT.bridgeConnections;
const platforms = [
  { x: 72, y: 524, width: 370, depth: 28 },
  { x: 780, y: 426, width: 68, depth: 22 },
];

function createBlock(id, polarity, x = 200) {
  return new PolarityBlock({ id, polarity, x, y: 476 });
}

function dragToConnection(block, point, options = {}) {
  const start = { x: block.x + block.width / 2, y: block.y + block.height / 2 };
  assert.equal(block.beginDrag(start), true);
  block.dragTo({ x: point.x, y: point.y - block.height / 2 });
  return block.release(TURBINE_PIT_LAYOUT.bridgeConnections, {
    platforms,
    ...options,
  });
}

function bridgeOptions(source = west, target = east) {
  return {
    sourceConnectionId: source.id,
    targetConnectionId: target.id,
    sourceElevationId: source.elevationId,
    targetElevationId: target.elevationId,
    sourceConnection: source,
    targetConnection: target,
  };
}

function createMeasuredHypsometer() {
  const flywheel = new Flywheel();
  const coil = new Coil({ flywheel });
  const hypsometer = new Hypsometer({
    coil,
    ...TURBINE_PIT_LAYOUT.elevation,
  });
  coil.energy = hypsometer.energyCost;
  assert.equal(hypsometer.startMeasurement(), true);
  hypsometer.update(hypsometer.scanDuration);
  return hypsometer;
}

test("Polarity blocks select, drag, snap to terminals, and reject invalid drops", () => {
  const positive = createBlock("positive", "positive");
  assert.equal(positive.beginDrag({ x: 220, y: 490 }), true);
  assert.equal(positive.selected, true);
  positive.dragTo({ x: west.x, y: west.y - positive.height / 2 });
  assert.deepEqual(positive.release(TURBINE_PIT_LAYOUT.bridgeConnections, { platforms }), {
    snapped: true,
    reason: "snapped",
    connectionId: west.id,
  });
  assert.equal(positive.connectionId, west.id);

  const previous = { x: positive.x, y: positive.y };
  assert.equal(positive.beginDrag({ x: positive.x + 1, y: positive.y + 1 }), true);
  positive.dragTo({ x: 1100, y: 650 });
  assert.equal(
    positive.release(TURBINE_PIT_LAYOUT.bridgeConnections, { platforms }).reason,
    "outside-snap-range",
  );
  assert.deepEqual({ x: positive.x, y: positive.y }, previous);
  assert.equal(positive.connectionId, west.id);
});

test("Polarity blocks reject occupied terminals and colliding placements", () => {
  const first = createBlock("first", "positive");
  const second = createBlock("second", "negative", 900);
  assert.equal(dragToConnection(first, west, { otherBlocks: [second] }).snapped, true);
  assert.equal(
    dragToConnection(second, west, { otherBlocks: [first] }).reason,
    "connection-occupied",
  );

  const collidingBlock = createBlock("colliding", "negative", 900);
  const collisionPoint = { id: "blocked", x: 100, y: 110 };
  assert.equal(collidingBlock.beginDrag({ x: 920, y: 490 }), true);
  collidingBlock.dragTo({ x: 100, y: 110 - collidingBlock.height / 2 });
  assert.equal(
    collidingBlock.release([collisionPoint], {
      platforms: [{ x: 0, y: 100, width: 200, depth: 20 }],
    }).reason,
    "placement-collision",
  );
});

test("Polarity block compatibility only permits opposite polarities", () => {
  const positive = createBlock("positive", "positive");
  const negative = createBlock("negative", "negative");
  const otherPositive = createBlock("other-positive", "positive");
  assert.equal(positive.compatibleWith(negative), true);
  assert.equal(positive.compatibleWith(otherPositive), false);
  assert.throws(() => createBlock("invalid", "neutral"), /positive or negative/);
});

test("Connected polarity blocks render an energy glow", () => {
  const block = createBlock("positive", "positive");
  block.connectionId = west.id;
  const glowCircles = [];
  block.render({
    rectangle() {},
    text() {},
    circle(...args) {
      glowCircles.push(args);
    },
  });

  assert.equal(glowCircles.length, 1);
  assert.equal(glowCircles[0][2], 28);
});

test("Bridge requires snapped opposite-polarity blocks and a matching measurement", () => {
  const positive = createBlock("positive", "positive");
  const negative = createBlock("negative", "negative", 900);
  const hypsometer = createMeasuredHypsometer();
  assert.equal(
    validateBridge([positive, negative], hypsometer, bridgeOptions()).reason,
    "blocks-not-snapped",
  );

  dragToConnection(positive, west);
  dragToConnection(negative, east, { otherBlocks: [positive] });
  const validation = validateBridge(
    [positive, negative],
    hypsometer,
    bridgeOptions(),
  );
  assert.equal(validation.valid, true);
  assert.equal(validation.reason, "bridge-validated");
  assert.equal(validation.span, Math.hypot(east.x - west.x, east.y - west.y));
  assert.equal(validation.differenceMeters, 9.8);

  const samePolarity = createBlock("same", "positive", 900);
  dragToConnection(samePolarity, east, { otherBlocks: [positive] });
  assert.equal(
    validateBridge([positive, samePolarity], hypsometer, bridgeOptions()).reason,
    "same-polarity",
  );

  const unmeasured = new Hypsometer({
    coil: new Coil({ flywheel: new Flywheel() }),
    ...TURBINE_PIT_LAYOUT.elevation,
  });
  assert.equal(
    validateBridge([positive, negative], unmeasured, bridgeOptions()).reason,
    "measurement-required",
  );
});

test("Bridge validates elevation geometry and only provides collision after formation", () => {
  const positive = createBlock("positive", "positive");
  const negative = createBlock("negative", "negative", 900);
  const hypsometer = createMeasuredHypsometer();
  dragToConnection(positive, west);
  dragToConnection(negative, east, { otherBlocks: [positive] });

  const incompatibleTarget = { ...east, y: east.y - 20 };
  assert.equal(
    validateBridge(
      [positive, negative],
      hypsometer,
      bridgeOptions(west, incompatibleTarget),
    ).reason,
    "elevation-incompatible",
  );
  const steepTarget = { ...east, x: west.x + 40 };
  assert.equal(
    validateBridge(
      [positive, negative],
      hypsometer,
      bridgeOptions(west, steepTarget),
    ).reason,
    "slope-too-steep",
  );
  const corruptedMeasurement = createMeasuredHypsometer();
  corruptedMeasurement.results[0] = {
    ...corruptedMeasurement.results[0],
    differenceMeters: Number.NaN,
  };
  assert.equal(
    validateBridge(
      [positive, negative],
      corruptedMeasurement,
      bridgeOptions(),
    ).reason,
    "measurement-mismatch",
  );
  assert.throws(
    () => new Bridge({
      validation: { valid: false, reason: "measurement-required" },
    }),
    /requires validated connections/,
  );

  const bridge = new Bridge({
    validation: validateBridge([positive, negative], hypsometer, bridgeOptions()),
    formationDuration: 1,
  });
  assert.equal(bridge.state, "forming");
  assert.equal(bridge.collisionSurfaces.length, 0);
  bridge.update(0.5);
  assert.equal(bridge.progress, 0.5);
  assert.equal(bridge.collisionSurfaces.length, 0);
  bridge.update(0.5);
  assert.equal(bridge.isStable, true);
  assert.equal(bridge.collisionSurfaces.length, 1);
  bridge.update(0.1, { safe: false });
  assert.equal(bridge.state, "unstable");
  assert.equal(bridge.collisionSurfaces.length, 0);
  bridge.update(0.1);
  assert.equal(bridge.isStable, true);
});
