import assert from "node:assert/strict";
import test from "node:test";
import { ProgressStore } from "../src/core/progress-store.js";

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }
}

test("ProgressStore unlocks Level 2 after Level 1 and persists completions", () => {
  const storage = new MemoryStorage();
  const progress = new ProgressStore(storage);

  assert.equal(progress.isUnlocked("guided-starter"), true);
  assert.equal(progress.isUnlocked("dual-target"), false);
  progress.markCompleted("guided-starter");

  const reloadedProgress = new ProgressStore(storage);
  assert.equal(reloadedProgress.isCompleted("guided-starter"), true);
  assert.equal(reloadedProgress.isUnlocked("dual-target"), true);
});

test("ProgressStore rejects invalid saved progress and unknown completions", () => {
  const storage = new MemoryStorage();
  storage.setItem(
    "dynamo-hypsometer-progress-v1",
    JSON.stringify({ completedLevels: ["unknown-level"] }),
  );
  assert.throws(() => new ProgressStore(storage), /invalid format/);
  assert.throws(
    () => new ProgressStore(new MemoryStorage()).markCompleted("unknown-level"),
    /unknown level/,
  );
});
