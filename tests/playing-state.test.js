import assert from "node:assert/strict";
import test from "node:test";
import { PlayingState } from "../src/core/playing-state.js";
import { StateManager } from "../src/core/state-manager.js";

test("PlayingState pauses updates without exiting the level and resumes its state", () => {
  const stateManager = new StateManager();
  let updates = 0;
  let entries = 0;
  let exits = 0;
  let restarts = 0;
  const level = {
    enter() {
      entries += 1;
    },
    update() {
      updates += 1;
    },
    render() {},
    exit() {
      exits += 1;
    },
    restartLevel() {
      restarts += 1;
    },
  };
  const inputManager = { clears: 0, clear() { this.clears += 1; } };
  const levelScreen = {
    hidden: true,
    focus() {
      this.focused = true;
    },
  };
  const playingState = new PlayingState({
    stateManager,
    levelStates: new Map([["guided-starter", level]]),
    inputManager,
    titleScreen: { hidden: false },
    levelScreen,
    onLevelComplete() {},
  });
  stateManager.register("PLAYING", playingState);
  stateManager.register("PAUSED", {});

  playingState.startLevel("guided-starter");
  stateManager.update(0.1, 0.1);
  assert.equal(updates, 1);
  playingState.pause();
  stateManager.update(0.1, 0.2);
  assert.equal(updates, 1);
  assert.equal(exits, 0);

  playingState.resume();
  stateManager.update(0.1, 0.3);
  assert.equal(updates, 2);
  assert.equal(entries, 1);
  assert.equal(exits, 0);
  assert.equal(levelScreen.focused, true);

  playingState.pause();
  playingState.restartFromPause();
  assert.equal(restarts, 1);
  assert.equal(entries, 1);
  assert.equal(stateManager.currentName, "PLAYING");
  assert.ok(inputManager.clears >= 3);
});
