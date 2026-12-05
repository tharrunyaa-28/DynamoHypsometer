import { GAME_CONFIG } from "../config.js";

const palette = GAME_CONFIG.environment.palette;

export function drawIndustrialMachine(
  draw,
  { x, y, width, height, label = "AUXILIARY UNIT", accent = palette.energyOrange },
) {
  draw.rectangle(x, y, width, height, {
    fill: palette.charcoal,
    stroke: palette.steel,
    lineWidth: 4,
  });
  draw.rectangle(x + 9, y + 9, width - 18, height - 18, {
    fill: palette.steelDark,
    stroke: palette.steelLight,
    lineWidth: 1,
  });
  draw.rectangle(x + 16, y + 16, width - 32, 12, { fill: palette.steel });

  const ventY = y + 39;
  for (let index = 0; index < 5; index += 1) {
    const ventX = x + 17 + index * Math.min(15, (width - 48) / 5);
    draw.rectangle(ventX, ventY, 8, Math.max(12, height * 0.19), {
      fill: palette.deepCharcoal,
      stroke: palette.steel,
    });
  }

  const displayWidth = Math.max(30, width * 0.32);
  draw.rectangle(x + width - displayWidth - 17, y + 39, displayWidth, 25, {
    fill: palette.deepCharcoal,
    stroke: palette.steelLight,
  });
  draw.rectangle(x + width - displayWidth - 12, y + 45, 7, 12, { fill: accent });
  draw.text(label, x + 17, y + height - 14, {
    color: palette.steelLight,
    font: "11px monospace",
  });

  for (const [boltX, boltY] of [
    [x + 7, y + 7],
    [x + width - 7, y + 7],
    [x + 7, y + height - 7],
    [x + width - 7, y + height - 7],
  ]) {
    draw.circle(boltX, boltY, 3, { fill: palette.steelLight });
  }
}

export function drawMetalPlatform(draw, x, y, width, depth = 22) {
  draw.rectangle(x, y, width, depth, {
    fill: palette.steelDark,
    stroke: palette.steel,
    lineWidth: 2,
  });
  draw.rectangle(x, y, width, 5, { fill: palette.steelLight });
  draw.rectangle(x, y + depth - 5, width, 3, { fill: palette.deepCharcoal });

  const plateWidth = 40;
  for (let plateX = x + 12; plateX < x + width - 12; plateX += plateWidth) {
    draw.line(plateX, y + 7, plateX + 16, y + depth - 7, {
      color: palette.steel,
      lineWidth: 2,
    });
  }
  for (const boltX of [x + 10, x + width - 10]) {
    draw.circle(boltX, y + depth / 2, 2.5, { fill: palette.steelLight });
  }
}

export function drawMechanicalPipe(
  draw,
  points,
  { color = palette.electricBlue, width = 24, detail = palette.steelLight } = {},
) {
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    draw.line(start.x, start.y, end.x, end.y, {
      color: palette.deepCharcoal,
      lineWidth: width + 10,
      lineCap: "round",
    });
    draw.line(start.x, start.y, end.x, end.y, {
      color: palette.steel,
      lineWidth: width,
      lineCap: "round",
    });
    draw.line(start.x, start.y, end.x, end.y, {
      color,
      lineWidth: Math.max(3, width * 0.27),
      lineCap: "round",
    });
  }

  for (const point of points.slice(1, -1)) {
    draw.circle(point.x, point.y, width * 0.64, {
      fill: palette.steelDark,
      stroke: detail,
      lineWidth: 3,
    });
    draw.circle(point.x, point.y, width * 0.23, { fill: color });
  }
}

export function drawBarometricTube(draw, x, y, height, { reading = 68, label = "BARO" } = {}) {
  const width = 38;
  const fillHeight = Math.max(0, Math.min(1, reading / 100)) * (height - 24);
  draw.rectangle(x, y, width, height, {
    fill: palette.steelDark,
    stroke: palette.steelLight,
    lineWidth: 2,
  });
  draw.rectangle(x + 8, y + 9, width - 16, height - 18, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
  });
  draw.rectangle(x + 11, y + height - 12 - fillHeight, width - 22, fillHeight, {
    fill: palette.deepBlue,
  });

  for (let tick = 0; tick <= 5; tick += 1) {
    const tickY = y + 14 + (tick * (height - 28)) / 5;
    draw.line(x + 25, tickY, x + 34, tickY, {
      color: tick === 2 ? palette.energyOrange : palette.steelLight,
      lineWidth: tick === 2 ? 3 : 1,
    });
  }
  draw.text(label, x - 4, y - 11, { color: palette.steelLight, font: "10px monospace" });
  draw.text(`${reading} kPa`, x - 8, y + height + 18, {
    color: palette.electricBlue,
    font: "10px monospace",
  });
}

export function drawWarningIndicator(draw, x, y, label, color = palette.warningRed) {
  draw.rectangle(x, y, 108, 36, {
    fill: palette.deepCharcoal,
    stroke: palette.steel,
    lineWidth: 2,
  });
  draw.circle(x + 16, y + 18, 7, {
    fill: color,
    stroke: palette.steelLight,
    lineWidth: 1,
  });
  draw.text(label, x + 30, y + 22, { color, font: "10px monospace" });
}

export function drawTurbine(draw, centerX, centerY, radius) {
  draw.circle(centerX, centerY, radius, {
    fill: palette.deepCharcoal,
    stroke: palette.steelLight,
    lineWidth: 8,
  });
  draw.circle(centerX, centerY, radius - 13, {
    fill: palette.steelDark,
    stroke: palette.electricBlue,
    lineWidth: 4,
  });

  for (let blade = 0; blade < 8; blade += 1) {
    const angle = (blade * Math.PI) / 4;
    const nextAngle = angle + Math.PI / 6;
    const innerRadius = radius * 0.22;
    const outerRadius = radius * 0.75;
    const midRadius = radius * 0.53;
    draw.polygon(
      [
        {
          x: centerX + Math.cos(angle) * innerRadius,
          y: centerY + Math.sin(angle) * innerRadius,
        },
        {
          x: centerX + Math.cos(angle) * outerRadius,
          y: centerY + Math.sin(angle) * outerRadius,
        },
        {
          x: centerX + Math.cos(nextAngle) * midRadius,
          y: centerY + Math.sin(nextAngle) * midRadius,
        },
      ],
      { fill: blade % 2 ? palette.steel : palette.steelLight, stroke: palette.deepCharcoal },
    );
  }

  draw.circle(centerX, centerY, radius * 0.23, {
    fill: palette.steel,
    stroke: palette.energyOrange,
    lineWidth: 5,
  });
  draw.circle(centerX, centerY, radius * 0.08, { fill: palette.energyOrange });
}
