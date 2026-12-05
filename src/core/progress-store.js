const STORAGE_KEY = "dynamo-hypsometer-progress-v1";
const STORY_LEVELS = Object.freeze([
  "guided-starter",
  "dual-target",
  "triple-cascade",
  "pressure-maze",
  "core-ascent",
]);
const LEVEL_IDS = new Set([...STORY_LEVELS, "turbine-pit"]);

export class ProgressStore {
  constructor(storage = globalThis.localStorage) {
    if (
      !storage ||
      typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function"
    ) {
      throw new TypeError("ProgressStore requires persistent browser storage.");
    }

    this.storage = storage;
    this.completedLevels = this.load();
  }

  load() {
    const stored = this.storage.getItem(STORAGE_KEY);
    if (stored === null) {
      return new Set();
    }

    const progress = JSON.parse(stored);
    if (
      !progress ||
      typeof progress !== "object" ||
      !Array.isArray(progress.completedLevels) ||
      progress.completedLevels.some((levelId) => !LEVEL_IDS.has(levelId))
    ) {
      throw new Error("Saved game progress has an invalid format.");
    }

    return new Set(progress.completedLevels);
  }

  isUnlocked(levelId) {
    if (!LEVEL_IDS.has(levelId)) {
      return false;
    }
    if (levelId === "turbine-pit") {
      return true;
    }

    const levelIndex = STORY_LEVELS.indexOf(levelId);
    return (
      levelIndex === 0 ||
      this.completedLevels.has(STORY_LEVELS[levelIndex - 1])
    );
  }

  isCompleted(levelId) {
    return this.completedLevels.has(levelId);
  }

  markCompleted(levelId) {
    if (!LEVEL_IDS.has(levelId)) {
      throw new RangeError(`Cannot save progress for unknown level "${levelId}".`);
    }

    this.completedLevels.add(levelId);
    this.storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ completedLevels: [...this.completedLevels] }),
    );
  }
}
