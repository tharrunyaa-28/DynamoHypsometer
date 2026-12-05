export class InputManager {
  constructor(target = window) {
    this.target = target;
    this.pressedKeys = new Set();
    this.disposed = false;
    this.onKeyDown = (event) => {
      if (typeof event.code === "string") {
        this.pressedKeys.add(event.code);
      }
    };
    this.onKeyUp = (event) => {
      if (typeof event.code === "string") {
        this.pressedKeys.delete(event.code);
      }
    };
    this.onBlur = () => this.pressedKeys.clear();

    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
  }

  isPressed(code) {
    return this.pressedKeys.has(code);
  }

  dispose() {
    if (this.disposed) {
      return;
    }

    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target.removeEventListener("keyup", this.onKeyUp);
    this.target.removeEventListener("blur", this.onBlur);
    this.pressedKeys.clear();
    this.disposed = true;
  }
}
