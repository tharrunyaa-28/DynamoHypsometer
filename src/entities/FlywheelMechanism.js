/**
 * @fileoverview Interactive Main Dynamo Flywheel Mechanism.
 * Features realistic angular inertia, counter-rotating pinion gear, reciprocating
 * piston linkage, copper commutator sparks, and clear visual feedback for start,
 * stop, coast, and direction-reversal states.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class FlywheelMechanism {
    constructor() {
      const cfg = NS.Config;
      this.x = cfg.WORLD_WIDTH * 0.5;
      this.y = cfg.WORLD_HEIGHT * 0.44;
      this.radius = 86;
      this.reset();
    }

    reset() {
      this.angle = 0;
      this.angularVel = 0;      // rad/s
      this.targetDir = 1;       // 1 = CW, -1 = CCW
      this.engaged = false;
      this.maxAngularVel = 6.4; // ~61 scaled RPM (visually crisp & readable)
      this.accel = 4.6;         // rad/s^2
      this.friction = 1.9;      // coasting deceleration rad/s^2

      this.state = "STOPPED";
      this.prevState = "STOPPED";
      this.feedbackTimer = 0;
      this.feedbackText = "";
      this.feedbackColor = "#94a3b8";
      this.ringPulse = 0;
      this.sparkPhase = 0;
      this.backspinTimer = 0;
      this.backspinStrength = 0;
    }

    /**
     * Toggle flywheel power on/off.
     * @returns {string} Status announcement text
     */
    toggle() {
      this.engaged = !this.engaged;
      if (this.engaged) {
        this._emitFeedback(
          this.targetDir > 0 ? "FLYWHEEL STARTED · CW" : "FLYWHEEL STARTED · CCW",
          "#2dd4bf"
        );
      } else {
        this._emitFeedback("FLYWHEEL STOPPING", "#fb923c");
      }
      return this.feedbackText;
    }

    /**
     * Reverse the flywheel's target rotation direction (CW <-> CCW).
     * Automatically engages if currently stopped so the player sees immediate feedback.
     * @returns {string} Status announcement text
     */
    reverse() {
      this.targetDir *= -1;
      if (!this.engaged) {
        this.engaged = true;
      }
      this._emitFeedback(
        this.targetDir > 0 ? "REVERSED · CLOCKWISE" : "REVERSED · COUNTER-CW",
        "#38bdf8"
      );
      return this.feedbackText;
    }

    /**
     * Apply a burst of rotational energy (e.g., from a sweet-spot steam pulse).
     */
    boost(amount) {
      if (!this.engaged) {
        this.engaged = true;
      }

      this.angularVel += this.targetDir * (amount || 2.8);
      const maxBoost = this.maxAngularVel * 1.45;
      this.angularVel = Math.max(-maxBoost, Math.min(maxBoost, this.angularVel));
      this._emitFeedback("TURBINE BOOST!", "#fde047");
    }

    applyBackspin(strength, duration) {
      this.backspinStrength = strength;
      this.backspinTimer = duration;
      this.angularVel = -Math.abs(strength) * this.targetDir;
      this._emitFeedback("BACKSPIN SPIKE · COUNTER TORQUE", "#fb7185");
    }

    /**
     * Hit-test a point in logical world coordinates against the flywheel body.
     */
    containsPoint(wx, wy) {
      return Math.hypot(wx - this.x, wy - this.y) <= this.radius + 14;
    }

    getRpm() {
      // Display a satisfying industrial RPM readout proportional to angular velocity
      return Math.round(Math.abs(this.angularVel) * 32);
    }

    _emitFeedback(text, color) {
      this.feedbackText = text;
      this.feedbackColor = color;
      this.feedbackTimer = 1.65;
      this.ringPulse = 1.0;
    }

    update(dt) {
      this.sparkPhase += dt * 18;
      if (this.feedbackTimer > 0) this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.ringPulse > 0) this.ringPulse = Math.max(0, this.ringPulse - dt * 2.2);
      if (this.backspinTimer > 0) {
        this.backspinTimer = Math.max(0, this.backspinTimer - dt);
        this.angularVel -= this.targetDir * this.backspinStrength * dt * 0.45;
        if (this.backspinTimer === 0) this.backspinStrength = 0;
      }

      // Realistic angular acceleration with inertia & bearing friction
      if (this.engaged) {
        const target = this.targetDir * this.maxAngularVel;
        const diff = target - this.angularVel;
        const step = Math.sign(diff) * this.accel * dt;
        if (Math.abs(step) >= Math.abs(diff)) {
          this.angularVel = target;
        } else {
          this.angularVel += step;
        }
      } else {
        if (Math.abs(this.angularVel) <= this.friction * dt) {
          this.angularVel = 0;
        } else {
          this.angularVel -= Math.sign(this.angularVel) * this.friction * dt;
        }
      }

      this.angle += this.angularVel * dt;

      // Determine discrete mechanical state
      const absV = Math.abs(this.angularVel);
      if (absV < 0.05 && !this.engaged) {
        this.state = "STOPPED";
      } else if (!this.engaged) {
        this.state = "COASTING";
      } else if (Math.sign(this.angularVel) !== this.targetDir && absV > 0.25) {
        this.state = "REVERSING";
      } else if (absV < this.maxAngularVel * 0.88) {
        this.state = "SPINNING UP";
      } else {
        this.state = this.targetDir > 0 ? "RUNNING CW" : "RUNNING CCW";
      }

      // Announce natural full stop when coasting finishes
      if (this.prevState === "COASTING" && this.state === "STOPPED") {
        this._emitFeedback("FLYWHEEL STOPPED", "#fb7185");
      }
      this.prevState = this.state;
    }

    render(ctx, timeSec) {
      const r = this.radius;
      const absV = Math.abs(this.angularVel);
      const speedNorm = Math.min(1, absV / this.maxAngularVel);
      const dir = this.angularVel >= 0 ? 1 : -1;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Engagement shockwave ring
      if (this.ringPulse > 0.02) {
        ctx.strokeStyle = this.feedbackColor;
        ctx.globalAlpha = this.ringPulse * 0.75;
        ctx.lineWidth = 4 * this.ringPulse;
        ctx.beginPath();
        ctx.arc(0, 0, r + 8 + (1 - this.ringPulse) * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Subtle translucent back shadow so flywheel sits crisply inside shaft
      const backGlow = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.4);
      const glowColor =
        this.state === "STOPPED"
          ? "rgba(15, 23, 42, 0.28)"
          : this.state === "COASTING"
          ? `rgba(251, 146, 60, ${0.22 + speedNorm * 0.14})`
          : this.targetDir > 0
          ? `rgba(45, 212, 191, ${0.18 + speedNorm * 0.24})`
          : `rgba(56, 189, 248, ${0.18 + speedNorm * 0.24})`;
      backGlow.addColorStop(0, glowColor);
      backGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = backGlow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // --- Secondary counter-rotating pinion gear (top-right) ---
      this._renderPinionGear(ctx, r + 24, -44, 30, -this.angle * 2.5);

      // --- Reciprocating brass piston linkage (bottom-left) ---
      this._renderPistonLinkage(ctx, r);

      // --- Steel mounting pedestal & status ring behind main flywheel ---
      ctx.fillStyle = "rgba(12, 24, 38, 0.76)";
      ctx.strokeStyle =
        this.state === "STOPPED"
          ? "rgba(148, 163, 184, 0.45)"
          : this.state === "COASTING"
          ? "rgba(251, 146, 60, 0.72)"
          : "rgba(45, 212, 191, 0.8)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // --- Rotating Main Flywheel Assembly ---
      ctx.save();
      ctx.rotate(this.angle);

      // Heavy cast-iron outer rim
      const rimGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.55, 0, 0, r);
      rimGrad.addColorStop(0, "#334d66");
      rimGrad.addColorStop(0.65, "#4c6b87");
      rimGrad.addColorStop(0.88, "#1e3042");
      rimGrad.addColorStop(1, "#0f1c29");
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
      ctx.stroke();

      // Machined brass outer trim rings
      ctx.strokeStyle = "#f5b024";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(253, 230, 138, 0.65)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r - 17, 0, Math.PI * 2);
      ctx.stroke();

      // 6 sculpted industrial spokes
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = "#2d455e";
        ctx.strokeStyle = "#8ab0cf";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(16, -6);
        ctx.lineTo(r - 16, -4);
        ctx.lineTo(r - 16, 4);
        ctx.lineTo(16, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rim counterweight bolt on each spoke
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(r - 9, 0, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Copper dynamo winding ring around hub
      ctx.strokeStyle = "#c97a26";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();

      // Directional marker notch on rim so rotation is unmistakably clear
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.arc(r - 9, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Center brass hub cap
      const hubGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 19);
      hubGrad.addColorStop(0, "#fef08a");
      hubGrad.addColorStop(0.55, "#c98b2c");
      hubGrad.addColorStop(1, "#6b4310");
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff3c4";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();

      // Electric commutator sparks at high RPM
      if (speedNorm > 0.55) {
        const sparkAlpha = 0.5 + 0.5 * Math.sin(this.sparkPhase);
        ctx.strokeStyle = `rgba(103, 232, 249, ${sparkAlpha * speedNorm})`;
        ctx.lineWidth = 2;
        for (let s = 0; s < 3; s++) {
          const sa = timeSec * 7 * dir + s * 2.1;
          const sx = Math.cos(sa) * 26;
          const sy = Math.sin(sa) * 26;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(sa + 0.4) * 10, sy + Math.sin(sa + 0.4) * 10);
          ctx.stroke();
        }
      }

      // Live directional arc arrow indicator outside rim
      if (absV > 0.15) {
        ctx.strokeStyle = this.targetDir > 0 ? "#2dd4bf" : "#38bdf8";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        const startA = -Math.PI * 0.72;
        const endA = -Math.PI * 0.28;
        ctx.beginPath();
        ctx.arc(0, 0, r + 17, startA, endA);
        ctx.stroke();
      }

      // Base control badge with live RPM & state lamp
      ctx.fillStyle = "rgba(9, 20, 32, 0.88)";
      ctx.strokeStyle = "rgba(249, 219, 136, 0.58)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-72, r + 16, 144, 28, 14);
      ctx.fill();
      ctx.stroke();

      const lampColor =
        this.state === "STOPPED"
          ? "#64748b"
          : this.state === "COASTING"
          ? "#fb923c"
          : this.targetDir > 0
          ? "#2dd4bf"
          : "#38bdf8";
      ctx.fillStyle = lampColor;
      ctx.beginPath();
      ctx.arc(-55, r + 30, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f0f9ff";
      ctx.font = "700 10.5px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const dirGlyph = absV < 0.05 ? "■" : this.angularVel >= 0 ? "↻" : "↺";
      ctx.fillText(`${dirGlyph} ${this.getRpm()} RPM · ${this.state}`, 6, r + 30);

      // Subtle interactive hint tag when stopped
      if (this.state === "STOPPED" && this.feedbackTimer <= 0) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
        ctx.font = "600 9.5px system-ui, sans-serif";
        ctx.fillText("CLICK / R: START  ·  T: REVERSE", 0, -r - 20);
      }

      // Crisp transient state-change banner
      if (this.feedbackTimer > 0) {
        const a = Math.min(1, this.feedbackTimer / 0.35);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = "800 13px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(8, 16, 26, 0.9)";
        ctx.strokeText(this.feedbackText, 0, -r - 24);
        ctx.fillStyle = this.feedbackColor;
        ctx.fillText(this.feedbackText, 0, -r - 24);
        ctx.restore();
      }

      ctx.restore();
    }

    _renderPinionGear(ctx, px, py, radius, angle) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      const teeth = 8;
      ctx.fillStyle = "#3b5670";
      ctx.strokeStyle = "#f5b024";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const rad = i % 2 === 0 ? radius : radius * 0.76;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#122436";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _renderPistonLinkage(ctx, r) {
      const crankR = r * 0.56;
      const cx = Math.cos(this.angle) * crankR;
      const cy = Math.sin(this.angle) * crankR;
      const anchorX = -r - 48;
      const anchorY = cy * 0.35;

      ctx.save();
      // Connecting rod
      ctx.strokeStyle = "#d99a36";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Cylinder sleeve
      ctx.fillStyle = "#1c2e40";
      ctx.strokeStyle = "#6c8ea8";
      ctx.lineWidth = 2;
      ctx.fillRect(anchorX - 24, anchorY - 11, 28, 22);
      ctx.strokeRect(anchorX - 24, anchorY - 11, 28, 22);
      ctx.restore();
    }
  }

  NS.FlywheelMechanism = FlywheelMechanism;
})(window);
