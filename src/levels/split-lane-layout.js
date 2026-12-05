import { GAME_CONFIG } from "../config.js";

const freezePoints = (points) => Object.freeze(
  points.map((point) => Object.freeze(point)),
);

const lowerConnections = freezePoints([
  { id: "lower-west-terminal", x: 384, y: 540, elevationId: "west-deck" },
  { id: "lower-center-terminal", x: 530, y: 480, elevationId: "center-deck" },
]);

const upperConnections = freezePoints([
  { id: "upper-center-terminal", x: 760, y: 480, elevationId: "center-deck" },
  { id: "upper-east-terminal", x: 910, y: 400, elevationId: "upper-east-deck" },
]);

const bridgeObjectives = Object.freeze([
  Object.freeze({
    id: "lower-lane-bridge",
    label: "LOWER LANE",
    connections: lowerConnections,
    blocks: freezePoints([
      { id: "lower-positive-block", polarity: "positive", x: 160, y: 596 },
      { id: "lower-negative-block", polarity: "negative", x: 210, y: 596 },
    ]),
    elevation: Object.freeze({
      datumY: 600,
      metersPerWorldUnit: 0.1,
      points: freezePoints([
        { id: "west-deck", label: "WEST DECK", worldY: 540 },
        { id: "center-deck", label: "CENTER DECK", worldY: 480 },
      ]),
      sourceId: "west-deck",
      targetId: "center-deck",
      energyCost: 35,
      scanDuration: 2,
      panel: Object.freeze({ x: 70, y: 176, width: 500, height: 88 }),
      scanLine: Object.freeze({ xStart: 190, xEnd: 540, yStart: 278, yEnd: 466 }),
    }),
  }),
  Object.freeze({
    id: "upper-lane-bridge",
    label: "UPPER LANE",
    connections: upperConnections,
    blocks: freezePoints([
      { id: "upper-negative-block", polarity: "negative", x: 260, y: 596 },
      { id: "upper-positive-block", polarity: "positive", x: 310, y: 596 },
    ]),
    elevation: Object.freeze({
      datumY: 600,
      metersPerWorldUnit: 0.1,
      points: freezePoints([
        { id: "center-deck", label: "CENTER DECK", worldY: 480 },
        { id: "upper-east-deck", label: "UPPER EAST", worldY: 400 },
      ]),
      sourceId: "center-deck",
      targetId: "upper-east-deck",
      energyCost: 35,
      scanDuration: 1.6,
      panel: Object.freeze({ x: 710, y: 176, width: 500, height: 88 }),
      scanLine: Object.freeze({ xStart: 740, xEnd: 1090, yStart: 278, yEnd: 366 }),
    }),
  }),
]);

export const SPLIT_LANE_LAYOUT = Object.freeze({
  spawn: Object.freeze({ x: 90, y: 540 - GAME_CONFIG.environment.player.height }),
  platforms: freezePoints([
    { x: 64, y: 540, width: 320, depth: 26 },
    { x: 530, y: 480, width: 230, depth: 26 },
    { x: 910, y: 400, width: 310, depth: 26 },
    { x: 72, y: 650, width: 1136, depth: 28 },
  ]),
  bounds: Object.freeze({
    width: GAME_CONFIG.canvas.width,
    height: GAME_CONFIG.canvas.height,
  }),
  exit: Object.freeze({ x: 1140, y: 332, width: 54, height: 68, floorY: 400 }),
  elevation: bridgeObjectives[0].elevation,
  bridgeConnections: Object.freeze([...lowerConnections, ...upperConnections]),
  bridgeObjectives,
});
