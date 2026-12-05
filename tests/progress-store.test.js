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

test("ProgressStore unlocks story levels sequentially and persists completions", () => {
  const storage = new MemoryStorage();
  let progress = new ProgressStore(storage);
  const storyLevels = [
    "guided-starter",
    "dual-target",
    "triple-cascade",
    "pressure-maze",
    "core-ascent",
  ];

  assert.equal(progress.isUnlocked("guided-starter"), true);
  assert.equal(progress.isUnlocked("dual-target"), false);
  assert.equal(progress.isUnlocked("triple-cascade"), false);
  assert.equal(progress.isUnlocked("pressure-maze"), false);
  assert.equal(progress.isUnlocked("core-ascent"), false);

  for (let index = 0; index < storyLevels.length; index += 1) {
    progress.markCompleted(storyLevels[index]);
    progress = new ProgressStore(storage);
    assert.equal(progress.isCompleted(storyLevels[index]), true);
    assert.equal(
      progress.isUnlocked(storyLevels[index + 1] ?? "turbine-pit"),
      true,
    );
    if (storyLevels[index + 1]) {
      assert.equal(progress.isUnlocked(storyLevels[index + 1]), true);
    }
    if (storyLevels[index + 2]) {
      assert.equal(progress.isUnlocked(storyLevels[index + 2]), false);
    }
  }
  assert.equal(progress.isUnlocked("turbine-pit"), true);
});

test("ProgressStore accepts existing Level 1 and Level 2 saved progress", () => {
  const storage = new MemoryStorage();
  storage.setItem(
    "dynamo-hypsometer-progress-v1",
    JSON.stringify({ completedLevels: ["guided-starter", "dual-target"] }),
  );
  const progress = new ProgressStore(storage);

  assert.equal(progress.isCompleted("guided-starter"), true);
  assert.equal(progress.isCompleted("dual-target"), true);
  assert.equal(progress.isUnlocked("triple-cascade"), true);
  assert.equal(progress.isUnlocked("pressure-maze"), false);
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
