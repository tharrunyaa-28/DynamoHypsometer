export class ReturnMenuConfirmation {
  constructor({ dialog, confirmButton, cancelButton }) {
    this.dialog = dialog;
    this.confirmButton = confirmButton;
    this.cancelButton = cancelButton;
    this.confirmAction = null;
    this.cancelAction = null;
    this.returnFocusTarget = null;
    this.onConfirmClick = () => this.confirm();
    this.onCancelClick = () => this.cancel();
    this.onDialogCancel = (event) => {
      event.preventDefault();
      this.cancel();
    };

    this.confirmButton.addEventListener("click", this.onConfirmClick);
    this.cancelButton.addEventListener("click", this.onCancelClick);
    this.dialog.addEventListener("cancel", this.onDialogCancel);
  }

  get isOpen() {
    return this.dialog.open;
  }

  request({ onConfirm, onCancel, onOpen } = {}) {
    if (typeof onConfirm !== "function") {
      throw new TypeError("A confirmation action is required.");
    }
    if (this.dialog.open) {
      return false;
    }

    this.confirmAction = onConfirm;
    this.cancelAction = onCancel ?? null;
    this.returnFocusTarget =
      this.dialog.ownerDocument?.activeElement ?? null;
    this.dialog.showModal();
    this.cancelButton.focus();
    onOpen?.();
    return true;
  }

  confirm() {
    if (!this.dialog.open) {
      return;
    }
    const action = this.confirmAction;
    this.clearActions();
    this.dialog.close();
    action?.();
  }

  cancel() {
    if (!this.dialog.open) {
      return;
    }
    const action = this.cancelAction;
    const returnFocusTarget = this.returnFocusTarget;
    this.clearActions();
    this.dialog.close();
    action?.();
    returnFocusTarget?.focus();
  }

  clearActions() {
    this.confirmAction = null;
    this.cancelAction = null;
    this.returnFocusTarget = null;
  }

  dispose() {
    this.confirmButton.removeEventListener("click", this.onConfirmClick);
    this.cancelButton.removeEventListener("click", this.onCancelClick);
    this.dialog.removeEventListener("cancel", this.onDialogCancel);
    if (this.dialog.open) {
      this.dialog.close();
    }
    this.clearActions();
  }
}
