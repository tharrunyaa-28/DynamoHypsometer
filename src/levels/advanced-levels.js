import { GAME_CONFIG } from "../config.js";
import { createMultiBridgeEnvironment } from "../systems/multi-bridge-environment.js";

const { width, height } = GAME_CONFIG.canvas;
const playerHeight = GAME_CONFIG.environment.player.height;
const floor = Object.freeze({ x: 48, y: 650, width: 1184, depth: 28 });

function panelLayout(objectiveCount, index) {
  const gap = 12;
  const margin = 32;
  const panelWidth =
    (width - margin * 2 - gap * (objectiveCount - 1)) / objectiveCount;
  return {
    x: margin + index * (panelWidth + gap),
    y: 176,
    width: panelWidth,
    height: 82,
  };
}

function createLayout(id, deckSpecs, energyCosts, scanDurations) {
  const decks = deckSpecs.map(([x, y, deckWidth], index) => ({
    x,
    y,
    width: deckWidth,
    depth: 26,
    elevationId: `${id}-deck-${index + 1}`,
    label: `DECK ${index + 1}`,
  }));
  const bridgeObjectives = decks.slice(0, -1).map((sourceDeck, index) => {
    const targetDeck = decks[index + 1];
    const objectiveIndex = index + 1;
    const source = Object.freeze({
      id: `${id}-source-${objectiveIndex}`,
      x: sourceDeck.x + sourceDeck.width,
      y: sourceDeck.y,
      elevationId: sourceDeck.elevationId,
    });
    const target = Object.freeze({
      id: `${id}-target-${objectiveIndex}`,
      x: targetDeck.x,
      y: targetDeck.y,
      elevationId: targetDeck.elevationId,
    });
    const sourcePoint = Object.freeze({
      id: source.elevationId,
      label: sourceDeck.label,
      worldY: sourceDeck.y,
    });
    const targetPoint = Object.freeze({
      id: target.elevationId,
      label: targetDeck.label,
      worldY: targetDeck.y,
    });
    const panel = panelLayout(decks.length - 1, index);
    const blocks = Object.freeze([
      Object.freeze({
        id: `${id}-positive-${objectiveIndex}`,
        polarity: "positive",
        x: 66 + index * 84,
        y: 596,
      }),
      Object.freeze({
        id: `${id}-negative-${objectiveIndex}`,
        polarity: "negative",
        x: 108 + index * 84,
        y: 596,
      }),
    ]);

    return Object.freeze({
      id: `${id}-bridge-${objectiveIndex}`,
      label: `SPAN ${String.fromCharCode(65 + index)}`,
      connections: Object.freeze([source, target]),
      blocks,
      elevation: Object.freeze({
        datumY: 650,
        metersPerWorldUnit: 0.1,
        points: Object.freeze([sourcePoint, targetPoint]),
        sourceId: sourcePoint.id,
        targetId: targetPoint.id,
        energyCost: energyCosts[index],
        scanDuration: scanDurations[index],
        panel: Object.freeze(panel),
        scanLine: Object.freeze({
          xStart: Math.max(55, target.x - 105),
          xEnd: target.x + 25,
          yStart: 292,
          yEnd: Math.min(620, target.y + 35),
        }),
      }),
    });
  });

  const lastDeck = decks.at(-1);
  const platforms = Object.freeze([
    ...decks.map(({ x, y, width: deckWidth, depth }) =>
      Object.freeze({ x, y, width: deckWidth, depth }),
    ),
    floor,
  ]);
  const bridgeConnections = Object.freeze(
    bridgeObjectives.flatMap((objective) => objective.connections),
  );

  return Object.freeze({
    spawn: Object.freeze({
      x: decks[0].x + 18,
      y: decks[0].y - playerHeight,
    }),
    platforms,
    bounds: Object.freeze({ width, height }),
    exit: Object.freeze({
      x: lastDeck.x + lastDeck.width - 50,
      y: lastDeck.y - 64,
      width: 44,
      height: 64,
      floorY: lastDeck.y,
    }),
    elevation: bridgeObjectives[0].elevation,
    bridgeConnections,
    bridgeObjectives: Object.freeze(bridgeObjectives),
  });
}

function createLevelDefinition({
  id,
  name,
  subtitle,
  warning,
  environmentLabel,
  machineLabel,
  accent,
  decks,
  energyCosts,
  scanDurations,
  torque,
}) {
  const layout = createLayout(id, decks, energyCosts, scanDurations);
  return Object.freeze({
    id,
    layout,
    levelName: name,
    subtitle,
    warning,
    instructions: "A / D MOVE · W / SPACE JUMP · E DRIVE · SHIFT + E REVERSE · F COIL · M SCAN · R RESTART · DRAG MATCHED BLOCKS",
    renderEnvironment: createMultiBridgeEnvironment(layout, {
      environmentLabel,
      machineLabel,
      accent,
    }),
    levelIndexLabel: `${name.split(" / ")[0]} /// ${environmentLabel}`,
    completionLabel: `${name.split(" / ")[0]} / ALL SPANS VERIFIED`,
    completionDescription: "Every measured bridge is stable. Reach the unlocked exit to complete the stage.",
    flywheelOptions: {
      x: layout.platforms[0].x + 58,
      y: layout.platforms[0].y - 52,
    },
    coilOptions: {
      x: layout.platforms[0].x + Math.min(112, layout.platforms[0].width - 22),
      y: layout.platforms[0].y - 54,
    },
    torqueHazardConfig: {
      ...GAME_CONFIG.environment.torqueHazard,
      ...torque,
    },
  });
}

export const ADVANCED_LEVEL_DEFINITIONS = Object.freeze([
  createLevelDefinition({
    id: "triple-cascade",
    name: "LEVEL 3 / TRIPLE CASCADE",
    subtitle: "THREE ELEVATION SPANS / CASCADE LOCKWORKS",
    warning: "CASCADE TORQUE / PLAN EACH SAFE SCAN",
    environmentLabel: "SECTOR 03 / TRIPLE CASCADE ARRAY",
    machineLabel: "CASCADE / 03",
    accent: GAME_CONFIG.environment.palette.electricBlue,
    decks: [
      [64, 574, 205],
      [359, 444, 205],
      [654, 574, 205],
      [949, 444, 270],
    ],
    energyCosts: [30, 32, 34],
    scanDurations: [2.4, 2.2, 2],
    torque: {
      interval: 21,
      warningDuration: 2,
      hazardDuration: 3,
      recoveryDuration: 2,
    },
  }),
  createLevelDefinition({
    id: "pressure-maze",
    name: "LEVEL 4 / PRESSURE MAZE",
    subtitle: "FOUR CONNECTED SPANS / PRESSURE MAZE",
    warning: "PRESSURE SURGE / SAFE WINDOWS NARROW",
    environmentLabel: "SECTOR 04 / PRESSURE MATRIX",
    machineLabel: "PRESSURE / 04",
    accent: GAME_CONFIG.environment.palette.energyOrange,
    decks: [
      [45, 596, 130],
      [280, 470, 130],
      [515, 596, 130],
      [750, 470, 130],
      [985, 596, 235],
    ],
    energyCosts: [22, 24, 26, 28],
    scanDurations: [2.3, 2.2, 2.1, 2],
    torque: {
      interval: 19,
      warningDuration: 2,
      hazardDuration: 3,
      recoveryDuration: 2,
    },
  }),
  createLevelDefinition({
    id: "core-ascent",
    name: "LEVEL 5 / CORE ASCENT",
    subtitle: "FIVE BRIDGE SPANS / DEEP TURBINE CORE",
    warning: "CORE PRESSURE / CHARGE BETWEEN SCANS",
    environmentLabel: "SECTOR 05 / DEEP TURBINE CORE",
    machineLabel: "CORE DRIVE / 05",
    accent: GAME_CONFIG.environment.palette.warningRed,
    decks: [
      [38, 600, 110],
      [256, 470, 110],
      [474, 600, 110],
      [692, 470, 110],
      [910, 600, 110],
      [1128, 470, 110],
    ],
    energyCosts: [25, 25, 25, 25, 25],
    scanDurations: [2.5, 2.4, 2.3, 2.2, 2.1],
    torque: {
      interval: 17,
      warningDuration: 2,
      hazardDuration: 4,
      recoveryDuration: 2,
    },
  }),
]);
