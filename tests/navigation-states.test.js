import assert from "node:assert/strict";
import test from "node:test";
import { LevelSelectState } from "../src/ui/level-select-state.js";
import {
  GameOverState,
  LevelCompleteState,
  PausedState,
} from "../src/ui/navigation-states.js";

function createElement() {
  const listeners = new Map();
  const attributes = new Map();
  return {
    hidden: false,
    disabled: false,
    open: false,
    textContent: "",
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    removeEventListener(type, listener) {
      if (listeners.get(type) === listener) {
        listeners.delete(type);
      }
    },
    setAttribute(name, value) {
      attributes.set(name, value);
    },
    getAttribute(name) {
      return attributes.get(name) ?? null;
    },
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
    dispatch(type, event) {
      listeners.get(type)?.(event);
    },
    focus() {
      this.focused = true;
    },
    click() {
      if (!this.disabled) {
        listeners.get("click")?.();
      }
    },
  };
}

test("PausedState blocks the underlying gameplay controls until resumed", () => {
  const screen = createElement();
  const resumeButton = createElement();
  const restartButton = createElement();
  const menuButton = createElement();
  const levelScreen = { inert: false };
  const calls = [];
  const state = new PausedState({
    screen,
    resumeButton,
    restartButton,
    menuButton,
    playingState: {
      levelScreen,
      resume: () => calls.push("resume"),
      restartFromPause() {},
      discardCurrentLevel() {},
    },
    audioManager: {
      pauseGameplay() {},
      resumeGameplay() {},
    },
    onMainMenu() {},
  });

  state.enter();
  assert.equal(levelScreen.inert, true);
  assert.equal(resumeButton.focused, true);
  resumeButton.click();
  assert.deepEqual(calls, ["resume"]);
  state.exit();
  assert.equal(levelScreen.inert, false);
  assert.equal(screen.hidden, true);
});

test("LevelSelectState reports progression and blocks locked levels", () => {
  const controls = {
    screen: createElement(),
    titleScreen: createElement(),
    levelScreen: createElement(),
    backButton: createElement(),
    guidedStartButton: createElement(),
    turbinePitButton: createElement(),
    dualTargetButton: createElement(),
    guidedStatus: createElement(),
    dualTargetStatus: createElement(),
  };
  const progress = {
    completed: false,
    isCompleted(level) {
      return level === "guided-starter" && this.completed;
    },
    isUnlocked(level) {
      return level !== "dual-target" || this.completed;
    },
  };
  const selectedLevels = [];
  const state = new LevelSelectState({
    ...controls,
    progressStore: progress,
    onSelectLevel: (levelName) => selectedLevels.push(levelName),
  });

  state.enter();
  assert.equal(controls.dualTargetButton.disabled, true);
  controls.dualTargetButton.click();
  assert.deepEqual(selectedLevels, []);

  progress.completed = true;
  state.updateProgressLabels();
  assert.equal(controls.dualTargetButton.disabled, false);
  assert.equal(controls.guidedStatus.textContent, "COMPLETE");
  assert.equal(controls.dualTargetStatus.textContent, "UNLOCKED");
  controls.dualTargetButton.click();
  assert.deepEqual(selectedLevels, ["dual-target"]);
  state.exit();
});

test("LevelCompleteState presents objectives and routes to the unlocked next level", () => {
  const dialog = createElement();
  const restartButton = createElement();
  const nextLevelButton = createElement();
  const mainMenuButton = createElement();
  const objectiveSummary = createElement();
  const starts = [];
  const levels = new Map([
    ["guided-starter", { getHudSnapshot: () => ({ completedObjectives: "9 / 9 REQUIRED" }) }],
    ["dual-target", { getHudSnapshot: () => ({ completedObjectives: "2 / 2 BRIDGES" }) }],
  ]);
  const state = new LevelCompleteState({
    dialog,
    restartButton,
    nextLevelButton,
    mainMenuButton,
    objectiveSummary,
    progressStore: { isUnlocked: (level) => level === "dual-target" },
    playingState: {
      levelStates: levels,
      startLevel: (level) => starts.push(level),
    },
    titleScreen: createElement(),
    levelScreen: createElement(),
    levelSelectScreen: createElement(),
    pauseScreen: createElement(),
    gameplayHud: { hide() {} },
    onMainMenu() {},
  });

  state.setCompletedLevel("guided-starter");
  state.enter();
  assert.equal(dialog.open, true);
  assert.equal(objectiveSummary.textContent, "9 / 9 REQUIRED");
  assert.equal(nextLevelButton.hidden, false);
  let cancelPrevented = false;
  dialog.dispatch("cancel", {
    preventDefault() {
      cancelPrevented = true;
    },
  });
  assert.equal(cancelPrevented, true);
  assert.equal(dialog.open, true);
  nextLevelButton.click();
  assert.deepEqual(starts, ["dual-target"]);

  state.exit();
  assert.equal(dialog.open, false);
});

test("GameOverState retries its selected level without relying on an automatic trigger", () => {
  const dialog = createElement();
  const retryButton = createElement();
  const mainMenuButton = createElement();
  const retries = [];
  const state = new GameOverState({
    dialog,
    retryButton,
    mainMenuButton,
    playingState: {
      levelStates: new Map([["guided-starter", {}]]),
      startLevel: (level) => retries.push(level),
    },
    titleScreen: createElement(),
    levelScreen: createElement(),
    levelSelectScreen: createElement(),
    pauseScreen: createElement(),
    gameplayHud: { hide() {} },
    onMainMenu() {},
  });

  assert.throws(() => state.enter(), /retry level/);
  state.setRetryTarget("guided-starter");
  state.enter();
  retryButton.click();
  assert.deepEqual(retries, ["guided-starter"]);
  assert.equal(dialog.open, true);
  state.exit();
  assert.equal(dialog.open, false);
});
