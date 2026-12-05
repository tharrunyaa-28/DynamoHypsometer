const STORAGE_KEY = "dynamo-hypsometer-progress-v1";
const LEVEL_IDS = new Set(["guided-starter", "dual-target", "turbine-pit"]);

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
    return levelId !== "dual-target" || this.completedLevels.has("guided-starter");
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
