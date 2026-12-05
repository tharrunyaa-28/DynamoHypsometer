import assert from "node:assert/strict";
import test from "node:test";
import { TitleScreenState } from "../src/ui/title-screen-state.js";

function createElement() {
  const listeners = new Map();
  const attributes = new Map();
  return {
    hidden: false,
    textContent: "",
    focused: false,
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    removeEventListener(type, listener) {
      if (listeners.get(type) === listener) {
        listeners.delete(type);
      }
    },
    getAttribute(name) {
      return attributes.get(name) ?? null;
    },
    setAttribute(name, value) {
      attributes.set(name, value);
    },
    focus() {
      this.focused = true;
    },
    click() {
      listeners.get("click")?.();
    },
  };
}

function createState(onStart) {
  const controls = Object.fromEntries(
    [
      "startButton",
      "menuActions",
      "instructionsButton",
      "instructionsPanel",
      "screenMessage",
      "titleScreen",
      "levelScreen",
      "levelSelection",
      "guidedStartButton",
      "turbinePitButton",
      "dualTargetButton",
      "levelSelectBackButton",
    ].map((name) => [name, createElement()]),
  );
  return {
    controls,
    state: new TitleScreenState(controls, onStart),
  };
}

test("TitleScreenState provides a keyboard-ready level selector and restores menu focus", () => {
  const selectedLevels = [];
  const { controls, state } = createState((level) => selectedLevels.push(level));

  state.enter();
  controls.startButton.click();
  assert.equal(controls.menuActions.hidden, true);
  assert.equal(controls.levelSelection.hidden, false);
  assert.equal(controls.guidedStartButton.focused, true);

  controls.levelSelectBackButton.click();
  assert.equal(controls.levelSelection.hidden, true);
  assert.equal(controls.menuActions.hidden, false);
  assert.equal(controls.startButton.focused, true);

  controls.startButton.click();
  controls.turbinePitButton.click();
  controls.startButton.click();
  controls.dualTargetButton.click();
  assert.deepEqual(selectedLevels, ["turbine-pit", "dual-target"]);
  state.exit();
  state.enter();
  assert.equal(controls.startButton.focused, true);
  assert.equal(controls.levelSelection.hidden, true);
});
