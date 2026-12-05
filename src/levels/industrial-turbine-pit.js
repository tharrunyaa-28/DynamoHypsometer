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
    audioManager = null,
    gameplayHud,
    levelIndex,
    levelHeading,
    environmentSubtitle,
    environmentWarning,
    environmentNote,
    levelCompleteDialog,
    restartButton,
    completeTitleButton,
    onLevelComplete = null,
    levelName = "TURBINE PIT",
    subtitle = "INITIAL LEVEL ENVIRONMENT",
    warning = "TURBINE LOCKOUT / STANDBY",
    instructions = "A / D MOVE · W / SPACE JUMP · E DRIVE · R REVERSE · F COIL · M SCAN · DRAG BLOCKS · WAIT FOR BRIDGE",
    layout = TURBINE_PIT_LAYOUT,
    spawn = layout.spawn,
    tutorial = null,
    torqueHazardConfig = GAME_CONFIG.environment.torqueHazard,
    flywheelOptions = {},
    coilOptions = {},
    renderEnvironment = renderIndustrialTurbinePit,
    exitEnabled = Boolean(tutorial),
    exitConfig = layout.exit ?? {
      x: 1138,
      y: 456,
      width: 50,
      height: 68,
      floorY: layout.platforms[1].y,
    },
    levelIndexLabel = tutorial
      ? "LEVEL 01 /// GUIDED STARTER"
      : "SECTOR 01 /// HYDRO STATION",
    completionLabel = "SECTOR 01 / OBJECTIVES VERIFIED",
    completionDescription = "The bridge is stable, the route is clear, and the turbine pit is secure.",
  }) {
    this.titleScreen = titleScreen;
    this.levelScreen = levelScreen;
    this.levelIndex = levelIndex;
    this.levelHeading = levelHeading;
    this.environmentSubtitle = environmentSubtitle;
    this.environmentWarning = environmentWarning;
    this.environmentNote = environmentNote;
    this.levelCompleteDialog = levelCompleteDialog;
    this.restartButton = restartButton;
    this.completeTitleButton = completeTitleButton;
    this.onLevelComplete = onLevelComplete;
    this.levelName = levelName;
    this.subtitle = subtitle;
    this.warning = warning;
    this.instructions = instructions;
    this.layout = layout;
    this.tutorial = tutorial;
    this.renderEnvironment = renderEnvironment;
    this.exitEnabled = exitEnabled;
    this.exitConfig = exitConfig;
    this.levelIndexLabel = levelIndexLabel;
    this.completionLabel = completionLabel;
    this.completionDescription = completionDescription;
    this.tutorialStartX = spawn.x;
    this.backButton = backButton;
    this.onReturnToTitle = onReturnToTitle;
    this.inputManager = inputManager;
    this.audioManager = audioManager;
    this.gameplayHud = gameplayHud;
    this.player = new Player(spawn);
    this.flywheel = new Flywheel(flywheelOptions);
    this.coil = new Coil({ flywheel: this.flywheel, ...coilOptions });
    this.torqueHazard = new TorqueHazard({
      flywheel: this.flywheel,
      ...torqueHazardConfig,
    });
    this.hypsometer = new Hypsometer({
      coil: this.coil,
      ...this.layout.elevation,
      canMeasure: () =>
        this.torqueHazard.canStartMeasurement(this.layout.elevation.scanDuration),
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
    this.levelComplete = false;
    this.interactionWasHeld = false;
    this.reverseWasHeld = false;
    this.coilWasHeld = false;
    this.measureWasHeld = false;
    this.coilWasCharging = false;
    this.lastTorqueAudioState = this.torqueHazard.state;
    this.onBack = () => this.onReturnToTitle();
    this.onRestart = () => this.restartLevel();
    this.onCompleteCancel = (event) => event.preventDefault();
    this.onCompleteTitle = () => this.onReturnToTitle();
    this.onGameplaySpace = (event) => {
      const target = event.target;
      const isInteractiveTarget =
        target instanceof Element && target.closest("button, input, select, textarea");
      if (
        ["Space", "ArrowLeft", "ArrowRight", "ArrowUp"].includes(event.code) &&
        !isInteractiveTarget
      ) {
        event.preventDefault();
      }
    };
  }

  enter() {
    this.titleScreen.hidden = true;
    this.levelScreen.hidden = false;
    this.levelIndex.textContent = this.levelIndexLabel;
    this.levelHeading.textContent = this.levelName;
    this.environmentSubtitle.textContent = this.subtitle;
    this.environmentWarning.textContent = this.warning;
    this.environmentNote.textContent = this.instructions;
    const completionLabel = this.levelCompleteDialog.querySelector(".panel-label");
    const completionDescription = this.levelCompleteDialog.querySelector(
      "#level-complete-description",
    );
    if (completionLabel) {
      completionLabel.textContent = this.completionLabel;
    }
    if (completionDescription) {
      completionDescription.textContent = this.completionDescription;
    }
    this.restartLevel();
    if (this.active) {
      return;
    }
    this.backButton.addEventListener("click", this.onBack);
    if (!this.onLevelComplete) {
      this.restartButton.addEventListener("click", this.onRestart);
      this.completeTitleButton.addEventListener("click", this.onCompleteTitle);
      this.levelCompleteDialog.addEventListener("cancel", this.onCompleteCancel);
    }
    window.addEventListener("keydown", this.onGameplaySpace);
    this.active = true;
    this.levelScreen.focus();
  }

  update(deltaTime) {
    if (this.levelComplete) {
      return;
    }

    this.torqueHazard.update(deltaTime);
    if (
      this.lastTorqueAudioState !== "WARNING" &&
      this.torqueHazard.state === "WARNING"
    ) {
      this.audioManager?.play("torqueWarning");
    }
    this.lastTorqueAudioState = this.torqueHazard.state;
    this.player.update(
      deltaTime,
      this.inputManager,
      this.layout.platforms,
      this.getCollisionSurfaces(),
    );
    this.flywheel.update(deltaTime);
    this.coil.update(deltaTime);
    this.updateAudioEffects();
    this.updateMeasurementSystems(deltaTime);
    this.audioManager?.updateMovement(this.player, deltaTime);

    const interactionHeld = this.inputManager.isPressed("KeyE");
    if (interactionHeld && !this.interactionWasHeld) {
      if (this.flywheel.interact(this.player)) {
        this.audioManager?.play("flywheelActivation");
      }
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
      if (this.startMeasurement()) {
        this.audioManager?.play("measurement");
      }
    }
    this.measureWasHeld = measureHeld;
    this.updateBlockInteraction();
    this.updateBridge(deltaTime, !this.torqueHazard.isBackspinning);
    this.updateTutorial();
    this.updateHud();
  }

  getCollisionSurfaces() {
    return this.bridge?.collisionSurfaces ?? [];
  }

  updateMeasurementSystems(deltaTime) {
    this.torqueHazard.interruptMeasurement(this.hypsometer);
    this.hypsometer.update(deltaTime);
  }

  startMeasurement() {
    return this.hypsometer.startMeasurement();
  }

  updateAudioEffects() {
    if (this.coil.charging !== this.coilWasCharging) {
      this.audioManager?.setCharging(this.coil.charging);
      this.coilWasCharging = this.coil.charging;
    }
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
      this.audioManager?.play("bridgeFormation");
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
    const [source, target] = this.layout.bridgeConnections;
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

  updateTutorial() {
    if (this.tutorial && !this.tutorial.isComplete) {
      this.tutorial.update({
        player: this.player,
        flywheel: this.flywheel,
        coil: this.coil,
        hypsometer: this.hypsometer,
        bridge: this.bridge,
        atExit: this.isAtExit(),
        exitUnlocked: this.exitUnlocked,
      });
      if (this.tutorial.isComplete) {
        this.completeLevel();
        return;
      }
    }
    if (this.exitEnabled && this.exitUnlocked && this.isAtExit()) {
      this.completeLevel();
    }
  }

  get exitUnlocked() {
    return Boolean(
      this.tutorial?.currentStep?.id === "reach-exit" &&
        this.completedBridgeObjectives.size === 1,
    );
  }

  isAtExit() {
    const { x, y, width, floorY } = this.exitConfig;
    const playerFeet = this.player.y + this.player.height;
    return (
      this.player.x + this.player.width > x &&
      this.player.x < x + width &&
      Math.abs(playerFeet - floorY) <= 4 &&
      this.player.y + this.player.height >= y
    );
  }

  completeLevel() {
    if (
      !this.exitEnabled ||
      (this.tutorial
        ? !this.tutorial.isComplete
        : !this.exitUnlocked) ||
      this.levelComplete
    ) {
      return;
    }
    this.levelComplete = true;
    this.levelScreen.hidden = true;
    this.gameplayHud.hide();
    if (this.onLevelComplete) {
      this.onLevelComplete(this);
    } else {
      this.levelCompleteDialog.showModal();
      this.restartButton.focus();
    }
  }

  restartLevel() {
    if (this.levelCompleteDialog.open) {
      this.levelCompleteDialog.close();
    }
    this.levelComplete = false;
    this.levelScreen.hidden = false;
    this.player.reset();
    this.flywheel.reset();
    this.torqueHazard.reset();
    this.coil.reset();
    this.audioManager?.setCharging(false);
    this.audioManager?.resetMovement();
    this.coilWasCharging = false;
    this.lastTorqueAudioState = this.torqueHazard.state;
    this.hypsometer.reset();
    this.bridge = null;
    this.completedBridgeObjectives.clear();
    this.polarityBlocks.forEach((block) => block.reset());
    this.draggedBlock = null;
    this.blockFeedback = "";
    this.tutorial?.reset();
    this.resetAdditionalSystems();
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
      this.levelScreen.focus();
    }
  }

  resetAdditionalSystems() {}

  getHudSnapshot() {
    const target = this.hypsometer.elevations.get(this.hypsometer.targetId);
    const lastMeasurement = this.hypsometer.results.at(-1);
    const bridgeStatus = this.bridge
      ? `${this.bridge.state.toUpperCase()} / ${Math.floor(this.bridge.progress * 100)}%`
      : "NOT FORMED";
    const torqueStatus =
      !this.torqueHazard.enabled
        ? "DISABLED / TRAINING"
        : this.torqueHazard.state === "SAFE"
        ? `SAFE / ${this.torqueHazard.timeRemaining.toFixed(1)} s`
        : `${this.torqueHazard.state} / ${this.torqueHazard.timeRemaining.toFixed(1)} s`;
    let objective = this.tutorial?.currentStep?.objective ??
      "Charge the coil and measure both elevations.";
    if (!this.tutorial) {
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
    }

    return {
      level: this.levelName,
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
      completedObjectives: this.tutorial
        ? `${Math.min(this.tutorial.completedCount, this.tutorial.steps.length - 1)} / ${
            this.tutorial.steps.length - 1
          } REQUIRED`
        : `${this.completedBridgeObjectives.size} / 1 BRIDGE`,
      torqueWarning: torqueStatus,
      objective,
      instructions: this.tutorial?.currentStep?.instructions ??
        "A/D MOVE · W/SPACE JUMP · E DRIVE · R REVERSE · F COIL · M SCAN · DRAG BLOCKS",
    };
  }

  updateHud() {
    if (this.levelComplete) {
      this.gameplayHud?.hide();
      return;
    }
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
        this.audioManager?.play("blockSelection");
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
        this.layout.bridgeConnections,
        {
          otherBlocks: this.polarityBlocks.filter((block) => block !== this.draggedBlock),
          platforms: this.layout.platforms,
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
    this.renderEnvironment(renderer, (draw) => this.renderLevelActors(draw));
  }

  renderLevelActors(draw) {
    this.flywheel.render(draw);
    this.torqueHazard.render(draw);
    this.coil.render(draw);
    this.hypsometer.render(draw);
    this.bridge?.render(draw);
    this.player.render(draw);
    for (const point of this.layout.bridgeConnections) {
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
    this.renderExit(draw);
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
  }

  renderExit(draw) {
    if (!this.exitEnabled) {
      return;
    }
    const { x, y, width, height } = this.exitConfig;
    const color = this.exitUnlocked ? palette.electricBlue : palette.warningRed;
    draw.rectangle(x, y, width, height, {
      fill: palette.deepCharcoal,
      stroke: color,
      lineWidth: 3,
    });
    draw.rectangle(x + 8, y + 8, width - 16, height - 8, {
      fill: "#172126",
      stroke: palette.steel,
      lineWidth: 1,
    });
    draw.circle(x + width - 16, y + height / 2, 3, { fill: color });
    draw.text(this.exitUnlocked ? "EXIT / OPEN" : "EXIT / LOCKED", x + width / 2, y - 9, {
      color,
      font: "9px monospace",
      align: "center",
    });
  }

  exit() {
    this.levelScreen.hidden = true;
    this.titleScreen.hidden = false;
    this.gameplayHud?.hide();
    this.audioManager?.setCharging(false);
    this.audioManager?.resetMovement();
    if (this.levelCompleteDialog.open) {
      this.levelCompleteDialog.close();
    }
    if (!this.active) {
      return;
    }
    this.backButton.removeEventListener("click", this.onBack);
    this.restartButton.removeEventListener("click", this.onRestart);
    this.completeTitleButton.removeEventListener("click", this.onCompleteTitle);
    this.levelCompleteDialog.removeEventListener("cancel", this.onCompleteCancel);
    window.removeEventListener("keydown", this.onGameplaySpace);
    this.active = false;
  }
}
