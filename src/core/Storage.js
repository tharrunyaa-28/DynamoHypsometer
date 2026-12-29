/**
 * @fileoverview Safe localStorage wrapper for persistent records & preferences.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  const DEFAULT_DATA = {
    highScore: 0,
    bestAltitude: 0,
    totalCalibrations: 0,
    unlockedLevel: 1,
    completedLevels: [],
    bestLevelScores: {},
    muted: false
  };

  class Storage {
    constructor(key) {
      this.key = key || NS.Config.STORAGE_KEY;
      this.data = Object.assign({}, DEFAULT_DATA);
      this.load();
    }

    load() {
      try {
        const raw = global.localStorage.getItem(this.key);
        if (!raw) return this.data;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          this.data = Object.assign({}, DEFAULT_DATA, parsed);
        }
      } catch (_err) {
        // Fallback to in-memory defaults when storage is unavailable
      }
      return this.data;
    }

    save() {
      try {
        global.localStorage.setItem(this.key, JSON.stringify(this.data));
      } catch (_err) {
        // Ignore quota / privacy mode errors
      }
    }

    updateRecords(score, altitude, calibrations) {
      let isNewRecord = false;
      if (score > this.data.highScore) {
        this.data.highScore = Math.floor(score);
        isNewRecord = true;
      }
      if (altitude > this.data.bestAltitude) {
        this.data.bestAltitude = Math.floor(altitude);
        isNewRecord = true;
      }
      this.data.totalCalibrations += calibrations;
      this.save();
      return isNewRecord;
    }

    setMuted(muted) {
      this.data.muted = Boolean(muted);
      this.save();
    }

    recordLevelCompletion(levelNumber, score, measurements, bridges, timeRemaining) {
      const completed = new Set(this.data.completedLevels || []);
      completed.add(levelNumber);
      this.data.completedLevels = Array.from(completed).sort((a, b) => a - b);
      this.data.unlockedLevel = Math.max(
        this.data.unlockedLevel || 1,
        levelNumber >= 2 ? 2 : levelNumber + 1
      );
      const key = String(levelNumber);
      const previous = this.data.bestLevelScores[key] || 0;
      this.data.bestLevelScores[key] = Math.max(previous, score);
      this.data.lastLevelSummary = {
        levelNumber,
        score,
        measurements,
        bridges,
        timeRemaining,
        completedAt: new Date().toISOString()
      };
      this.save();
    }

    isLevelUnlocked(levelNumber) {
      return levelNumber <= (this.data.unlockedLevel || 1);
    }
  }

  NS.Storage = Storage;
})(window);
