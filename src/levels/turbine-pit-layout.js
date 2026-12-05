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
  bounds: Object.freeze({
    width: GAME_CONFIG.canvas.width,
    height: GAME_CONFIG.canvas.height,
  }),
});
