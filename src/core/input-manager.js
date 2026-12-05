export class InputManager {
  constructor(target = window, canvas = null, camera = null) {
    this.target = target;
    this.canvas = canvas;
    this.camera = camera;
    this.visibilityTarget = target.document ?? null;
    this.pressedKeys = new Set();
    this.keyPresses = new Map();
    this.mousePosition = null;
    this.pointerDown = false;
    this.pointerPressPosition = null;
    this.pointerReleasePosition = null;
    this.disposed = false;
    this.onKeyDown = (event) => {
      if (typeof event.code === "string") {
        if (!this.pressedKeys.has(event.code)) {
          this.keyPresses.set(event.code, {
            shiftKey: event.shiftKey === true,
            altKey: event.altKey === true,
            ctrlKey: event.ctrlKey === true,
            metaKey: event.metaKey === true,
          });
        }
        this.pressedKeys.add(event.code);
      }
    };
    this.onKeyUp = (event) => {
      if (typeof event.code === "string") {
        this.pressedKeys.delete(event.code);
      }
    };
    this.onBlur = () => this.clear();
    this.onVisibilityChange = () => {
      if (this.visibilityTarget?.hidden) {
        this.clear();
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
    this.visibilityTarget?.addEventListener(
      "visibilitychange",
      this.onVisibilityChange,
    );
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

  consumeKeyPress(code) {
    const press = this.keyPresses.get(code) ?? null;
    this.keyPresses.delete(code);
    return press;
  }

  clear() {
    this.pressedKeys.clear();
    this.keyPresses.clear();
    this.pointerDown = false;
    this.pointerPressPosition = null;
    this.pointerReleasePosition = null;
    this.mousePosition = null;
    if (this.canvas?.style) {
      this.canvas.style.cursor = "";
    }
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
    this.visibilityTarget?.removeEventListener(
      "visibilitychange",
      this.onVisibilityChange,
    );
    this.canvas?.removeEventListener("pointermove", this.onPointerMove);
    this.canvas?.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas?.removeEventListener("pointerleave", this.onPointerLeave);
    if (this.canvas) {
      this.target.removeEventListener("pointerup", this.onPointerUp);
      this.target.removeEventListener("pointercancel", this.onPointerUp);
    }
    this.pressedKeys.clear();
    this.keyPresses.clear();
    this.mousePosition = null;
    this.pointerDown = false;
    this.pointerPressPosition = null;
    this.pointerReleasePosition = null;
    if (this.canvas?.style) {
      this.canvas.style.cursor = "";
    }
    this.disposed = true;
  }
}
