import assert from "node:assert/strict";
import test from "node:test";
import { PolarityBlock } from "../src/entities/polarity-block.js";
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

test("Bridge requires snapped opposite-polarity blocks and a matching measurement", () => {
  const positive = createBlock("positive", "positive");
  const negative = createBlock("negative", "negative", 900);
  const hypsometer = {
    hasSuccessfulMeasurement(sourceId, targetId) {
      return sourceId === west.elevationId && targetId === east.elevationId;
    },
  };
  assert.equal(
    validateBridge([positive, negative], hypsometer).reason,
    "blocks-not-snapped",
  );

  dragToConnection(positive, west);
  dragToConnection(negative, east, { otherBlocks: [positive] });
  assert.deepEqual(validateBridge([positive, negative], hypsometer, {
    sourceConnectionId: west.id,
    targetConnectionId: east.id,
    sourceElevationId: west.elevationId,
    targetElevationId: east.elevationId,
  }), { valid: true, reason: "bridge-validated" });

  const samePolarity = createBlock("same", "positive", 900);
  dragToConnection(samePolarity, east, { otherBlocks: [positive] });
  assert.equal(validateBridge([positive, samePolarity], hypsometer, {
    sourceConnectionId: west.id,
    targetConnectionId: east.id,
    sourceElevationId: west.elevationId,
    targetElevationId: east.elevationId,
  }).reason, "same-polarity");

  assert.equal(validateBridge([positive, negative], {
    hasSuccessfulMeasurement: () => false,
  }, {
    sourceConnectionId: west.id,
    targetConnectionId: east.id,
    sourceElevationId: west.elevationId,
    targetElevationId: east.elevationId,
  }).reason, "measurement-required");
});
