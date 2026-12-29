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

    // Player gondola tuning (smooth 4-directional shaft navigation)
    PLAYER_START_Y_RATIO: 0.68,
    PLAYER_RADIUS: 28,
    PLAYER_ACCEL_X: 1750,
    PLAYER_MAX_SPEED_X: 450,
    PLAYER_DRAG_X: 4.8,
    PLAYER_ACCEL_Y: 1600,
    PLAYER_MAX_SPEED_Y: 360,
    PLAYER_DRAG_Y: 5.0,
    GRAVITY: 760,
    JUMP_VELOCITY: -410,
    GROUND_EPSILON: 2,
    PLAY_MIN_Y: 168,
    PLAY_MAX_Y: 822,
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
    LEVEL_1_REQUIRED_BRIDGES: 2,
    LEVEL_1_REQUIRED_TUBE_READINGS: 2,

    // Hydroelectric turbine shaft sector palettes & hazard scaling
    ZONES: [
      {
        id: "tailrace",
        name: "Tailrace Sump",
        numeral: "I",
        minAltitude: 0,
        maxAltitude: 1000,
        shaftTop: [12, 34, 52],
        shaftMid: [18, 56, 78],
        shaftBottom: [14, 78, 92],
        wallDark: "#152534",
        wallMid: "#22384c",
        wallLight: "#335069",
        waterTint: [34, 211, 238],
        accentGlow: [251, 191, 36],
        hazardScale: 0.82,
        windStrength: 24,
        mistAmount: 0.72
      },
      {
        id: "runner",
        name: "Runner Gallery",
        numeral: "II",
        minAltitude: 1000,
        maxAltitude: 2500,
        shaftTop: [16, 36, 58],
        shaftMid: [22, 62, 88],
        shaftBottom: [16, 86, 108],
        wallDark: "#172638",
        wallMid: "#253b54",
        wallLight: "#3a5a78",
        waterTint: [56, 189, 248],
        accentGlow: [245, 158, 11],
        hazardScale: 1.0,
        windStrength: 46,
        mistAmount: 0.8
      },
      {
        id: "penstock",
        name: "Penstock Manifold",
        numeral: "III",
        minAltitude: 2500,
        maxAltitude: 4200,
        shaftTop: [18, 30, 56],
        shaftMid: [28, 52, 88],
        shaftBottom: [24, 78, 112],
        wallDark: "#182236",
        wallMid: "#273754",
        wallLight: "#3d5378",
        waterTint: [45, 212, 191],
        accentGlow: [251, 146, 60],
        hazardScale: 1.18,
        windStrength: 66,
        mistAmount: 0.85
      },
      {
        id: "dynamo",
        name: "Dynamo Hall",
        numeral: "IV",
        minAltitude: 4200,
        maxAltitude: 6000,
        shaftTop: [18, 22, 46],
        shaftMid: [34, 42, 76],
        shaftBottom: [28, 66, 98],
        wallDark: "#171b2e",
        wallMid: "#262f4b",
        wallLight: "#3c4b74",
        waterTint: [94, 234, 212],
        accentGlow: [250, 204, 21],
        hazardScale: 1.38,
        windStrength: 80,
        mistAmount: 0.72
      },
      {
        id: "spillway",
        name: "Spillway Crown",
        numeral: "V",
        minAltitude: 6000,
        maxAltitude: Infinity,
        shaftTop: [12, 24, 46],
        shaftMid: [22, 58, 92],
        shaftBottom: [42, 118, 146],
        wallDark: "#132036",
        wallMid: "#203652",
        wallLight: "#365c82",
        waterTint: [103, 232, 249],
        accentGlow: [253, 224, 71],
        hazardScale: 1.55,
        windStrength: 92,
        mistAmount: 0.65
      }
    ],

    // Storage key namespace
    STORAGE_KEY: "dynamo_hypsometer_save_v1"
  };

  NS.States = Object.freeze({
    TITLE: "title",
    PLAYING: "playing",
    PAUSED: "paused",
    GAME_OVER: "gameover",
    VICTORY: "victory"
  });
})(window);
