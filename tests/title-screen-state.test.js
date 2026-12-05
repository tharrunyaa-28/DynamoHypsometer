import assert from "node:assert/strict";
import test from "node:test";
import { TitleScreenState } from "../src/ui/title-screen-state.js";

function createElement(value = "") {
  const listeners = new Map();
  const attributes = new Map();
  return {
    hidden: false,
    textContent: "",
    value,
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
    input() {
      listeners.get("input")?.();
    },
  };
}

function createState(callbacks = {}) {
  const controls = Object.fromEntries(
    [
      "startButton",
      "levelSelectButton",
      "menuActions",
      "instructionsButton",
      "instructionsPanel",
      "screenMessage",
      "titleScreen",
      "levelScreen",
      "audioSettingsButton",
      "audioSettingsPanel",
      "muteAudioButton",
      "audioVolume",
      "audioVolumeValue",
    ].map((name) => [name, createElement(name === "audioVolume" ? "0.6" : "")]),
  );
  const audioSettings = { muted: false, volume: 0.6 };
  const state = new TitleScreenState(controls, {
    onStartGame: callbacks.onStartGame ?? (() => {}),
    onLevelSelect: callbacks.onLevelSelect ?? (() => {}),
    audioSettings,
    onAudioSettingsChange: callbacks.onAudioSettingsChange ?? (() => {}),
  });
  return { controls, state, audioSettings };
}

test("TitleScreenState starts the guided level and opens Level Select", () => {
  const startedLevels = [];
  let levelSelectOpened = false;
  const { controls, state } = createState({
    onStartGame: (level) => startedLevels.push(level),
    onLevelSelect: () => {
      levelSelectOpened = true;
    },
  });

  state.enter();
  controls.startButton.click();
  assert.deepEqual(startedLevels, ["guided-starter"]);
  assert.equal(state.returnFocusOnEnter, true);

  controls.levelSelectButton.click();
  assert.equal(levelSelectOpened, true);
  state.exit();
  state.enter();
  assert.equal(controls.startButton.focused, true);
});

test("TitleScreenState toggles instructions and audio preferences", () => {
  const { controls, state, audioSettings } = createState();
  state.enter();

  controls.instructionsButton.click();
  assert.equal(controls.instructionsPanel.hidden, false);
  assert.equal(controls.instructionsButton.getAttribute("aria-expanded"), "true");
  controls.instructionsButton.click();
  assert.equal(controls.instructionsPanel.hidden, true);

  controls.audioSettingsButton.click();
  assert.equal(controls.audioSettingsPanel.hidden, false);
  controls.muteAudioButton.click();
  assert.equal(audioSettings.muted, true);
  assert.equal(controls.muteAudioButton.getAttribute("aria-pressed"), "true");
  controls.audioVolume.value = "0.35";
  controls.audioVolume.input();
  assert.equal(audioSettings.volume, 0.35);
  assert.equal(controls.audioVolumeValue.textContent, "35%");

  state.exit();
});
