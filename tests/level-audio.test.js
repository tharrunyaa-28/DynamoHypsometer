import assert from "node:assert/strict";
import test from "node:test";
import { IndustrialTurbinePitState } from "../src/levels/industrial-turbine-pit.js";

function createLevel() {
  const keys = new Set();
  const pointerPresses = [];
  const cues = [];
  const chargingChanges = [];
  const textElement = () => ({ textContent: "" });
  const level = new IndustrialTurbinePitState({
    titleScreen: { hidden: false },
    levelScreen: { hidden: true, focus() {} },
    backButton: { addEventListener() {}, removeEventListener() {} },
    onReturnToTitle() {},
    inputManager: {
      isPressed: (code) => keys.has(code),
      consumePointerPress: () => pointerPresses.shift() ?? null,
      getMousePosition: () => null,
      isPointerDown: () => false,
      consumePointerRelease: () => null,
    },
    audioManager: {
      play: (cue) => cues.push(cue),
      setCharging: (charging) => chargingChanges.push(charging),
      updateMovement() {},
      resetMovement() {},
    },
    gameplayHud: { update() {}, hide() {} },
    levelIndex: textElement(),
    levelHeading: textElement(),
    environmentSubtitle: textElement(),
    environmentWarning: textElement(),
    environmentNote: textElement(),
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
  });
  return { level, keys, pointerPresses, cues, chargingChanges };
}

test("Level gameplay emits one-shot sounds for interactions and changing machine states", () => {
  const { level, keys, pointerPresses, cues, chargingChanges } = createLevel();
  level.player.x = level.flywheel.x - level.player.width / 2;
  level.player.y = level.flywheel.y - level.player.height / 2;
  keys.add("KeyE");
  level.update(0.016);
  assert.ok(cues.includes("flywheelActivation"));

  keys.clear();
  pointerPresses.push({ x: 230, y: 500 });
  level.update(0.016);
  assert.ok(cues.includes("blockSelection"));

  keys.add("KeyM");
  level.coil.energy = level.coil.maximumEnergy;
  level.update(0.016);
  assert.ok(cues.includes("measurement"));

  keys.clear();
  level.coil.active = true;
  level.flywheel.active = true;
  level.flywheel.angularVelocity = level.flywheel.maximumAngularVelocity;
  level.update(0.1);
  assert.deepEqual(chargingChanges, [true]);

  level.torqueHazard.update(level.torqueHazard.safeDuration);
  level.update(0.016);
  assert.ok(cues.includes("torqueWarning"));
});
