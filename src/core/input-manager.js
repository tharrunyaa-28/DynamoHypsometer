export class InputManager {
  constructor(target = window, canvas = null, camera = null) {
    this.target = target;
    this.canvas = canvas;
    this.camera = camera;
    this.pressedKeys = new Set();
    this.mousePosition = null;
    this.pointerDown = false;
    this.pointerPressPosition = null;
    this.pointerReleasePosition = null;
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
    this.onBlur = () => {
      this.pressedKeys.clear();
      if (this.pointerDown) {
        this.pointerDown = false;
        this.pointerReleasePosition = this.mousePosition
          ? { ...this.mousePosition }
          : null;
      }
    };
    this.onPointerMove = (event) => {
      this.updatePointerPosition(event);
    };
    this.onPointerDown = (event) => {
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
      this.updatePointerPosition(event);
      this.pointerDown = true;
      this.pointerPressPosition = this.mousePosition
        ? { ...this.mousePosition }
        : null;
    };
    this.onPointerUp = (event) => {
      this.updatePointerPosition(event);
      this.pointerDown = false;
      this.pointerReleasePosition = this.mousePosition
        ? { ...this.mousePosition }
        : null;
    };
    this.onPointerLeave = () => {
      if (!this.pointerDown) {
        this.mousePosition = null;
      }
    };

    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
    canvas?.addEventListener("pointermove", this.onPointerMove);
    canvas?.addEventListener("pointerdown", this.onPointerDown);
    canvas?.addEventListener("pointerleave", this.onPointerLeave);
    if (canvas) {
      target.addEventListener("pointerup", this.onPointerUp);
      target.addEventListener("pointercancel", this.onPointerUp);
    }
  }

  updatePointerPosition(event) {
    if (this.camera) {
      this.mousePosition = this.camera.screenToWorld(
        event.clientX,
        event.clientY,
        this.canvas,
      );
    }
  }

  isPressed(code) {
    return this.pressedKeys.has(code);
  }

  clear() {
    this.pressedKeys.clear();
    this.pointerReleasePosition =
      this.pointerDown && this.mousePosition ? { ...this.mousePosition } : null;
    this.pointerDown = false;
    this.pointerPressPosition = null;
  }

  isPointerDown() {
    return this.pointerDown;
  }

  consumePointerPress() {
    const position = this.pointerPressPosition;
    this.pointerPressPosition = null;
    return position ? { ...position } : null;
  }

  consumePointerRelease() {
    if (!this.pointerReleasePosition) {
      return null;
    }
    const position = this.pointerReleasePosition;
    this.pointerReleasePosition = null;
    return { ...position };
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
    this.canvas?.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas?.removeEventListener("pointerleave", this.onPointerLeave);
    if (this.canvas) {
      this.target.removeEventListener("pointerup", this.onPointerUp);
      this.target.removeEventListener("pointercancel", this.onPointerUp);
    }
    this.pressedKeys.clear();
    this.mousePosition = null;
    this.pointerDown = false;
    this.pointerPressPosition = null;
    this.pointerReleasePosition = null;
    this.disposed = true;
  }
}
