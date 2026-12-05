import { GAME_CONFIG } from "../config.js";
import {
  drawBarometricTube,
  drawIndustrialMachine,
  drawMechanicalPipe,
  drawMetalPlatform,
  drawTurbine,
  drawWarningIndicator,
} from "../entities/industrial-machinery.js";
import { TURBINE_PIT_LAYOUT } from "../levels/turbine-pit-layout.js";

const { width, height } = GAME_CONFIG.canvas;
const palette = GAME_CONFIG.environment.palette;

function drawBackground(draw) {
  draw.rectangle(0, 0, width, height, { fill: palette.charcoal });
  draw.rectangle(0, 0, width, 116, { fill: palette.deepCharcoal });
  draw.rectangle(0, 116, 128, 486, { fill: "#202a2f", stroke: palette.steelDark });
  draw.rectangle(1152, 116, 128, 486, { fill: "#202a2f", stroke: palette.steelDark });

  draw.polygon(
    [
      { x: 128, y: 120 },
      { x: 405, y: 154 },
      { x: 405, y: 538 },
      { x: 128, y: 572 },
    ],
    { fill: "#1a2429", stroke: palette.steelDark, lineWidth: 3 },
  );
  draw.polygon(
    [
      { x: 1152, y: 120 },
      { x: 875, y: 154 },
      { x: 875, y: 538 },
      { x: 1152, y: 572 },
    ],
    { fill: "#1a2429", stroke: palette.steelDark, lineWidth: 3 },
  );

  for (const beamX of [155, 385, 895, 1125]) {
    draw.rectangle(beamX, 122, 18, 442, { fill: palette.steelDark, stroke: palette.steel });
    for (let boltY = 145; boltY < 555; boltY += 54) {
      draw.circle(beamX + 9, boltY, 3, { fill: palette.steelLight });
    }
  }

  draw.rectangle(126, 112, 1028, 24, { fill: palette.steelDark, stroke: palette.steel });
  draw.rectangle(128, 588, 1024, 36, { fill: palette.deepCharcoal, stroke: palette.steel });
  for (let beamX = 180; beamX <= 1100; beamX += 115) {
    draw.line(beamX, 116, beamX + 70, 136, { color: palette.steel, lineWidth: 4 });
    draw.line(beamX + 70, 136, beamX + 115, 116, { color: palette.steel, lineWidth: 4 });
  }

  draw.rectangle(450, 138, 380, 430, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
    lineWidth: 8,
  });
  draw.rectangle(474, 158, 332, 392, { fill: "#05090b", stroke: palette.steelDark, lineWidth: 3 });
  for (let shaftY = 192; shaftY < 530; shaftY += 84) {
    draw.rectangle(475, shaftY, 330, 9, { fill: "#172126" });
  }
  draw.line(474, 160, 474, 548, { color: palette.electricBlue, lineWidth: 3 });
  draw.line(806, 160, 806, 548, { color: palette.electricBlue, lineWidth: 3 });

  drawMechanicalPipe(
    draw,
    [
      { x: 220, y: 165 },
      { x: 220, y: 350 },
      { x: 320, y: 350 },
      { x: 320, y: 510 },
    ],
    { width: 20, color: palette.electricBlue },
  );
  drawMechanicalPipe(
    draw,
    [
      { x: 1060, y: 165 },
      { x: 1060, y: 350 },
      { x: 960, y: 350 },
      { x: 960, y: 510 },
    ],
    { width: 20, color: palette.energyOrange },
  );

  for (let hazardX = 172; hazardX < 355; hazardX += 34) {
    draw.polygon(
      [
        { x: hazardX, y: 605 },
        { x: hazardX + 17, y: 605 },
        { x: hazardX + 27, y: 621 },
        { x: hazardX + 10, y: 621 },
      ],
      { fill: palette.energyOrange },
    );
  }
  for (let hazardX = 928; hazardX < 1110; hazardX += 34) {
    draw.polygon(
      [
        { x: hazardX, y: 605 },
        { x: hazardX + 17, y: 605 },
        { x: hazardX + 27, y: 621 },
        { x: hazardX + 10, y: 621 },
      ],
      { fill: palette.energyOrange },
    );
  }
}

function drawWorld(draw) {
  for (const platform of TURBINE_PIT_LAYOUT.platforms) {
    drawMetalPlatform(draw, platform.x, platform.y, platform.width, platform.depth);
  }

  drawIndustrialMachine(draw, {
    x: 106,
    y: 392,
    width: 214,
    height: 112,
    label: "PUMP / 01",
    accent: palette.electricBlue,
  });
  drawIndustrialMachine(draw, {
    x: 962,
    y: 392,
    width: 214,
    height: 112,
    label: "GENERATOR / 02",
    accent: palette.energyOrange,
  });

  drawBarometricTube(draw, 342, 252, 206, { reading: 72, label: "PRESSURE A" });
  drawBarometricTube(draw, 900, 252, 206, { reading: 46, label: "PRESSURE B" });

  drawMechanicalPipe(
    draw,
    [
      { x: 320, y: 450 },
      { x: 388, y: 450 },
      { x: 388, y: 486 },
      { x: 500, y: 486 },
    ],
    { width: 18, color: palette.electricBlue },
  );
  drawMechanicalPipe(
    draw,
    [
      { x: 960, y: 450 },
      { x: 892, y: 450 },
      { x: 892, y: 486 },
      { x: 780, y: 486 },
    ],
    { width: 18, color: palette.energyOrange },
  );

  draw.rectangle(500, 356, 280, 168, {
    fill: palette.deepCharcoal,
    stroke: palette.steelLight,
    lineWidth: 8,
  });
  draw.rectangle(516, 372, 248, 136, { fill: palette.steelDark, stroke: palette.steel });
  drawTurbine(draw, 640, 438, 62);

  draw.rectangle(614, 505, 52, 70, { fill: palette.steelDark, stroke: palette.steelLight, lineWidth: 3 });
  draw.rectangle(590, 567, 100, 19, { fill: palette.steel, stroke: palette.steelLight });
  draw.circle(617, 576, 4, { fill: palette.energyOrange });
  draw.circle(640, 576, 4, { fill: palette.electricBlue });
  draw.circle(663, 576, 4, { fill: palette.warningRed });
}

function drawForeground(draw) {
  drawWarningIndicator(draw, 96, 156, "LOCKOUT", palette.warningRed);
  drawWarningIndicator(draw, 1076, 156, "OVERRIDE", palette.energyOrange);

  draw.rectangle(471, 172, 338, 42, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
    lineWidth: 2,
  });
  draw.text("TURBINE SHAFT  /  A-01", 640, 199, {
    color: palette.steelLight,
    font: "14px monospace",
    align: "center",
  });

  draw.rectangle(548, 536, 184, 28, { fill: palette.deepCharcoal, stroke: palette.steel });
  draw.text("RUN STATE: STANDBY", 640, 555, {
    color: palette.energyOrange,
    font: "11px monospace",
    align: "center",
  });

  for (let railY = 282; railY <= 486; railY += 34) {
    draw.rectangle(116, railY, 45, 4, { fill: palette.steel });
    draw.rectangle(1119, railY, 45, 4, { fill: palette.steel });
  }
}

export function renderIndustrialTurbinePit(renderer, renderActors = () => {}) {
  renderer.renderBackground(drawBackground);
  renderer.renderWorld(drawWorld);
  renderer.renderWorld(renderActors);
  renderer.renderForeground(drawForeground);
}
