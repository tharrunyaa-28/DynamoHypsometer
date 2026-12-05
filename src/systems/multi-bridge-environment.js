import { GAME_CONFIG } from "../config.js";
import {
  drawBarometricTube,
  drawIndustrialMachine,
  drawMechanicalPipe,
  drawMetalPlatform,
  drawWarningIndicator,
} from "../entities/industrial-machinery.js";

const { width, height } = GAME_CONFIG.canvas;
const { palette } = GAME_CONFIG.environment;

export function createMultiBridgeEnvironment(layout, theme) {
  return function renderMultiBridgeEnvironment(renderer, renderActors = () => {}) {
    renderer.renderBackground((draw) => {
      draw.rectangle(0, 0, width, height, { fill: palette.charcoal });
      draw.rectangle(0, 0, width, 112, { fill: palette.deepCharcoal });
      draw.rectangle(28, 112, 1224, 540, {
        fill: "#172126",
        stroke: palette.steelDark,
        lineWidth: 4,
      });
      draw.rectangle(48, 132, 1184, 496, {
        fill: "#0c1215",
        stroke: palette.steel,
        lineWidth: 2,
      });

      for (let shaftX = 128; shaftX < width - 80; shaftX += 180) {
        draw.rectangle(shaftX, 136, 26, 490, {
          fill: palette.deepCharcoal,
          stroke: palette.steelDark,
          lineWidth: 2,
        });
        draw.line(shaftX + 7, 144, shaftX + 7, 620, {
          color: palette.steel,
          lineWidth: 2,
        });
        draw.line(shaftX + 19, 144, shaftX + 19, 620, {
          color: palette.steel,
          lineWidth: 2,
        });
      }

      drawMechanicalPipe(draw, [
        { x: 72, y: 146 },
        { x: 72, y: 320 },
        { x: 160, y: 320 },
        { x: 160, y: layout.platforms[0].y - 10 },
      ], { width: 18, color: theme.accent });
      drawMechanicalPipe(draw, [
        { x: 1208, y: 146 },
        { x: 1208, y: 320 },
        { x: 1120, y: 320 },
        { x: 1120, y: layout.exit.floorY - 10 },
      ], { width: 18, color: palette.energyOrange });

      for (let beamX = 92; beamX <= 1190; beamX += 76) {
        draw.line(beamX, 118, beamX + 34, 138, {
          color: palette.steelDark,
          lineWidth: 5,
        });
        draw.circle(beamX, 122, 3, { fill: palette.steelLight });
      }
      draw.rectangle(50, 624, 1180, 28, {
        fill: palette.deepCharcoal,
        stroke: palette.steel,
        lineWidth: 2,
      });
    });

    renderer.renderWorld((draw) => {
      for (const platform of layout.platforms) {
        drawMetalPlatform(draw, platform.x, platform.y, platform.width, platform.depth);
      }

      drawIndustrialMachine(draw, {
        x: layout.platforms[0].x + 8,
        y: layout.platforms[0].y - 112,
        width: Math.min(132, layout.platforms[0].width - 16),
        height: 88,
        label: theme.machineLabel,
        accent: theme.accent,
      });

      for (const [index, objective] of layout.bridgeObjectives.entries()) {
        const [source, target] = objective.connections;
        const tubeHeight = Math.min(92, Math.max(50, target.y - 296));
        drawBarometricTube(draw, target.x - 19, 276, tubeHeight, {
          reading: 42 + index * 9,
          label: `TARGET ${String.fromCharCode(65 + index)}`,
        });
        draw.rectangle(target.x - 24, target.y - 72, 48, 62, {
          fill: palette.deepCharcoal,
          stroke: theme.accent,
          lineWidth: 2,
        });
        draw.line(target.x, target.y - 72, target.x, target.y - 10, {
          color: theme.accent,
          lineWidth: 3,
        });
        draw.text(objective.label, target.x, target.y - 82, {
          color: theme.accent,
          font: "7px monospace",
          align: "center",
        });
        draw.circle(source.x, source.y, 4, {
          fill: palette.deepCharcoal,
          stroke: palette.electricBlue,
          lineWidth: 2,
        });
      }
    });

    renderer.renderWorld(renderActors);

    renderer.renderForeground((draw) => {
      drawWarningIndicator(draw, 72, 158, "TORQUE", palette.warningRed);
      drawWarningIndicator(draw, 1100, 158, "PRESSURE", theme.accent);
      draw.rectangle(360, 136, 560, 34, {
        fill: palette.deepCharcoal,
        stroke: palette.steel,
      });
      draw.text(theme.environmentLabel, 640, 158, {
        color: palette.steelLight,
        font: "10px monospace",
        align: "center",
      });
    });
  };
}
