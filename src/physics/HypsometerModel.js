/**
 * @fileoverview Authentic (game-scaled) Hypsometer physics model:
 * converts altitude (m) -> atmospheric pressure (kPa) -> water boiling point (°C).
 * As you ascend, air pressure drops and water boils at a lower temperature.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  const HypsometerModel = {
    /**
     * Barometric formula approximation for atmospheric pressure in kPa.
     * @param {number} altitudeM Altitude in meters (>= 0)
     * @returns {number} Pressure in kPa
     */
    pressureAtAltitude(altitudeM) {
      const h = Math.max(0, altitudeM);
      const p0 = NS.Config.SEA_LEVEL_PRESSURE_KPA;
      // Standard troposphere lapse-rate relation (clamped above ~10km for safety)
      const factor = Math.max(0.22, 1 - 2.25577e-5 * Math.min(h, 11000));
      return p0 * Math.pow(factor, 5.25588);
    },

    /**
     * Clausius-Clapeyron inspired boiling point of water for the given altitude.
     * Returns ~100.0°C at 0m, ~93.4°C at 2,000m, ~80.5°C at 6,000m.
     * @param {number} altitudeM
     * @returns {number} Boiling point in °C
     */
    boilingPointAtAltitude(altitudeM) {
      const p = this.pressureAtAltitude(altitudeM);
      const p0 = NS.Config.SEA_LEVEL_PRESSURE_KPA;
      // Logarithmic Antoine-style slope tuned closely to real hypsometric tables
      const tb = 100.0 + 27.6 * Math.log(p / p0);
      return Math.max(66.0, Math.min(100.0, tb));
    },

    /**
     * Return the active sweet-spot temperature band [low, high] around boiling point.
     * @param {number} altitudeM
     */
    sweetSpotBand(altitudeM) {
      const tb = this.boilingPointAtAltitude(altitudeM);
      const half = NS.Config.SWEET_SPOT_HALF_WIDTH_C;
      // Band subtly tightens above 3500m for thrilling high-altitude skill
      const altitudeTighten = Math.min(1.1, Math.max(0, (altitudeM - 2500) / 5000));
      const w = half - altitudeTighten;
      return {
        boilingC: tb,
        lowC: tb - w,
        highC: tb + w,
        criticalC: tb + NS.Config.CRITICAL_OVERHEAT_OFFSET_C
      };
    },

    /**
     * Map a temperature (°C) into normalized [0, 1] gauge coordinates.
     * @param {number} tempC
     */
    normalizeTemp(tempC) {
      const min = NS.Config.MIN_TEMP_C;
      const max = NS.Config.MAX_TEMP_C;
      return Math.max(0, Math.min(1, (tempC - min) / (max - min)));
    },

    /**
     * Find current altitude zone and interpolation info toward the next zone.
     * @param {number} altitudeM
     */
    zoneAtAltitude(altitudeM) {
      const zones = NS.Config.ZONES;
      let idx = 0;
      for (let i = 0; i < zones.length; i++) {
        if (altitudeM >= zones[i].minAltitude) {
          idx = i;
        }
      }
      const current = zones[idx];
      const next = zones[Math.min(zones.length - 1, idx + 1)];
      let blend = 0;
      if (idx < zones.length - 1) {
        const span = Math.max(1, current.maxAltitude - current.minAltitude);
        const raw = (altitudeM - current.minAltitude) / span;
        // Blend smoothly during the final 28% of each zone
        blend = Math.max(0, Math.min(1, (raw - 0.72) / 0.28));
      }
      return { index: idx, current, next, blend };
    }
  };

  NS.HypsometerModel = HypsometerModel;
})(window);
