/**
 * @fileoverview The player's brass-and-copper Dynamo Hypsometer survey gondola.
 * Renders animated boiling water level, spinning dynamo flywheel, swaying balloon
 * envelope, burner flame, side propellers, and radial pulse feedback.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class PlayerRig {
    constructor() {
      this.reset();
    }

    reset() {
      const cfg = NS.Config;
      this.x = cfg.WORLD_WIDTH * 0.5;
      this.y = cfg.WORLD_HEIGHT * cfg.PLAYER_START_Y_RATIO;
      this.vx = 0;
      this.vy = 0;
      this.tilt = 0;
      this.scaleX = 1;
      this.scaleY = 1;
      this.radius = cfg.PLAYER_RADIUS;
      this.movementState = "idle";
      this.grounded = false;
      this.onPlatform = null;

      this.hull = cfg.MAX_HULL;
      this.invulnTimer = 0;

      // Thermodynamics & Dynamo state
      this.tempC = 82.0;
      this.dynamoCharge = 0.0; // 0..1
      this.pulseCooldown = 0;
      this.pulseFlash = 0;
      this.overheatTimer = 0;
      this.burnerActive = false;
      this.inSweetSpot = false;
      this.overheating = false;

      // Visual animation accumulators
      this.bobPhase = 0;
      this.wheelAngle = 0;
      this.propAngle = 0;
      this.flameFlicker = 0;
      this.boilPhase = 0;
      this.steamGlow = 0;
    }

    update(dt, input, windForce, altitudeM, isTitle) {
      const cfg = NS.Config;
      this.bobPhase += dt * 2.2;
      this.flameFlicker += dt * 28;
      this.boilPhase += dt * (4 + (this.inSweetSpot ? 12 : 4));
      this.propAngle += dt * (10 + (this.burnerActive ? 14 : 0));

      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
      if (this.pulseFlash > 0) this.pulseFlash = Math.max(0, this.pulseFlash - dt * 2.8);

      if (isTitle) {
        this.x = cfg.WORLD_WIDTH * 0.5 + Math.sin(this.bobPhase * 0.55) * 42;
        this.y = cfg.WORLD_HEIGHT * 0.69 + Math.sin(this.bobPhase * 1.1) * 10;
        this.tilt = Math.cos(this.bobPhase * 0.55) * 0.08;
        this.wheelAngle += dt * 2.6;
        this.burnerActive = Math.sin(this.bobPhase * 0.9) > 0.15;
        return;
      }

      // Horizontal physics with turbine crosswind drift
      const accelX = input.steer * cfg.PLAYER_ACCEL_X + windForce;
      this.vx += accelX * dt;
      this.vx *= Math.exp(-cfg.PLAYER_DRAG_X * dt);
      this.vx = Math.max(-cfg.PLAYER_MAX_SPEED_X, Math.min(cfg.PLAYER_MAX_SPEED_X, this.vx));
      this.x += this.vx * dt;

      // Vertical physics with controlled thrust and gravity.
      const moveY = input.moveY || 0;
      const thrust = moveY * cfg.PLAYER_ACCEL_Y;
      if (input.jump && this.grounded) {
        this.vy = cfg.JUMP_VELOCITY;
        this.grounded = false;
        this.onPlatform = null;
      }
      this.vy += (thrust + cfg.GRAVITY) * dt;
      this.vy *= Math.exp(-cfg.PLAYER_DRAG_Y * dt);
      this.vy = Math.max(-cfg.PLAYER_MAX_SPEED_Y, Math.min(cfg.PLAYER_MAX_SPEED_Y, this.vy));
      this.y += this.vy * dt;

      // 4-sided shaft boundary restrictions (keeping full envelope inside view)
      const minX = cfg.PLAY_MARGIN_X + 36;
      const maxX = cfg.WORLD_WIDTH - cfg.PLAY_MARGIN_X - 36;
      if (this.x < minX) {
        this.x = minX;
        this.vx = Math.max(0, -this.vx * 0.32);
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = Math.min(0, -this.vx * 0.32);
      }

      const minY = cfg.PLAY_MIN_Y;
      const maxY = cfg.PLAY_MAX_Y;
      if (this.y < minY) {
        this.y = minY;
        this.vy = Math.max(0, -this.vy * 0.25);
      } else if (this.y > maxY) {
        this.y = maxY;
        this.vy = Math.min(0, -this.vy * 0.25);
      }

      // Smooth bank angle matching horizontal velocity
      const targetTilt = (this.vx / cfg.PLAYER_MAX_SPEED_X) * 0.24;
      this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);

      // Subtle squash/stretch animation driven by vertical thrust
      const targetScaleY = moveY < -0.2 ? 1.06 : moveY > 0.2 ? 0.94 : 1.0;
      const targetScaleX = moveY < -0.2 ? 0.96 : moveY > 0.2 ? 1.04 : 1.0;
      this.scaleX += (targetScaleX - this.scaleX) * Math.min(1, dt * 9);
      this.scaleY += (targetScaleY - this.scaleY) * Math.min(1, dt * 9);

      // Boiler thermodynamics (descending slightly cools faster for comfort)
      this.burnerActive = input.burner;
      const band = NS.HypsometerModel.sweetSpotBand(altitudeM);

      if (this.burnerActive) {
        this.tempC += cfg.BURNER_HEAT_RATE * dt;
      } else {
        const chillBonus = Math.min(2.0, altitudeM / 4200) + (moveY > 0.2 ? 1.8 : 0);
        this.tempC -= (cfg.PASSIVE_COOL_RATE + chillBonus) * dt;
      }
      this.tempC = Math.max(cfg.MIN_TEMP_C, Math.min(cfg.MAX_TEMP_C, this.tempC));

      this.inSweetSpot = this.tempC >= band.lowC && this.tempC <= band.highC;
      this.overheating = this.tempC >= band.criticalC;
      this.steamGlow += ((this.inSweetSpot ? 1 : 0) - this.steamGlow) * Math.min(1, dt * 8);

      // Track discrete movement state for animation clarity
      if (this.pulseFlash > 0.25) {
        this.movementState = "venting";
      } else if (this.invulnTimer > cfg.INVULN_DURATION - 0.35) {
        this.movementState = "hurt";
      } else if (this.burnerActive && moveY < -0.2) {
        this.movementState = "boosting";
      } else if (moveY < -0.2) {
        this.movementState = "climbing";
      } else if (moveY > 0.2) {
        this.movementState = "descending";
      } else if (Math.abs(this.vx) > 36) {
        this.movementState = this.vx < 0 ? "moving_left" : "moving_right";
      } else {
        this.movementState = "idle";
      }

      // Dynamo flywheel spins faster with charge
      this.dynamoCharge = Math.max(0, this.dynamoCharge - cfg.DYNAMO_DECAY_RATE * dt);
      const wheelSpeed = 2.0 + this.dynamoCharge * 18.0 + (this.inSweetSpot ? 3.5 : 0);
      this.wheelAngle += wheelSpeed * dt;

      // Subtle hover bob when nearly stationary
      if (Math.abs(moveY) < 0.05 && Math.abs(this.vy) < 40) {
        this.y += Math.sin(this.bobPhase * 1.4) * 6 * dt;
      }
    }

    /**
     * Trigger the steam-vent dynamo pulse.
     * @param {number} altitudeM
     * @returns {{ fired: boolean, sweetSpot: boolean, bonusCharge: number }}
     */
    triggerPulse(altitudeM) {
      if (this.pulseCooldown > 0) {
        return { fired: false, sweetSpot: false, bonusCharge: 0 };
      }
      const cfg = NS.Config;
      const band = NS.HypsometerModel.sweetSpotBand(altitudeM);
      const sweet = this.tempC >= band.lowC && this.tempC <= band.highC;

      this.pulseCooldown = cfg.PULSE_COOLDOWN;
      this.pulseFlash = 1.0;
      this.tempC = Math.max(cfg.MIN_TEMP_C + 2, this.tempC - cfg.VENT_TEMP_DROP);
      this.overheatTimer = 0;

      const bonusCharge = sweet ? 0.42 : 0.1;
      this.dynamoCharge = Math.min(1, this.dynamoCharge + bonusCharge);
      return { fired: true, sweetSpot: sweet, bonusCharge };
    }

    render(ctx, timeSec) {
      const blink = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.tilt);
      ctx.scale(this.scaleX, this.scaleY);
      if (blink) ctx.globalAlpha = 0.48;

      // Aura glow when boiling in the sweet spot!
      if (this.steamGlow > 0.05 || this.dynamoCharge > 0.65) {
        const intensity = Math.max(this.steamGlow * 0.55, (this.dynamoCharge - 0.5) * 0.9);
        const grad = ctx.createRadialGradient(0, -10, 12, 0, -10, 74);
        grad.addColorStop(0, `rgba(94, 234, 212, ${0.42 * intensity})`);
        grad.addColorStop(0.55, `rgba(56, 189, 248, ${0.18 * intensity})`);
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, -10, 74, 0, Math.PI * 2);
        ctx.fill();
      }

      // Overheat warning crimson halo
      if (this.overheating) {
        const pulse = 0.4 + 0.4 * Math.sin(timeSec * 22);
        const warnGrad = ctx.createRadialGradient(0, 6, 8, 0, 6, 62);
        warnGrad.addColorStop(0, `rgba(248, 113, 113, ${pulse})`);
        warnGrad.addColorStop(1, "rgba(248, 113, 113, 0)");
        ctx.fillStyle = warnGrad;
        ctx.beginPath();
        ctx.arc(0, 6, 62, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rigging cables connecting balloon envelope to gondola
      ctx.strokeStyle = "#d9b46c";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-22, -32);
      ctx.lineTo(-14, -8);
      ctx.moveTo(22, -32);
      ctx.lineTo(14, -8);
      ctx.moveTo(-10, -28);
      ctx.lineTo(-7, -8);
      ctx.moveTo(10, -28);
      ctx.lineTo(7, -8);
      ctx.stroke();

      // Burner flame between envelope and boiler
      if (this.burnerActive) {
        const fH = 22 + Math.sin(this.flameFlicker) * 5;
        const flameGrad = ctx.createLinearGradient(0, -12, 0, -14 - fH);
        flameGrad.addColorStop(0, "rgba(255, 248, 196, 0.96)");
        flameGrad.addColorStop(0.5, "rgba(251, 146, 60, 0.92)");
        flameGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(-9, -12);
        ctx.quadraticCurveTo(0, -14 - fH, 9, -12);
        ctx.closePath();
        ctx.fill();
      }

      // --- Balloon Envelope (Brass & Terracotta Striped) ---
      ctx.save();
      ctx.translate(0, -64);
      const envGrad = ctx.createRadialGradient(-12, -16, 6, 0, 0, 44);
      envGrad.addColorStop(0, "#ffe4a8");
      envGrad.addColorStop(0.45, "#d86b3a");
      envGrad.addColorStop(1, "#7c2c1b");
      ctx.fillStyle = envGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 33, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vertical cream/brass gores
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 33, 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = "rgba(254, 243, 199, 0.72)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(124, 62, 18, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23, 34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Equatorial brass band
      ctx.fillStyle = "#c98b2c";
      ctx.fillRect(-38, 1, 76, 6);
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(-38, 1.5, 76, 1.6);
      ctx.restore();

      // Envelope rim & skirt
      ctx.strokeStyle = "#f4cf7a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 33, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#9c671d";
      ctx.fillRect(-13, 30, 26, 7);
      ctx.fillStyle = "#f6d57a";
      ctx.fillRect(-15, 35, 30, 3);
      ctx.restore();

      // --- Side Stabilizer Propellers ---
      this._renderPropeller(ctx, -31, 6, -1);
      this._renderPropeller(ctx, 31, 6, 1);

      // --- Gondola Hull / Brass Boiler Chassis ---
      const hullGrad = ctx.createLinearGradient(-24, -8, 24, 26);
      hullGrad.addColorStop(0, "#f5d07a");
      hullGrad.addColorStop(0.5, "#b97a22");
      hullGrad.addColorStop(1, "#6b4310");
      ctx.fillStyle = hullGrad;
      this._roundRect(ctx, -24, -6, 48, 30, 10);
      ctx.fill();
      ctx.strokeStyle = "#fef0b8";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glass Sight-Tube showing live bubbling water!
      ctx.save();
      this._roundRect(ctx, -9, -1, 18, 20, 6);
      ctx.fillStyle = "#0b1a29";
      ctx.fill();
      ctx.clip();

      const tempNorm = NS.HypsometerModel.normalizeTemp(this.tempC);
      const waterColor = this.overheating
        ? "#ef4444"
        : this.inSweetSpot
        ? "#5eead4"
        : "#38bdf8";
      const waterTop = 17 - tempNorm * 14;
      ctx.fillStyle = waterColor;
      ctx.fillRect(-10, waterTop, 20, 22);

      // Bubbles rising inside the glass boiler window
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      for (let i = 0; i < 4; i++) {
        const bx = -5 + ((i * 4.3 + Math.sin(this.boilPhase + i) * 1.4) % 11);
        const by = 18 - ((this.boilPhase * 2.2 + i * 5.1) % 16);
        if (by >= waterTop) {
          ctx.beginPath();
          ctx.arc(bx, by, this.inSweetSpot ? 1.8 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Specular gleam on sight-tube
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, 2);
      ctx.lineTo(-5, 16);
      ctx.stroke();

      // --- Spinning Copper Dynamo Flywheel (right flank) ---
      ctx.save();
      ctx.translate(18, 9);
      ctx.rotate(this.wheelAngle);
      ctx.fillStyle = "#3f270a";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.dynamoCharge > 0.5 ? "#7dd3fc" : "#f7d47c";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      // Spokes
      ctx.strokeStyle = "#d99a36";
      ctx.lineWidth = 1.8;
      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * 8, -Math.sin(a) * 8);
        ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff1c2";
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rivets & copper exhaust pipe (left flank)
      ctx.fillStyle = "#4d310d";
      ctx.fillRect(-20, -14, 6, 12);
      ctx.fillStyle = "#f9dc8b";
      ctx.fillRect(-22, -16, 10, 3);

      // Under-hull brass keel / burner exhaust
      ctx.fillStyle = "#5c390c";
      ctx.beginPath();
      ctx.moveTo(-14, 24);
      ctx.lineTo(14, 24);
      ctx.lineTo(8, 30);
      ctx.lineTo(-8, 30);
      ctx.closePath();
      ctx.fill();

      // Flash ring on pulse release
      if (this.pulseFlash > 0.02) {
        ctx.strokeStyle = `rgba(94, 234, 212, ${this.pulseFlash * 0.9})`;
        ctx.lineWidth = 4 * this.pulseFlash;
        ctx.beginPath();
        ctx.arc(0, 4, 28 + (1 - this.pulseFlash) * 32, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    _renderPropeller(ctx, x, y, dir) {
      ctx.save();
      ctx.translate(x, y);
      // Strut
      ctx.strokeStyle = "#b87e28";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-dir * 10, 0);
      ctx.stroke();
      // Spinning blade ellipse
      const bladeH = 11 * Math.abs(Math.cos(this.propAngle)) + 2;
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.ellipse(dir * 2, 0, 2.5, bladeH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  NS.PlayerRig = PlayerRig;
})(window);
