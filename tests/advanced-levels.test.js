import assert from "node:assert/strict";
import test from "node:test";
import { GAME_CONFIG } from "../src/config.js";
import { DualTargetSplitLaneState } from "../src/levels/dual-target-split-lane.js";
import { ADVANCED_LEVEL_DEFINITIONS } from "../src/levels/advanced-levels.js";

function createTextElement() {
  return { textContent: "" };
}

function createLevelControls() {
  return {
    titleScreen: { hidden: false },
    levelScreen: { hidden: true, focus() {} },
    levelIndex: createTextElement(),
    levelHeading: createTextElement(),
    environmentSubtitle: createTextElement(),
    environmentWarning: createTextElement(),
    environmentNote: createTextElement(),
    backButton: { addEventListener() {}, removeEventListener() {} },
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
      querySelector: () => createTextElement(),
      addEventListener() {},
      removeEventListener() {},
      showModal() {},
      close() {},
    },
    restartButton: { addEventListener() {}, removeEventListener() {}, focus() {} },
    completeTitleButton: { addEventListener() {}, removeEventListener() {} },
  };
}

test("Levels 3-5 have distinct objective counts and progressively tighter hazards", () => {
  assert.deepEqual(
    ADVANCED_LEVEL_DEFINITIONS.map(({ id, layout }) => [
      id,
      layout.bridgeObjectives.length,
    ]),
    [
      ["triple-cascade", 3],
      ["pressure-maze", 4],
      ["core-ascent", 5],
    ],
  );
  assert.ok(
    ADVANCED_LEVEL_DEFINITIONS[0].torqueHazardConfig.interval >
      ADVANCED_LEVEL_DEFINITIONS[1].torqueHazardConfig.interval,
  );
  assert.ok(
    ADVANCED_LEVEL_DEFINITIONS[1].torqueHazardConfig.interval >
      ADVANCED_LEVEL_DEFINITIONS[2].torqueHazardConfig.interval,
  );
});

for (const definition of ADVANCED_LEVEL_DEFINITIONS) {
  test(`${definition.id} measures and forms every independent bridge before exit`, () => {
    const level = new DualTargetSplitLaneState(createLevelControls(), definition);
    let completionCount = 0;
    level.onLevelComplete = () => {
      completionCount += 1;
    };
    level.coil.energy = level.coil.maximumEnergy;

    assert.equal(level.objectives.length, definition.layout.bridgeObjectives.length);
    assert.equal(level.exitUnlocked, false);
    if (level.objectives.length > 2) {
      const hud = level.getHudSnapshot();
      assert.match(hud.targetElevation, /DECK 2/);
      assert.doesNotMatch(hud.targetElevation, /DECK 3/);
      assert.match(hud.bridgeStability, /SPAN A/);
    }

    for (const objective of level.objectives) {
      const [source, target] = objective.connections;
      objective.blocks[0].connectionId = source.id;
      objective.blocks[1].connectionId = target.id;
      assert.equal(objective.blocks[0].compatibleWith(objective.blocks[1]), true);

      const span = Math.abs(target.x - source.x);
      const rise = Math.abs(target.y - source.y);
      assert.ok(span > 0);
      assert.ok(rise / span <= GAME_CONFIG.environment.bridge.maximumSlopeRatio);
      assert.ok(
        Math.abs(
          objective.hypsometer.calculateDifference(
          objective.hypsometer.sourceId,
          objective.hypsometer.targetId,
          ) -
            (source.y - target.y) * objective.hypsometer.metersPerWorldUnit,
        ) < 1e-9,
      );
    }

    for (const objective of level.objectives) {
      if (level.coil.energy < objective.hypsometer.energyCost) {
        level.coil.energy = level.coil.maximumEnergy;
      }
      assert.equal(level.startMeasurement(), true);
      level.updateMeasurementSystems(objective.hypsometer.scanDuration);
      assert.equal(
        objective.hypsometer.hasSuccessfulMeasurement(
          objective.hypsometer.sourceId,
          objective.hypsometer.targetId,
        ),
        true,
      );
      level.updateBridge(GAME_CONFIG.environment.bridge.formationDuration, true);
      assert.equal(objective.bridge.isStable, true);
    }

    assert.equal(level.completedBridgeObjectives.size, level.objectives.length);
    assert.equal(level.exitUnlocked, true);
    level.player.x = level.exitConfig.x;
    level.player.y = level.exitConfig.floorY - level.player.height;
    assert.equal(level.isAtExit(), true);
    level.updateTutorial();
    assert.equal(level.levelComplete, true);
    assert.equal(completionCount, 1);

    level.restartLevel();
    assert.equal(level.exitUnlocked, false);
    assert.equal(level.completedBridgeObjectives.size, 0);
    assert.ok(
      level.objectives.every(
        ({ bridge, hypsometer }) => bridge === null && hypsometer.results.length === 0,
      ),
    );
  });
}

test("ascending spans in Levels 3-5 exceed jump height and require their bridges", () => {
  const maximumJumpHeight =
    GAME_CONFIG.environment.player.jumpVelocity ** 2 /
    (2 * GAME_CONFIG.environment.player.gravity);

  for (const { id, layout } of ADVANCED_LEVEL_DEFINITIONS) {
    const ascendingSpans = layout.bridgeObjectives.filter(
      ({ connections: [source, target] }) => target.y < source.y,
    );
    assert.ok(ascendingSpans.length > 0, `${id} must include an ascending span`);
    assert.ok(
      ascendingSpans.every(
        ({ connections: [source, target] }) =>
          source.y - target.y > maximumJumpHeight,
      ),
      `${id} must not allow jumping past its ascending bridges`,
    );
  }
});
