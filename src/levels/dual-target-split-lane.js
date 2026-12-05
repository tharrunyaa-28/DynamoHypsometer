import { GAME_CONFIG } from "../config.js";
import { Bridge } from "../entities/bridge.js";
import { PolarityBlock } from "../entities/polarity-block.js";
import { Hypsometer } from "../systems/hypsometer.js";
import { renderSplitLaneEnvironment } from "../systems/split-lane-environment.js";
import { validateBridge } from "../systems/bridge-validation.js";
import { IndustrialTurbinePitState } from "./industrial-turbine-pit.js";
import { SPLIT_LANE_LAYOUT } from "./split-lane-layout.js";

const { palette } = GAME_CONFIG.environment;

function formatMeters(value) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} m`;
}

export class DualTargetSplitLaneState extends IndustrialTurbinePitState {
  constructor(
    controls,
    {
      layout = SPLIT_LANE_LAYOUT,
      levelName = "LEVEL 2 / SPLIT-LANE CHALLENGE",
      subtitle = "DUAL TARGET / INDEPENDENT MEASUREMENTS",
      warning = "TORQUE CYCLE / MEASURE WITHIN SAFE WINDOWS",
      instructions = "A / D MOVE · W / SPACE JUMP · E DRIVE · SHIFT + E REVERSE · F COIL · M SCAN · R RESTART · DRAG MATCHED BLOCKS",
      renderEnvironment = renderSplitLaneEnvironment,
      levelIndexLabel = "LEVEL 02 /// DUAL-TARGET CHALLENGE",
      completionLabel = "SECTOR 02 / BOTH BRIDGES VERIFIED",
      completionDescription = "Both measured routes are stable. The split-lane exit is secure.",
      flywheelOptions = { x: 255, y: 500 },
      coilOptions = { x: 360, y: 500 },
      torqueHazardConfig = {
        ...GAME_CONFIG.environment.torqueHazard,
        interval: 24,
        warningDuration: 2,
        hazardDuration: 3,
        recoveryDuration: 2,
      },
    } = {},
  ) {
    super({
      ...controls,
      layout,
      levelName,
      subtitle,
      warning,
      instructions,
      renderEnvironment,
      exitEnabled: true,
      levelIndexLabel,
      completionLabel,
      completionDescription,
      flywheelOptions,
      coilOptions,
      torqueHazardConfig,
    });

    this.objectives = layout.bridgeObjectives.map((objective, index) => {
      const hypsometer = index === 0
        ? this.hypsometer
        : new Hypsometer({
            coil: this.coil,
            ...objective.elevation,
            canMeasure: () =>
              this.torqueHazard.canStartMeasurement(objective.elevation.scanDuration),
          });
      return {
        ...objective,
        hypsometer,
        blocks: objective.blocks.map((block) => new PolarityBlock(block)),
        bridge: null,
        bridgeState: null,
      };
    });
    this.polarityBlocks = this.objectives.flatMap((objective) => objective.blocks);
    this.bridgeState = this.validateObjective(this.objectives[0]);
    for (const objective of this.objectives) {
      objective.bridgeState = this.validateObjective(objective);
    }
  }

  validateObjective(objective) {
    const [source, target] = objective.connections;
    return validateBridge(objective.blocks, objective.hypsometer, {
      sourceConnectionId: source.id,
      targetConnectionId: target.id,
      sourceElevationId: source.elevationId,
      targetElevationId: target.elevationId,
      sourceConnection: source,
      targetConnection: target,
      maximumSlopeRatio: GAME_CONFIG.environment.bridge.maximumSlopeRatio,
    });
  }

  getCollisionSurfaces() {
    return this.objectives.flatMap(
      (objective) => objective.bridge?.collisionSurfaces ?? [],
    );
  }

  updateMeasurementSystems(deltaTime) {
    for (const objective of this.objectives) {
      this.torqueHazard.interruptMeasurement(objective.hypsometer);
      objective.hypsometer.update(deltaTime);
    }
  }

  startMeasurement() {
    const objective = this.objectives.find(
      ({ hypsometer }) =>
        !hypsometer.hasSuccessfulMeasurement(
          hypsometer.sourceId,
          hypsometer.targetId,
        ),
    );
    return objective ? objective.hypsometer.startMeasurement() : false;
  }

  updateBridge(deltaTime, safe) {
    for (const objective of this.objectives) {
      objective.bridgeState = this.validateObjective(objective);
      if (objective.bridgeState.valid && !objective.bridge) {
        objective.bridge = new Bridge({
          validation: objective.bridgeState,
          formationDuration: GAME_CONFIG.environment.bridge.formationDuration,
          thickness: GAME_CONFIG.environment.bridge.thickness,
        });
        this.audioManager?.play("bridgeFormation");
      }
      if (!objective.bridge) {
        continue;
      }
      objective.bridge.update(deltaTime, {
        validated: objective.bridgeState.valid,
        safe,
      });
      if (objective.bridge.isComplete) {
        this.completedBridgeObjectives.add(objective.id);
      }
    }
    this.bridge = this.objectives[0].bridge;
    this.bridgeState = this.objectives[0].bridgeState;
  }

  get exitUnlocked() {
    return this.objectives.every(({ id }) =>
      this.completedBridgeObjectives.has(id),
    );
  }

  resetAdditionalSystems() {
    for (const objective of this.objectives) {
      if (objective.hypsometer !== this.hypsometer) {
        objective.hypsometer.reset();
      }
      objective.bridge = null;
      objective.bridgeState = this.validateObjective(objective);
    }
    this.bridge = null;
    this.bridgeState = this.objectives[0].bridgeState;
  }

  getHudSnapshot() {
    const snapshot = super.getHudSnapshot();
    const measurementLabel = (objective) => {
      const result = objective.hypsometer.getSuccessfulMeasurement(
        objective.hypsometer.sourceId,
        objective.hypsometer.targetId,
      );
      return result ? formatMeters(result.differenceMeters) : "NOT MEASURED";
    };
    const bridgeLabel = (objective) =>
      objective.bridge
        ? `${objective.label} ${objective.bridge.state.toUpperCase()} / ${Math.floor(objective.bridge.progress * 100)}%`
        : `${objective.label} NOT FORMED`;
    const objectives = this.objectives;
    const activeObjective = objectives.find(
      ({ id }) => !this.completedBridgeObjectives.has(id),
    ) ?? objectives.at(-1);
    const displayedObjectives = objectives.length > 2
      ? [activeObjective]
      : objectives;

    let objectiveText;
    if (this.exitUnlocked) {
      objectiveText = "Cross the completed route and reach the unlocked exit.";
    } else {
      const next = activeObjective;
      const measurement = next.hypsometer.getSuccessfulMeasurement(
        next.hypsometer.sourceId,
        next.hypsometer.targetId,
      );
      if (!measurement) {
        objectiveText =
          this.torqueHazard.state !== "SAFE" ||
          !this.torqueHazard.canStartMeasurement(next.hypsometer.scanDuration)
            ? `Wait for a safe window, then measure ${next.label.toLowerCase()}.`
            : `Measure ${next.label.toLowerCase()} with M, then build its bridge.`;
      } else if (next.bridge?.state === "forming") {
        objectiveText = `Wait for the ${next.label.toLowerCase()} bridge to stabilize.`;
      } else if (next.bridge?.state === "unstable") {
        objectiveText = `Wait for torque recovery; ${next.label.toLowerCase()} will reform.`;
      } else if (next.bridge?.isStable) {
        objectiveText = `Cross the stable ${next.label.toLowerCase()} bridge.`;
      } else {
        objectiveText = `Snap ${next.label.toLowerCase()}'s opposite-polarity blocks to its terminals.`;
      }
    }

    return {
      ...snapshot,
      level: this.levelName,
      targetElevation: displayedObjectives.map(({ hypsometer }) => {
        const target = hypsometer.elevations.get(hypsometer.targetId);
        return `${target.label} / ${formatMeters(
          hypsometer.calculateElevation(hypsometer.targetId),
        )}`;
      }).join(" · "),
      measuredDifference: displayedObjectives
        .map((objective) => `${objective.label}: ${measurementLabel(objective)}`)
        .join(" · "),
      measurementProgress: displayedObjectives
        .map(({ hypsometer }) =>
          `${hypsometer.status} ${Math.floor(hypsometer.progress * 100)}%`,
        )
        .join(" · "),
      bridgeStability: displayedObjectives.map(bridgeLabel).join(" · "),
      completedObjectives: `${this.completedBridgeObjectives.size} / ${this.objectives.length} BRIDGES`,
      objective: objectiveText,
      instructions: "A/D MOVE · SPACE JUMP · E DRIVE · SHIFT+E REVERSE · F COIL · M SCAN · R RESTART · DRAG BLOCKS",
    };
  }

  renderLevelActors(draw) {
    this.flywheel.render(draw);
    this.torqueHazard.render(draw);
    this.coil.render(draw);
    for (const objective of this.objectives) {
      objective.hypsometer.render(draw);
      objective.bridge?.render(draw);
    }
    this.player.render(draw);

    for (const objective of this.objectives) {
      const [source, target] = objective.connections;
      for (const [index, point] of [source, target].entries()) {
        const sourceTerminal = index === 0;
        const color = sourceTerminal ? palette.electricBlue : palette.energyOrange;
        draw.circle(point.x, point.y, 10, {
          fill: palette.deepCharcoal,
          stroke: color,
          lineWidth: 3,
        });
        draw.line(point.x - 15, point.y, point.x + 15, point.y, {
          color: palette.steelLight,
          lineWidth: 2,
        });
        draw.text(`${objective.label} / ${sourceTerminal ? "SOURCE" : "TARGET"}`, point.x, point.y + 21, {
          color,
          font: "7px monospace",
          align: "center",
        });
      }
      for (const block of objective.blocks) {
        block.render(draw);
      }
    }

    this.renderExit(draw);
    if (this.flywheel.canPlayerInteract(this.player)) {
      draw.text("E / DRIVE    R / REVERSE", this.flywheel.x, this.flywheel.y - 54, {
        color: "#d3ff45",
        font: "9px monospace",
        align: "center",
      });
    }
    if (this.coil.canPlayerInteract(this.player)) {
      draw.text("F / COIL", this.coil.x, this.coil.y - 48, {
        color: palette.electricBlue,
        font: "9px monospace",
        align: "center",
      });
    }
    draw.text("M / MEASURE NEXT UNFINISHED TARGET", 640, 296, {
      color: palette.electricBlue,
      font: "9px monospace",
      align: "center",
    });
    for (const [index, objective] of this.objectives.entries()) {
      const [source, target] = objective.connections;
      const status = objective.bridgeState.reason === "measurement-required"
        ? "MEASUREMENT REQUIRED"
        : objective.bridgeState.reason === "same-polarity"
          ? "OPPOSITE POLARITY REQUIRED"
          : objective.bridgeState.valid
            ? "VALIDATED"
            : "SNAP MATCHED BLOCKS";
      const centerX = (source.x + target.x) / 2;
      const statusY = Math.min(source.y, target.y) - 25;
      draw.text(`${objective.label}: ${objective.bridge?.state.toUpperCase() ?? status}`, centerX, statusY, {
        color: objective.bridge?.isStable ? palette.electricBlue : palette.energyOrange,
        font: "8px monospace",
        align: "center",
      });
    }
  }
}
