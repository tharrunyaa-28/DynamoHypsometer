import { GAME_CONFIG } from "../config.js";
import { renderIndustrialTurbinePit } from "../systems/industrial-environment.js";
import { Bridge } from "../entities/bridge.js";
import { Coil } from "../entities/coil.js";
import { Flywheel } from "../entities/flywheel.js";
import { PolarityBlock } from "../entities/polarity-block.js";
import { Player } from "../entities/player.js";
import { validateBridge } from "../systems/bridge-validation.js";
import { Hypsometer } from "../systems/hypsometer.js";
import { TorqueHazard } from "../systems/torque-hazard.js";
import { TURBINE_PIT_LAYOUT } from "./turbine-pit-layout.js";

const { palette } = GAME_CONFIG.environment;

function formatMeters(value) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} m`;
}

export class IndustrialTurbinePitState {
  constructor({
    titleScreen,
    levelScreen,
    backButton,
    onReturnToTitle,
    inputManager,
    gameplayHud,
    hazardConfig = GAME_CONFIG.environment.torqueHazard,
  }) {
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.backButton = backButton;
    this.onReturnToTitle = onReturnToTitle;
    this.inputManager = inputManager;
    this.gameplayHud = gameplayHud;
    this.player = new Player(TURBINE_PIT_LAYOUT.spawn);
    this.flywheel = new Flywheel();
    this.coil = new Coil({ flywheel: this.flywheel });
    this.torqueHazard = new TorqueHazard({
      flywheel: this.flywheel,
      ...hazardConfig,
    });
    this.hypsometer = new Hypsometer({
      coil: this.coil,
      ...TURBINE_PIT_LAYOUT.elevation,
      canMeasure: () =>
        this.torqueHazard.canStartMeasurement(TURBINE_PIT_LAYOUT.elevation.scanDuration),
    });
    this.bridge = null;
    this.completedBridgeObjectives = new Set();
    this.polarityBlocks = [
      new PolarityBlock({
        id: "positive-block",
        polarity: "positive",
        x: 210,
        y: 476,
      }),
      new PolarityBlock({
        id: "negative-block",
        polarity: "negative",
        x: 960,
        y: 476,
      }),
    ];
    this.draggedBlock = null;
    this.blockFeedback = "";
    this.bridgeState = validateBridge(
      this.polarityBlocks,
      this.hypsometer,
      this.bridgeValidationOptions(),
    );
    this.active = false;
    this.interactionWasHeld = false;
    this.reverseWasHeld = false;
    this.coilWasHeld = false;
    this.measureWasHeld = false;
    this.onBack = () => this.onReturnToTitle();
  }

  enter() {
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = false;
    this.player.reset();
    this.flywheel.reset();
    this.torqueHazard.reset();
    this.coil.reset();
    this.hypsometer.reset();
    this.bridge = null;
    this.completedBridgeObjectives.clear();
    this.polarityBlocks.forEach((block) => block.reset());
    this.draggedBlock = null;
    this.blockFeedback = "";
    this.bridgeState = validateBridge(
      this.polarityBlocks,
      this.hypsometer,
      this.bridgeValidationOptions(),
    );
    this.interactionWasHeld = false;
    this.reverseWasHeld = false;
    this.coilWasHeld = false;
    this.measureWasHeld = false;
    this.updateHud();
    if (this.active) {
      return;
    }
    this.backButton.addEventListener("click", this.onBack);
    this.active = true;
  }

  update(deltaTime) {
    this.torqueHazard.update(deltaTime);
    this.player.update(
      deltaTime,
      this.inputManager,
      TURBINE_PIT_LAYOUT.platforms,
      this.bridge?.collisionSurfaces ?? [],
    );
    this.flywheel.update(deltaTime);
    this.coil.update(deltaTime);
    this.torqueHazard.interruptMeasurement(this.hypsometer);
    this.hypsometer.update(deltaTime);

    const interactionHeld = this.inputManager.isPressed("KeyE");
    if (interactionHeld && !this.interactionWasHeld) {
      this.flywheel.interact(this.player);
    }
    this.interactionWasHeld = interactionHeld;

    const reverseHeld = this.inputManager.isPressed("KeyR");
    if (reverseHeld && !this.reverseWasHeld) {
      this.flywheel.reverse(this.player);
    }
    this.reverseWasHeld = reverseHeld;

    const coilHeld = this.inputManager.isPressed("KeyF");
    if (coilHeld && !this.coilWasHeld) {
      this.coil.interact(this.player);
    }
    this.coilWasHeld = coilHeld;

    const measureHeld = this.inputManager.isPressed("KeyM");
    if (measureHeld && !this.measureWasHeld) {
      this.hypsometer.startMeasurement();
    }
    this.measureWasHeld = measureHeld;
    this.updateBlockInteraction();
    this.updateBridge(deltaTime, !this.torqueHazard.isBackspinning);
    this.updateHud();
  }

  updateBridge(deltaTime, safe) {
    this.bridgeState = validateBridge(
      this.polarityBlocks,
      this.hypsometer,
      this.bridgeValidationOptions(),
    );
    if (this.bridgeState.valid && !this.bridge) {
      this.bridge = new Bridge({
        validation: this.bridgeState,
        formationDuration: GAME_CONFIG.environment.bridge.formationDuration,
        thickness: GAME_CONFIG.environment.bridge.thickness,
      });
    }
    if (!this.bridge) {
      return;
    }
    this.bridge.update(deltaTime, { validated: this.bridgeState.valid, safe });
    if (this.bridge.isComplete) {
      this.completedBridgeObjectives.add(this.bridge.id);
    }
  }

  bridgeValidationOptions() {
    const [source, target] = TURBINE_PIT_LAYOUT.bridgeConnections;
    return {
      sourceConnectionId: source.id,
      targetConnectionId: target.id,
      sourceElevationId: source.elevationId,
      targetElevationId: target.elevationId,
      sourceConnection: source,
      targetConnection: target,
      maximumSlopeRatio: GAME_CONFIG.environment.bridge.maximumSlopeRatio,
    };
  }

  getHudSnapshot() {
    const target = this.hypsometer.elevations.get(this.hypsometer.targetId);
    const lastMeasurement = this.hypsometer.results.at(-1);
    const bridgeStatus = this.bridge
      ? `${this.bridge.state.toUpperCase()} / ${Math.floor(this.bridge.progress * 100)}%`
      : "NOT FORMED";
    const torqueStatus =
      this.torqueHazard.state === "SAFE"
        ? `SAFE / ${this.torqueHazard.timeRemaining.toFixed(1)} s`
        : `${this.torqueHazard.state} / ${this.torqueHazard.timeRemaining.toFixed(1)} s`;
    let objective = "Charge the coil and measure both elevations.";
    if (
      this.hypsometer.status === "UNSAFE MACHINE" ||
      (
        this.torqueHazard.enabled &&
        !lastMeasurement &&
        !this.hypsometer.activeMeasurement &&
        this.torqueHazard.state !== "SAFE"
      )
    ) {
      objective = "Wait for a safe torque window before measuring.";
    } else if (this.hypsometer.activeMeasurement) {
      objective = "Hold position while the elevation scan completes.";
    } else if (this.bridge?.state === "forming") {
      objective = "Wait for the bridge formation cycle to complete.";
    } else if (this.bridge?.state === "unstable") {
      objective = "Wait for the machine and bridge to stabilize.";
    } else if (this.bridge?.isStable) {
      objective = "Cross the stable bridge to the upper-east shelf.";
    } else if (lastMeasurement) {
      objective = "Snap opposite-polarity blocks to the marked terminals.";
    }

    return {
      level: "TURBINE PIT",
      playerStatus: `${this.player.state.toUpperCase()} / ${
        this.player.onGround ? "GROUNDED" : "AIRBORNE"
      }`,
      flywheelSpeed: `${Math.round(this.flywheel.revolutionsPerMinute)} RPM / ${
        this.flywheel.torqueBackspin ? "BACKSPIN" : this.flywheel.directionName
      }`,
      coilEnergy: `${Math.floor(this.coil.energy)} / ${this.coil.maximumEnergy} E / ${
        this.coil.charging ? "CHARGING" : "STANDBY"
      }`,
      currentElevation: formatMeters(
        this.hypsometer.calculateElevationAtWorldY(this.player.y + this.player.height),
      ),
      targetElevation: `${target.label} / ${formatMeters(
        this.hypsometer.calculateElevation(this.hypsometer.targetId),
      )}`,
      measuredDifference: lastMeasurement
        ? formatMeters(lastMeasurement.differenceMeters)
        : "NOT MEASURED",
      measurementProgress: `${this.hypsometer.status} / ${Math.floor(
        this.hypsometer.progress * 100,
      )}%`,
      bridgeStability: this.bridge
        ? `${bridgeStatus} / ${this.bridge.span.toFixed(0)} px`
        : "NOT FORMED",
      completedObjectives: `${this.completedBridgeObjectives.size} / 1 BRIDGE`,
      torqueWarning: torqueStatus,
      objective,
      instructions: "A/D MOVE · W/SPACE JUMP · E DRIVE · R REVERSE · F COIL · M SCAN · DRAG BLOCKS",
    };
  }

  updateHud() {
    this.gameplayHud?.update(this.getHudSnapshot());
  }

  updateBlockInteraction() {
    const pressPosition = this.inputManager.consumePointerPress();
    if (pressPosition) {
      const selectedBlock = [...this.polarityBlocks]
        .reverse()
        .find((block) => block.beginDrag(pressPosition));
      if (selectedBlock) {
        this.draggedBlock = selectedBlock;
        this.blockFeedback = "DRAG BLOCK TO A TERMINAL";
      }
    }

    const pointerPosition = this.inputManager.getMousePosition();
    if (this.draggedBlock && this.inputManager.isPointerDown() && pointerPosition) {
      this.draggedBlock.dragTo(pointerPosition);
    }

    const releasePosition = this.inputManager.consumePointerRelease();
    if (this.draggedBlock && releasePosition) {
      this.draggedBlock.dragTo(releasePosition);
      const result = this.draggedBlock.release(
        TURBINE_PIT_LAYOUT.bridgeConnections,
        {
          otherBlocks: this.polarityBlocks.filter((block) => block !== this.draggedBlock),
          platforms: TURBINE_PIT_LAYOUT.platforms,
        },
      );
      this.blockFeedback = result.snapped
        ? `${this.draggedBlock.polarity.toUpperCase()} BLOCK SNAPPED`
        : result.reason === "outside-snap-range"
          ? "BLOCK MUST SNAP TO A TERMINAL"
          : result.reason === "connection-occupied"
            ? "TERMINAL ALREADY OCCUPIED"
            : result.reason === "placement-collision"
              ? "BLOCK PLACEMENT COLLISION"
              : "BLOCK PLACEMENT CANCELLED";
      this.draggedBlock = null;
    } else if (this.draggedBlock && !this.inputManager.isPointerDown()) {
      this.draggedBlock.cancelDrag();
      this.draggedBlock = null;
      this.blockFeedback = "BLOCK PLACEMENT CANCELLED";
    }
  }

  render(renderer) {
    renderIndustrialTurbinePit(renderer, (draw) => {
      this.flywheel.render(draw);
      this.torqueHazard.render(draw);
      this.coil.render(draw);
      this.hypsometer.render(draw);
      this.bridge?.render(draw);
      this.player.render(draw);
      for (const point of TURBINE_PIT_LAYOUT.bridgeConnections) {
        draw.circle(point.x, point.y, 10, {
          fill: palette.deepCharcoal,
          stroke: point.id === "west-terminal" ? palette.electricBlue : palette.energyOrange,
          lineWidth: 3,
        });
        draw.line(point.x - 15, point.y, point.x + 15, point.y, {
          color: palette.steelLight,
          lineWidth: 2,
        });
        draw.text(point.id === "west-terminal" ? "WEST TERMINAL" : "EAST TERMINAL", point.x, point.y + 21, {
          color: palette.steelLight,
          font: "8px monospace",
          align: "center",
        });
      }
      for (const block of this.polarityBlocks) {
        block.render(draw);
      }
      const statusText = this.bridgeState.reason === "measurement-required"
          ? "MEASURE THE ELEVATION DIFFERENCE FIRST"
          : this.bridgeState.reason === "same-polarity"
            ? "INVALID PAIR / OPPOSITE POLARITY REQUIRED"
            : this.bridgeState.reason === "elevation-incompatible" ||
                this.bridgeState.reason === "measurement-mismatch" ||
                this.bridgeState.reason === "slope-too-steep"
              ? "MEASUREMENT DOES NOT MATCH CONNECTION ELEVATIONS"
              : this.blockFeedback || "DRAG POLARITY BLOCKS TO THE TERMINALS";
      if (!this.bridge) {
        draw.text(statusText, 640, 345, {
          color: this.bridgeState.reason === "same-polarity"
            ? palette.warningRed
            : palette.energyOrange,
          font: "9px monospace",
          align: "center",
        });
      }
      if (this.flywheel.canPlayerInteract(this.player)) {
        draw.text("E / DRIVE    R / REVERSE", this.flywheel.x, this.flywheel.y - 54, {
          color: "#d3ff45",
          font: "9px monospace",
          align: "center",
        });
      }
      if (this.coil.canPlayerInteract(this.player)) {
        draw.text("F / COIL", this.coil.x, this.coil.y - 48, {
          color: "#27b9e8",
          font: "9px monospace",
          align: "center",
        });
      }
      draw.text("M / MEASURE", 640, 326, {
        color: "#27b9e8",
        font: "9px monospace",
        align: "center",
      });
    });
  }

  exit() {
    this.levelScreen.hidden = true;
    this.titleScreen.hidden = false;
    this.gameplayHud?.hide();
    if (!this.active) {
      return;
    }
    this.backButton.removeEventListener("click", this.onBack);
    this.active = false;
  }
}
