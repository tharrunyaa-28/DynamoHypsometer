export const GAME_CONFIG = Object.freeze({
  canvas: Object.freeze({
    width: 1280,
    height: 720,
    maxDevicePixelRatio: 2,
  }),
  debug: Object.freeze({
    grid: false,
  }),
  loop: Object.freeze({
    maxDeltaTime: 0.1,
  }),
  render: Object.freeze({
    background: "#141c1d",
    glowCenter: "rgba(90, 112, 91, 0.19)",
    glowEdge: "rgba(12, 18, 19, 0)",
    grid: "rgba(166, 185, 164, 0.055)",
    gridSpacing: 64,
    rings: "rgba(211, 255, 69, 0.16)",
    reticle: "rgba(211, 255, 69, 0.55)",
  }),
  environment: Object.freeze({
    palette: Object.freeze({
      charcoal: "#111719",
      deepCharcoal: "#090e11",
      steel: "#687880",
      steelLight: "#a9b5b7",
      steelDark: "#344149",
      electricBlue: "#27b9e8",
      deepBlue: "#086b91",
      energyOrange: "#ff963d",
      warningRed: "#e34a40",
    }),
    player: Object.freeze({
      width: 38,
      height: 58,
      movementSpeed: 240,
      horizontalAcceleration: 1800,
      friction: 2000,
      jumpVelocity: 600,
      gravity: 1650,
      maxFallSpeed: 900,
      maxPhysicsStep: 1 / 120,
      fallMargin: 120,
    }),
    flywheel: Object.freeze({
      x: 344,
      y: 472,
      radius: 38,
      interactionDistance: 125,
      maximumAngularVelocity: 4.5,
      acceleration: 2.2,
      deceleration: 3.2,
    }),
    coil: Object.freeze({
      x: 465,
      y: 448,
      radius: 30,
      interactionDistance: 130,
      minimumAngularVelocity: 1.2,
      maximumGenerationRate: 18,
      maximumEnergy: 100,
    }),
    bridge: Object.freeze({
      formationDuration: 1.8,
      thickness: 20,
      maximumSlopeRatio: 1.5,
    }),
    torqueHazard: Object.freeze({
      enabled: true,
      interval: 32,
      warningDuration: 2,
      hazardDuration: 3,
      recoveryDuration: 3,
      backspinRatio: 0.65,
    }),
  }),
});

export const CANVAS_WIDTH = GAME_CONFIG.canvas.width;
export const CANVAS_HEIGHT = GAME_CONFIG.canvas.height;
