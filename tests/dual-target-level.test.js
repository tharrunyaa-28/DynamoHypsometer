import assert from "node:assert/strict";
import test from "node:test";
import { GAME_CONFIG } from "../src/config.js";
import { Bridge } from "../src/entities/bridge.js";
import { Coil } from "../src/entities/coil.js";
import { Flywheel } from "../src/entities/flywheel.js";
import { PolarityBlock } from "../src/entities/polarity-block.js";
import { DualTargetSplitLaneState } from "../src/levels/dual-target-split-lane.js";
import { SPLIT_LANE_LAYOUT } from "../src/levels/split-lane-layout.js";
import { TURBINE_PIT_LAYOUT } from "../src/levels/turbine-pit-layout.js";
import { Hypsometer } from "../src/systems/hypsometer.js";
import { validateBridge } from "../src/systems/bridge-validation.js";

function createObjectiveSystems() {
  const flywheel = new Flywheel();
  const coil = new Coil({ flywheel });
  coil.energy = coil.maximumEnergy;
  const objectives = SPLIT_LANE_LAYOUT.bridgeObjectives.map((objective) => ({
    objective,
    hypsometer: new Hypsometer({ coil, ...objective.elevation }),
    blocks: objective.blocks.map((block) => new PolarityBlock(block)),
  }));
  return { coil, objectives };
}

function validateObjective({ objective, hypsometer, blocks }) {
  const [source, target] = objective.connections;
  return validateBridge(blocks, hypsometer, {
    sourceConnectionId: source.id,
    targetConnectionId: target.id,
    sourceElevationId: source.elevationId,
    targetElevationId: target.elevationId,
    sourceConnection: source,
    targetConnection: target,
    maximumSlopeRatio: GAME_CONFIG.environment.bridge.maximumSlopeRatio,
  });
}

function createLevelControls() {
  const textElement = () => ({ textContent: "" });
  return {
    titleScreen: { hidden: false },
    levelScreen: { hidden: true, focus() {} },
    levelIndex: textElement(),
    levelHeading: textElement(),
    environmentSubtitle: textElement(),
    environmentWarning: textElement(),
    environmentNote: textElement(),
    backButton: { addEventListener() {}, removeEventListener() {} },
    onReturnToTitle() {},
    inputManager: {
      isPressed: () => false,
      consumePointerPress: () => null,
      getMousePosition: () => null,
      isPointerDown: () => false,
      consumePointerRelease: () => null,
    },
    gameplayHud: { update() {}, hide() {} },
    levelCompleteDialog: {
      open: false,
      querySelector: () => textElement(),
      addEventListener() {},
      removeEventListener() {},
      showModal() {},
      close() {},
    },
    restartButton: { addEventListener() {}, removeEventListener() {}, focus() {} },
    completeTitleButton: { addEventListener() {}, removeEventListener() {} },
  };
}

test("split-lane targets have independent elevation results and bridge validation", () => {
  const { coil, objectives } = createObjectiveSystems();
  assert.equal(objectives.length, 2);

  const [first, second] = objectives;
  for (const { objective, blocks } of objectives) {
    blocks[0].connectionId = objective.connections[0].id;
    blocks[1].connectionId = objective.connections[1].id;
  }

  assert.equal(validateObjective(first).reason, "measurement-required");
  assert.equal(validateObjective(second).reason, "measurement-required");
  assert.equal(first.hypsometer.startMeasurement(), true);
  first.hypsometer.update(first.hypsometer.scanDuration);

  assert.equal(first.hypsometer.results[0].differenceMeters, 6);
  assert.equal(second.hypsometer.results.length, 0);
  assert.equal(validateObjective(first).valid, true);
  assert.equal(validateObjective(second).reason, "measurement-required");

  const firstBridge = new Bridge({ validation: validateObjective(first) });
  firstBridge.update(firstBridge.formationDuration);
  const completedObjectives = new Set();
  if (firstBridge.isComplete) {
    completedObjectives.add(first.objective.id);
  }
  assert.deepEqual([...completedObjectives], [first.objective.id]);

  assert.equal(second.hypsometer.startMeasurement(), true);
  second.hypsometer.update(second.hypsometer.scanDuration);
  assert.equal(second.hypsometer.results[0].differenceMeters, 8);
  assert.equal(coil.energy, coil.maximumEnergy - first.objective.elevation.energyCost - second.objective.elevation.energyCost);
  assert.equal(validateObjective(second).valid, true);

  const secondBridge = new Bridge({ validation: validateObjective(second) });
  secondBridge.update(secondBridge.formationDuration);
  if (secondBridge.isComplete) {
    completedObjectives.add(second.objective.id);
  }
  assert.deepEqual(
    [...completedObjectives],
    [first.objective.id, second.objective.id],
  );
});

test("Level 2 keeps its two bridge objectives independent and resets both", () => {
  const controls = createLevelControls();
  const level = new DualTargetSplitLaneState(controls);
  level.coil.energy = level.coil.maximumEnergy;

  assert.equal(level.objectives.length, 2);
  assert.ok(level.torqueHazard.interval < GAME_CONFIG.environment.torqueHazard.interval);
  assert.ok(
    level.objectives.every(
      ({ hypsometer }) =>
        hypsometer.scanDuration < TURBINE_PIT_LAYOUT.elevation.scanDuration,
    ),
  );
  assert.equal(level.startMeasurement(), true);
  level.updateMeasurementSystems(level.objectives[0].hypsometer.scanDuration);
  for (const objective of level.objectives) {
    objective.blocks[0].connectionId = objective.connections[0].id;
    objective.blocks[1].connectionId = objective.connections[1].id;
  }
  level.updateBridge(GAME_CONFIG.environment.bridge.formationDuration, true);

  assert.equal(level.objectives[0].bridge.isStable, true);
  assert.equal(level.objectives[1].bridge, null);
  assert.equal(level.completedBridgeObjectives.size, 1);
  assert.equal(level.exitUnlocked, false);

  assert.equal(level.startMeasurement(), true);
  level.updateMeasurementSystems(level.objectives[1].hypsometer.scanDuration);
  level.updateBridge(GAME_CONFIG.environment.bridge.formationDuration, true);
  assert.equal(level.objectives[1].bridge.isStable, true);
  assert.equal(level.completedBridgeObjectives.size, 2);
  assert.equal(level.exitUnlocked, true);

  controls.inputManager.isPressed = (code) => code === "KeyD";
  for (let step = 0; step < 160 && !level.isAtExit(); step += 1) {
    level.player.update(
      0.05,
      controls.inputManager,
      level.layout.platforms,
      level.getCollisionSurfaces(),
    );
  }
  assert.equal(level.isAtExit(), true);
  level.updateTutorial();
  assert.equal(level.levelComplete, true);

  level.restartLevel();
  assert.equal(level.exitUnlocked, false);
  assert.equal(level.completedBridgeObjectives.size, 0);
  assert.equal(level.objectives[0].hypsometer.results.length, 0);
  assert.equal(level.objectives[1].hypsometer.results.length, 0);
  assert.equal(level.objectives[0].bridge, null);
  assert.equal(level.objectives[1].bridge, null);
});
