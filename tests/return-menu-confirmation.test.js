import assert from "node:assert/strict";
import test from "node:test";
import { ReturnMenuConfirmation } from "../src/ui/return-menu-confirmation.js";

function createElement() {
  const listeners = new Map();
  return {
    open: false,
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    removeEventListener(type, listener) {
      if (listeners.get(type) === listener) {
        listeners.delete(type);
      }
    },
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
    focus() {
      this.focused = true;
    },
    click() {
      listeners.get("click")?.();
    },
    dispatch(type, event) {
      listeners.get(type)?.(event);
    },
  };
}

function createConfirmation() {
  const dialog = createElement();
  const confirmButton = createElement();
  const cancelButton = createElement();
  const focusTarget = createElement();
  dialog.ownerDocument = { activeElement: focusTarget };
  return {
    dialog,
    confirmButton,
    cancelButton,
    focusTarget,
    confirmation: new ReturnMenuConfirmation({
      dialog,
      confirmButton,
      cancelButton,
    }),
  };
}

test("ReturnMenuConfirmation cancels without routing and restores focus", () => {
  const { dialog, cancelButton, focusTarget, confirmation } = createConfirmation();
  let confirmed = false;
  let cancelled = false;
  confirmation.request({
    onConfirm: () => {
      confirmed = true;
    },
    onCancel: () => {
      cancelled = true;
    },
  });

  assert.equal(dialog.open, true);
  assert.equal(cancelButton.focused, true);
  cancelButton.click();
  assert.equal(dialog.open, false);
  assert.equal(confirmed, false);
  assert.equal(cancelled, true);
  assert.equal(focusTarget.focused, true);
  confirmation.dispose();
});

test("ReturnMenuConfirmation confirms once and handles Escape cancellation", () => {
  const { dialog, confirmButton, cancelButton, confirmation } = createConfirmation();
  let confirmed = 0;
  confirmation.request({ onConfirm: () => confirmed++ });
  assert.equal(confirmation.request({ onConfirm() {} }), false);
  confirmButton.click();
  confirmButton.click();
  assert.equal(confirmed, 1);
  assert.equal(dialog.open, false);

  confirmation.request({ onConfirm() {} });
  let prevented = false;
  dialog.dispatch("cancel", {
    preventDefault() {
      prevented = true;
    },
  });
  assert.equal(prevented, true);
  assert.equal(dialog.open, false);
  assert.equal(cancelButton.focused, true);
  confirmation.dispose();
});
