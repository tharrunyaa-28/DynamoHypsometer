export class InputManager {
  constructor(target = window, canvas = null, camera = null) {
    this.target = target;
    this.canvas = canvas;
    this.camera = camera;
    this.pressedKeys = new Set();
    this.mousePosition = null;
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
    this.onPointerMove = (event) => {
      if (this.camera) {
        this.mousePosition = this.camera.screenToWorld(event.clientX, event.clientY, this.canvas);
      }
    };
    this.onPointerLeave = () => {
      this.mousePosition = null;
    };

    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
    canvas?.addEventListener("pointermove", this.onPointerMove);
    canvas?.addEventListener("pointerleave", this.onPointerLeave);
  }

  isPressed(code) {
    return this.pressedKeys.has(code);
  }

  getMousePosition() {
    return this.mousePosition ? { ...this.mousePosition } : null;
  }

  dispose() {
    if (this.disposed) {
      return;
    }

    this.target.removeEventListener("keydown", this.onKeyDown);
    this.target.removeEventListener("keyup", this.onKeyUp);
    this.target.removeEventListener("blur", this.onBlur);
    this.canvas?.removeEventListener("pointermove", this.onPointerMove);
    this.canvas?.removeEventListener("pointerleave", this.onPointerLeave);
    this.pressedKeys.clear();
    this.mousePosition = null;
    this.disposed = true;
  }
}
