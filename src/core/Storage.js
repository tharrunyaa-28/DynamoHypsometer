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
  }

  NS.Storage = Storage;
})(window);
