import assert from "node:assert/strict";
import test from "node:test";
import { GameplayHud } from "../src/ui/gameplay-hud.js";

const fields = [
  "level",
  "playerStatus",
  "flywheelSpeed",
  "coilEnergy",
  "currentElevation",
  "targetElevation",
  "measuredDifference",
  "measurementProgress",
  "bridgeStability",
  "completedObjectives",
  "torqueWarning",
  "objective",
  "instructions",
];

function createRoot() {
  const elements = new Map(
    fields.map((field) => [field, { textContent: "" }]),
  );
  return {
    hidden: true,
    elements,
    querySelector(selector) {
      const field = selector.match(/data-hud-value="([^"]+)"/)?.[1];
      return elements.get(field) ?? null;
    },
  };
}

function createSnapshot(prefix = "") {
  return Object.fromEntries(fields.map((field) => [field, `${prefix}${field}`]));
}

test("GameplayHud displays every level snapshot field and hides on exit", () => {
  const root = createRoot();
  const hud = new GameplayHud(root);
  const snapshot = createSnapshot("live ");

  hud.update(snapshot);

  assert.equal(root.hidden, false);
  for (const field of fields) {
    assert.equal(root.elements.get(field).textContent, snapshot[field]);
  }
  hud.hide();
  assert.equal(root.hidden, true);
});

test("GameplayHud rejects missing fields and malformed snapshots", () => {
  const root = createRoot();
  root.elements.delete("torqueWarning");
  assert.throws(() => new GameplayHud(root), /torqueWarning/);

  const hud = new GameplayHud(createRoot());
  assert.throws(() => hud.update(null), /status snapshot/);
  assert.throws(
    () => hud.update({ ...createSnapshot(), objective: 4 }),
    /objective.*must be a string/,
  );
});
