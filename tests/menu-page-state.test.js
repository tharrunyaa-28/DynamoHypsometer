import assert from "node:assert/strict";
import test from "node:test";
import { MenuPageState } from "../src/ui/menu-page-state.js";

function createElement() {
  const listeners = new Map();
  return {
    hidden: true,
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    removeEventListener(type, listener) {
      if (listeners.get(type) === listener) {
        listeners.delete(type);
      }
    },
    focus() {
      this.focused = true;
    },
    click() {
      listeners.get("click")?.();
    },
  };
}

test("MenuPageState hides the menu, focuses back navigation, and returns", () => {
  const screen = createElement();
  const titleScreen = createElement();
  const backButton = createElement();
  let returned = false;
  const state = new MenuPageState({
    screen,
    titleScreen,
    backButton,
    onBack: () => {
      returned = true;
    },
  });

  state.enter();
  assert.equal(screen.hidden, false);
  assert.equal(titleScreen.hidden, true);
  assert.equal(backButton.focused, true);
  backButton.click();
  assert.equal(returned, true);
  state.exit();
  assert.equal(screen.hidden, true);
});
