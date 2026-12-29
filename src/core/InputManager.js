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
      this.jumpQueued = false;
      this.polaritySwitchQueued = false;

      // Active 2D steering drag on canvas (smooth touch/pointer navigation)
      this.dragActive = false;
      this.dragPointerId = null;
      this.dragOriginX = 0;
      this.dragOriginY = 0;
      this.dragSteerX = 0;
      this.dragSteerY = 0;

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
        if (code === "KeyV") {
          this.bus.emit("input:tubeActivate");
        }
        if (code === "KeyX") {
          this.polaritySwitchQueued = true;
        }
        if (code === "Space") {
          this.jumpQueued = true;
        }
        if (code === "KeyR" || code === "KeyQ") {
          this.bus.emit("input:flywheelToggle");
        }
        if (code === "KeyT") {
          this.bus.emit("input:flywheelReverse");
        }
        if (code === "KeyC") {
          this.bus.emit("input:coilFlipAll");
        }
        if (code === "Digit1" || code === "Digit2" || code === "Digit3" || code === "Digit4") {
          this.bus.emit("input:coilToggle", Number(code.slice(5)));
        }
        if (code === "KeyB") {
          this.bus.emit("input:blockCycle");
        }
        if (code === "KeyJ") this.bus.emit("input:blockNudge", { dx: -1, dy: 0 });
        if (code === "KeyL") this.bus.emit("input:blockNudge", { dx: 1, dy: 0 });
        if (code === "KeyI") this.bus.emit("input:blockNudge", { dx: 0, dy: -1 });
        if (code === "KeyK") this.bus.emit("input:blockNudge", { dx: 0, dy: 1 });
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
      this.dragOriginY = e.clientY;
      this.dragSteerX = 0;
      this.dragSteerY = 0;
    }

    _handlePointerMove(e) {
      if (!this.dragActive || e.pointerId !== this.dragPointerId) return;
      const dx = e.clientX - this.dragOriginX;
      const dy = e.clientY - this.dragOriginY;
      this.dragSteerX = Math.max(-1, Math.min(1, dx / 72));
      this.dragSteerY = Math.max(-1, Math.min(1, dy / 72));
    }

    _handlePointerUp(e) {
      if (e.pointerId === this.dragPointerId) {
        this.dragActive = false;
        this.dragPointerId = null;
        this.dragSteerX = 0;
        this.dragSteerY = 0;
      }
    }

    cancelPointerSteering() {
      this.dragActive = false;
      this.dragPointerId = null;
      this.dragSteerX = 0;
      this.dragSteerY = 0;
    }

    setTouchControl(name, active) {
      if (name === "tube") {
        if (active) this.bus.emit("input:tubeActivate");
        return;
      }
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
     * Sample current frame's 4-directional movement and action state.
     * Diagonal input is normalized so movement speed stays consistent.
     * @returns {{ steer: number, moveY: number, burner: boolean, pulse: boolean }}
     */
    sample() {
      let steer = 0;
      let moveY = 0;

      if (this.keys.has("ArrowLeft") || this.keys.has("KeyA") || this.touch.left) {
        steer -= 1;
      }
      if (this.keys.has("ArrowRight") || this.keys.has("KeyD") || this.touch.right) {
        steer += 1;
      }
      if (this.keys.has("ArrowUp") || this.keys.has("KeyW") || this.touch.burner) {
        moveY -= 1;
      }
      if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) {
        moveY += 1;
      }

      if (steer === 0 && moveY === 0 && this.dragActive) {
        if (Math.abs(this.dragSteerX) > 0.08) steer = this.dragSteerX;
        if (Math.abs(this.dragSteerY) > 0.08) moveY = this.dragSteerY;
      }

      // Normalize diagonal movement vector so diagonal speed matches cardinal speed
      const mag = Math.hypot(steer, moveY);
      if (mag > 1) {
        steer /= mag;
        moveY /= mag;
      }

      const burner =
        this.keys.has("Space") ||
        this.keys.has("ArrowUp") ||
        this.keys.has("KeyW") ||
        this.touch.burner ||
        moveY < -0.25;

      const pulse = this.pulseQueued || this.touch.pulseQueued;
      const jump = this.jumpQueued;
      const polaritySwitch = this.polaritySwitchQueued;
      this.pulseQueued = false;
      this.touch.pulseQueued = false;
      this.jumpQueued = false;
      this.polaritySwitchQueued = false;

      return { steer, moveY, burner, pulse, jump, polaritySwitch };
    }

    reset() {
      this.keys.clear();
      this.touch.left = false;
      this.touch.right = false;
      this.touch.burner = false;
      this.touch.pulseQueued = false;
      this.pulseQueued = false;
      this.jumpQueued = false;
      this.polaritySwitchQueued = false;
      this.dragActive = false;
      this.dragPointerId = null;
      this.dragSteerX = 0;
      this.dragSteerY = 0;
    }
  }

  NS.InputManager = InputManager;
})(window);
