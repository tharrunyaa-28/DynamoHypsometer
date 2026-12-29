/**
 * @fileoverview Centralized configuration, altitude zones, and tuning constants.
 * All modules attach to window.DynamoHypsometer so the project works cleanly
 * both over HTTP and directly from file:// without CORS module errors.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  NS.Config = {
    // Logical playfield coordinate system (auto-centered inside responsive viewport)
    WORLD_WIDTH: 760,
    WORLD_HEIGHT: 900,
    PLAY_MARGIN_X: 68,

    // Fixed-timestep simulation settings
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    MAX_DPR: 2,

    // Hypsometric physical constants
    SEA_LEVEL_PRESSURE_KPA: 101.325,
    SEA_LEVEL_BOILING_C: 100.0,
    MIN_TEMP_C: 58.0,
    MAX_TEMP_C: 112.0,
    SWEET_SPOT_HALF_WIDTH_C: 4.0,
    CRITICAL_OVERHEAT_OFFSET_C: 6.8,

    // Player gondola tuning
    PLAYER_START_Y_RATIO: 0.68,
    PLAYER_RADIUS: 28,
    PLAYER_ACCEL_X: 1550,
    PLAYER_MAX_SPEED_X: 430,
    PLAYER_DRAG_X: 4.2,
    MAX_HULL: 4,
    INVULN_DURATION: 1.45,

    // Boiler & ascent physics
    BASE_CLIMB_SPEED: 88,      // m/s (scaled game meters per second for snappy ascent)
    BURNER_CLIMB_BONUS: 122,
    MIN_CLIMB_SPEED: 28,
    PASSIVE_COOL_RATE: 4.1,    // °C/s
    BURNER_HEAT_RATE: 15.8,    // °C/s
    VENT_TEMP_DROP: 11.5,      // °C instant relief
    PULSE_COOLDOWN: 0.55,
    PULSE_RADIUS: 215,
    DYNAMO_DECAY_RATE: 0.085,  // Charge decay per second

    // Scoring & progression
    MILESTONE_STEP_M: 250,
    COMBO_TIMEOUT: 6.0,
    MAX_COMBO: 8,

    // Altitude zone visual palettes and hazard scaling
    ZONES: [
      {
        id: "meadow",
        name: "Alpine Meadow",
        numeral: "I",
        minAltitude: 0,
        maxAltitude: 1000,
        skyTop: [46, 108, 168],
        skyMid: [118, 178, 214],
        skyBottom: [236, 214, 164],
        mountainFar: "#3b5f80",
        mountainMid: "#294661",
        mountainNear: "#1c3246",
        hazardScale: 0.82,
        windStrength: 24,
        snowAmount: 0,
        starAlpha: 0,
        auroraAlpha: 0
      },
      {
        id: "timberline",
        name: "Cloud Timberline",
        numeral: "II",
        minAltitude: 1000,
        maxAltitude: 2500,
        skyTop: [26, 76, 134],
        skyMid: [76, 138, 188],
        skyBottom: [194, 218, 232],
        mountainFar: "#2f5173",
        mountainMid: "#213a54",
        mountainNear: "#14273a",
        hazardScale: 1.0,
        windStrength: 48,
        snowAmount: 0.15,
        starAlpha: 0.08,
        auroraAlpha: 0
      },
      {
        id: "glacier",
        name: "Glacier Ridge",
        numeral: "III",
        minAltitude: 2500,
        maxAltitude: 4200,
        skyTop: [19, 45, 92],
        skyMid: [48, 92, 148],
        skyBottom: [152, 192, 224],
        mountainFar: "#274469",
        mountainMid: "#1a314e",
        mountainNear: "#112138",
        hazardScale: 1.18,
        windStrength: 68,
        snowAmount: 0.65,
        starAlpha: 0.32,
        auroraAlpha: 0.1
      },
      {
        id: "stratosphere",
        name: "Stratosphere Spire",
        numeral: "IV",
        minAltitude: 4200,
        maxAltitude: 6000,
        skyTop: [10, 18, 44],
        skyMid: [26, 42, 86],
        skyBottom: [68, 92, 138],
        mountainFar: "#1a2846",
        mountainMid: "#111c33",
        mountainNear: "#0b1324",
        hazardScale: 1.38,
        windStrength: 82,
        snowAmount: 0.4,
        starAlpha: 0.78,
        auroraAlpha: 0.55
      },
      {
        id: "summit",
        name: "Summit Endless",
        numeral: "V",
        minAltitude: 6000,
        maxAltitude: Infinity,
        skyTop: [6, 10, 26],
        skyMid: [18, 28, 58],
        skyBottom: [58, 66, 104],
        mountainFar: "#141d36",
        mountainMid: "#0d1426",
        mountainNear: "#070b18",
        hazardScale: 1.55,
        windStrength: 94,
        snowAmount: 0.25,
        starAlpha: 1.0,
        auroraAlpha: 0.85
      }
    ],

    // Storage key namespace
    STORAGE_KEY: "dynamo_hypsometer_save_v1"
  };

  NS.States = Object.freeze({
    TITLE: "title",
    PLAYING: "playing",
    PAUSED: "paused",
    GAME_OVER: "gameover"
  });
})(window);
