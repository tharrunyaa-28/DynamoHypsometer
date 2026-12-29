/**
 * @fileoverview Unified input controller supporting keyboard, touch buttons,
 * and optional pointer steering on the canvas.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class InputManager {
    constructor(canvas, bus) {
      this.canvas = canvas;
      this.bus = bus;

      this.keys = new Set();
      this.touch = {
        left: false,
        right: false,
        burner: false,
        pulseQueued: false
      };
      this.pulseQueued = false;

      // Active horizontal steering drag on canvas (optional smooth touch steer)
      this.dragActive = false;
      this.dragPointerId = null;
      this.dragOriginX = 0;
      this.dragSteer = 0;

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onBlur = this.reset.bind(this);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);

      this._bind();
    }

    _bind() {
      global.addEventListener("keydown", this._onKeyDown, { passive: false });
      global.addEventListener("keyup", this._onKeyUp);
      global.addEventListener("blur", this._onBlur);

      if (this.canvas) {
        this.canvas.addEventListener("pointerdown", this._onPointerDown);
        global.addEventListener("pointermove", this._onPointerMove);
        global.addEventListener("pointerup", this._onPointerUp);
        global.addEventListener("pointercancel", this._onPointerUp);
      }
    }

    destroy() {
      global.removeEventListener("keydown", this._onKeyDown);
      global.removeEventListener("keyup", this._onKeyUp);
      global.removeEventListener("blur", this._onBlur);
      if (this.canvas) {
        this.canvas.removeEventListener("pointerdown", this._onPointerDown);
        global.removeEventListener("pointermove", this._onPointerMove);
        global.removeEventListener("pointerup", this._onPointerUp);
        global.removeEventListener("pointercancel", this._onPointerUp);
      }
    }

    _handleKeyDown(e) {
      const code = e.code;
      if (
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "Space"
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        if (code === "KeyE" || code === "ShiftLeft" || code === "ShiftRight" || code === "KeyF") {
          this.pulseQueued = true;
        }
        if (code === "KeyP" || code === "Escape") {
          this.bus.emit("input:pauseToggle");
        }
        if (code === "KeyM") {
          this.bus.emit("input:muteToggle");
        }
        if (code === "Enter") {
          this.bus.emit("input:confirm");
        }
      }

      this.keys.add(code);
    }

    _handleKeyUp(e) {
      this.keys.delete(e.code);
    }

    _handlePointerDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      this.bus.emit("input:gesture");
      this.dragActive = true;
      this.dragPointerId = e.pointerId;
      this.dragOriginX = e.clientX;
      this.dragSteer = 0;
    }

    _handlePointerMove(e) {
      if (!this.dragActive || e.pointerId !== this.dragPointerId) return;
      const dx = e.clientX - this.dragOriginX;
      this.dragSteer = Math.max(-1, Math.min(1, dx / 72));
    }

    _handlePointerUp(e) {
      if (e.pointerId === this.dragPointerId) {
        this.dragActive = false;
        this.dragPointerId = null;
        this.dragSteer = 0;
      }
    }

    setTouchControl(name, active) {
      if (name === "pulse") {
        if (active) {
          this.touch.pulseQueued = true;
          this.bus.emit("input:gesture");
        }
        return;
      }
      if (name in this.touch) {
        this.touch[name] = Boolean(active);
        if (active) this.bus.emit("input:gesture");
      }
    }

    /**
     * Sample current frame's movement and action state.
     * @returns {{ steer: number, burner: boolean, pulse: boolean }}
     */
    sample() {
      let steer = 0;
      if (this.keys.has("ArrowLeft") || this.keys.has("KeyA") || this.touch.left) {
        steer -= 1;
      }
      if (this.keys.has("ArrowRight") || this.keys.has("KeyD") || this.touch.right) {
        steer += 1;
      }
      if (steer === 0 && this.dragActive && Math.abs(this.dragSteer) > 0.08) {
        steer = this.dragSteer;
      }

      const burner =
        this.keys.has("Space") ||
        this.keys.has("ArrowUp") ||
        this.keys.has("KeyW") ||
        this.touch.burner;

      const pulse = this.pulseQueued || this.touch.pulseQueued;
      this.pulseQueued = false;
      this.touch.pulseQueued = false;

      return { steer, burner, pulse };
    }

    reset() {
      this.keys.clear();
      this.touch.left = false;
      this.touch.right = false;
      this.touch.burner = false;
      this.touch.pulseQueued = false;
      this.pulseQueued = false;
      this.dragActive = false;
      this.dragPointerId = null;
      this.dragSteer = 0;
    }
  }

  NS.InputManager = InputManager;
})(window);
