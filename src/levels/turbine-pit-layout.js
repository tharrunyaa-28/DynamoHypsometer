import { GAME_CONFIG } from "../config.js";

export const TURBINE_PIT_LAYOUT = Object.freeze({
  spawn: Object.freeze({
    x: 398,
    y: 524 - GAME_CONFIG.environment.player.height,
  }),
  platforms: Object.freeze([
    Object.freeze({ x: 72, y: 524, width: 370, depth: 28 }),
    Object.freeze({ x: 838, y: 524, width: 370, depth: 28 }),
    Object.freeze({ x: 432, y: 426, width: 68, depth: 22 }),
    Object.freeze({ x: 780, y: 426, width: 68, depth: 22 }),
    Object.freeze({ x: 372, y: 574, width: 536, depth: 28 }),
  ]),
  elevation: Object.freeze({
    datumY: 574,
    metersPerWorldUnit: 0.1,
    points: Object.freeze([
      Object.freeze({ id: "west-deck", label: "WEST DECK", worldY: 524 }),
      Object.freeze({ id: "east-deck", label: "EAST DECK", worldY: 524 }),
      Object.freeze({ id: "upper-west-shelf", label: "UPPER WEST", worldY: 426 }),
      Object.freeze({ id: "upper-east-shelf", label: "UPPER EAST", worldY: 426 }),
      Object.freeze({ id: "lower-crossing", label: "LOWER CROSSING", worldY: 574 }),
    ]),
    sourceId: "west-deck",
    targetId: "upper-east-shelf",
    energyCost: 30,
    scanDuration: 2.5,
  }),
  bridgeConnections: Object.freeze([
    Object.freeze({
      id: "west-terminal",
      x: 442,
      y: 524,
      elevationId: "west-deck",
    }),
    Object.freeze({
      id: "east-terminal",
      x: 780,
      y: 426,
      elevationId: "upper-east-shelf",
    }),
  ]),
  bounds: Object.freeze({
    width: GAME_CONFIG.canvas.width,
    height: GAME_CONFIG.canvas.height,
  }),
});
