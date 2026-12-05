import { GAME_CONFIG } from "../config.js";
import {
  drawBarometricTube,
  drawIndustrialMachine,
  drawMechanicalPipe,
  drawMetalPlatform,
  drawWarningIndicator,
} from "../entities/industrial-machinery.js";
import { SPLIT_LANE_LAYOUT } from "../levels/split-lane-layout.js";

const { width, height } = GAME_CONFIG.canvas;
const { palette } = GAME_CONFIG.environment;

function drawBackground(draw) {
  draw.rectangle(0, 0, width, height, { fill: palette.charcoal });
  draw.rectangle(0, 0, width, 112, { fill: palette.deepCharcoal });
  draw.rectangle(28, 112, 1224, 540, {
    fill: "#172126",
    stroke: palette.steelDark,
    lineWidth: 4,
  });
  draw.rectangle(50, 132, 1180, 498, {
    fill: "#0c1215",
    stroke: palette.steel,
    lineWidth: 2,
  });

  for (const shaftX of [420, 800]) {
    draw.rectangle(shaftX, 136, 34, 490, {
      fill: palette.deepCharcoal,
      stroke: palette.steelDark,
      lineWidth: 3,
    });
    draw.line(shaftX + 8, 144, shaftX + 8, 620, {
      color: palette.steel,
      lineWidth: 3,
    });
    draw.line(shaftX + 26, 144, shaftX + 26, 620, {
      color: palette.steel,
      lineWidth: 3,
    });
  }

  drawMechanicalPipe(draw, [
    { x: 112, y: 146 },
    { x: 112, y: 340 },
    { x: 260, y: 340 },
    { x: 260, y: 510 },
  ], { width: 18, color: palette.electricBlue });
  drawMechanicalPipe(draw, [
    { x: 1166, y: 146 },
    { x: 1166, y: 316 },
    { x: 1048, y: 316 },
    { x: 1048, y: 374 },
  ], { width: 18, color: palette.energyOrange });

  for (let x = 92; x <= 1190; x += 76) {
    draw.line(x, 118, x + 34, 138, { color: palette.steelDark, lineWidth: 5 });
    draw.circle(x, 122, 3, { fill: palette.steelLight });
  }
  draw.rectangle(50, 624, 1180, 28, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
    lineWidth: 2,
  });
}

function drawWorld(draw) {
  for (const platform of SPLIT_LANE_LAYOUT.platforms) {
    drawMetalPlatform(draw, platform.x, platform.y, platform.width, platform.depth);
  }

  drawIndustrialMachine(draw, {
    x: 112,
    y: 430,
    width: 138,
    height: 94,
    label: "DRIVE / 01",
    accent: palette.energyOrange,
  });
  drawIndustrialMachine(draw, {
    x: 1014,
    y: 288,
    width: 152,
    height: 96,
    label: "GENERATOR / 02",
    accent: palette.electricBlue,
  });

  drawBarometricTube(draw, 290, 300, 180, { reading: 58, label: "TARGET A" });
  drawBarometricTube(draw, 906, 252, 152, { reading: 76, label: "TARGET B" });

  draw.rectangle(330, 324, 500, 48, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
    lineWidth: 2,
  });
  draw.text("DUAL ELEVATION ARRAY / INDEPENDENT SCANS", 580, 354, {
    color: palette.steelLight,
    font: "11px monospace",
    align: "center",
  });

  for (const [x, y, label, color] of [
    [384, 540, "LOWER LANE / A", palette.electricBlue],
    [760, 480, "UPPER LANE / B", palette.energyOrange],
  ]) {
    draw.rectangle(x - 20, y - 68, 40, 58, {
      fill: palette.deepCharcoal,
      stroke: color,
      lineWidth: 3,
    });
    draw.line(x, y - 68, x, y - 10, { color, lineWidth: 3 });
    draw.text(label, x, y - 78, {
      color,
      font: "8px monospace",
      align: "center",
    });
  }
}

function drawForeground(draw) {
  drawWarningIndicator(draw, 74, 160, "SPLIT / A", palette.electricBlue);
  drawWarningIndicator(draw, 1082, 160, "SPLIT / B", palette.energyOrange);
  draw.rectangle(462, 136, 356, 34, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
  });
  draw.text("SECTOR 02  /  DUAL-TARGET SHAFT", 640, 158, {
    color: palette.steelLight,
    font: "10px monospace",
    align: "center",
  });
}

export function renderSplitLaneEnvironment(renderer, renderActors = () => {}) {
  renderer.renderBackground(drawBackground);
  renderer.renderWorld(drawWorld);
  renderer.renderWorld(renderActors);
  renderer.renderForeground(drawForeground);
}
