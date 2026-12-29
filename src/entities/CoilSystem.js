/**
 * @fileoverview Interactive copper-wound Coil Assemblies connected to the
 * Main Flywheel Mechanism via animated bus conduits.
 * Supports activation, polarity switching (+ Positive / - Negative),
 * cross-shaft resonance arcs, and direct gameplay integration (dynamo charge,
 * score bonus, flywheel synergy).
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class CoilSystem {
    constructor(flywheel) {
      this.flywheel = flywheel;
      this.coils = [];
      this.reset();
    }

    reset() {
      const cfg = NS.Config;
      const leftX = cfg.PLAY_MARGIN_X + 38;
      const rightX = cfg.WORLD_WIDTH - cfg.PLAY_MARGIN_X - 38;
      const topY = 250;
      const botY = 610;

      // 4 symmetrically mounted industrial stator coil assemblies
      this.coils = [
        { id: 1, key: "1", x: leftX, y: topY, active: true, polarity: 1, energy: 0, feedback: "", feedbackColor: "#fde047", feedbackTimer: 0 },
        { id: 2, key: "2", x: rightX, y: topY, active: true, polarity: -1, energy: 0, feedback: "", feedbackColor: "#38bdf8", feedbackTimer: 0 },
        { id: 3, key: "3", x: leftX, y: botY, active: false, polarity: -1, energy: 0, feedback: "", feedbackColor: "#38bdf8", feedbackTimer: 0 },
        { id: 4, key: "4", x: rightX, y: botY, active: false, polarity: 1, energy: 0, feedback: "", feedbackColor: "#fde047", feedbackTimer: 0 }
      ];

      this.resonance = false;
      this.surgeTimer = 0;
      this.arcPhase = 0;
      this.totalPower = 0; // 0..1 normalized combined output
    }

    /**
     * Toggle a coil active/inactive by 1-based id.
     */
    toggleCoil(id) {
      const c = this.coils.find((item) => item.id === id);
      if (!c) return null;
      c.active = !c.active;
      if (c.active) {
        c.feedback = c.polarity > 0 ? `COIL ${c.id} ON (+)` : `COIL ${c.id} ON (−)`;
        c.feedbackColor = c.polarity > 0 ? "#fde047" : "#38bdf8";
      } else {
        c.feedback = `COIL ${c.id} OFF`;
        c.feedbackColor = "#94a3b8";
      }
      c.feedbackTimer = 1.4;
      return c;
    }

    /**
     * Flip polarity (+ <-> -) on a specific coil.
     */
    flipCoilPolarity(id) {
      const c = this.coils.find((item) => item.id === id);
      if (!c) return null;
      c.polarity *= -1;
      if (!c.active) c.active = true;
      c.feedback = c.polarity > 0 ? "POLARITY (+)" : "POLARITY (−)";
      c.feedbackColor = c.polarity > 0 ? "#fde047" : "#38bdf8";
      c.feedbackTimer = 1.45;
      return c;
    }

    /**
     * Flip polarity on all active coils simultaneously (C key).
     */
    flipAllActive() {
      let flipped = 0;
      for (const c of this.coils) {
        if (!c.active) continue;
        c.polarity *= -1;
        c.feedback = c.polarity > 0 ? "FLIP (+)" : "FLIP (−)";
        c.feedbackColor = c.polarity > 0 ? "#fde047" : "#38bdf8";
        c.feedbackTimer = 1.25;
        flipped++;
      }
      if (flipped === 0) {
        // Activate first pair with opposite polarity if all were off
        this.toggleCoil(1);
        this.toggleCoil(2);
      }
    }

    /**
     * Trigger a brief glowing conduit surge (called on sweet-spot steam pulse).
     */
    triggerSurge() {
      this.surgeTimer = 0.85;
    }

    /**
     * Hit-test a world-space point against any coil housing.
     * @returns {object|null} The hit coil, or null
     */
    hitTest(wx, wy) {
      for (const c of this.coils) {
        if (Math.hypot(wx - c.x, wy - c.y) <= 30) {
          return c;
        }
      }
      return null;
    }

    /**
     * Update coil energy based on flywheel rotation speed & check resonance pairs.
     */
    update(dt) {
      this.arcPhase += dt * 16;
      if (this.surgeTimer > 0) this.surgeTimer = Math.max(0, this.surgeTimer - dt);

      const fwFactor = Math.min(
        1,
        Math.abs(this.flywheel.angularVel) / Math.max(0.1, this.flywheel.maxAngularVel)
      );

      let activeSum = 0;
      for (const c of this.coils) {
        if (c.feedbackTimer > 0) c.feedbackTimer = Math.max(0, c.feedbackTimer - dt);
        const targetEnergy = c.active ? Math.max(0.22, fwFactor) : 0;
        c.energy += (targetEnergy - c.energy) * Math.min(1, dt * 6);
        activeSum += c.energy;
      }

      this.totalPower = Math.min(1, activeSum / 2.8);

      // Resonance triggers when any horizontal pair (1-2 or 3-4) is active with opposite polarity
      const topPair = this.coils[0].active && this.coils[1].active && this.coils[0].polarity !== this.coils[1].polarity;
      const botPair = this.coils[2].active && this.coils[3].active && this.coils[2].polarity !== this.coils[3].polarity;
      this.resonance = (topPair || botPair) && fwFactor > 0.28;
    }

    render(ctx, timeSec) {
      const fx = this.flywheel.x;
      const fy = this.flywheel.y;

      ctx.save();

      // 1. Insulated copper power conduits connecting flywheel -> each coil
      for (const c of this.coils) {
        ctx.save();
        ctx.strokeStyle = "#1a2d40";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(c.x, fy + (c.y - fy) * 0.25);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();

        // Live energized conduit pulse matching polarity
        if (c.energy > 0.05) {
          const isPos = c.polarity > 0;
          const color = isPos
            ? `rgba(253, 224, 71, ${0.42 + c.energy * 0.45})`
            : `rgba(56, 189, 248, ${0.42 + c.energy * 0.45})`;
          ctx.strokeStyle = color;
          ctx.lineWidth = this.surgeTimer > 0 ? 4.5 : 2.8;
          ctx.setLineDash([12, 12]);
          ctx.lineDashOffset = (isPos ? -1 : 1) * timeSec * (70 + c.energy * 110);
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(c.x, fy + (c.y - fy) * 0.25);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // 2. Opposite-polarity cross-shaft resonance arcs
      const pairs = [
        [this.coils[0], this.coils[1]],
        [this.coils[2], this.coils[3]]
      ];
      for (const [a, b] of pairs) {
        if (a.active && b.active && a.polarity !== b.polarity && a.energy > 0.2 && b.energy > 0.2) {
          this._renderResonanceArc(ctx, a, b, timeSec);
        }
      }

      // 3. Render each coil housing, copper windings, polarity badge & feedback
      for (const c of this.coils) {
        this._renderCoil(ctx, c, timeSec);
      }

      ctx.restore();
    }

    _renderResonanceArc(ctx, a, b, timeSec) {
      ctx.save();
      ctx.strokeStyle = "rgba(94, 234, 212, 0.28)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      const segs = 12;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const x = a.x + (b.x - a.x) * t;
        const jitter = i === 0 || i === segs ? 0 : Math.sin(timeSec * 24 + i * 2.3) * 8;
        const y = a.y + jitter;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(224, 252, 255, 0.68)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    _renderCoil(ctx, c, timeSec) {
      const isPos = c.polarity > 0;
      const baseColor = isPos ? "#fbbf24" : "#38bdf8";
      const brightColor = isPos ? "#fef08a" : "#bae6fd";

      ctx.save();
      ctx.translate(c.x, c.y);

      // Field aura ring
      if (c.energy > 0.04) {
        const auraR = 34 + c.energy * 22 + Math.sin(timeSec * 6 + c.id) * 4;
        const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, auraR);
        grad.addColorStop(0, isPos ? `rgba(251, 191, 36, ${0.42 * c.energy})` : `rgba(56, 189, 248, ${0.42 * c.energy})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Steel mounting plate
      ctx.fillStyle = "#102133";
      ctx.strokeStyle = c.active ? baseColor : "#475569";
      ctx.lineWidth = c.active ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.roundRect(-22, -26, 44, 52, 10);
      ctx.fill();
      ctx.stroke();

      // Stacked copper coil windings
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = c.active ? (i % 2 === 0 ? "#d97706" : "#b45309") : "#334155";
        ctx.fillRect(-15, i * 7 - 2.5, 30, 5);
        if (c.active) {
          ctx.fillStyle = "rgba(254, 243, 199, 0.35)";
          ctx.fillRect(-15, i * 7 - 2.5, 30, 1.5);
        }
      }

      // Center polarity badge (+ / -)
      ctx.fillStyle = "#091522";
      ctx.strokeStyle = c.active ? brightColor : "#64748b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.active ? brightColor : "#94a3b8";
      ctx.font = "900 13px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isPos ? "+" : "−", 0, 0.5);

      // Tiny key label below housing
      ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
      ctx.font = "700 8.5px ui-monospace, Consolas, monospace";
      ctx.fillText(`[${c.key}]`, 0, 34);

      // Floating state feedback banner on activation / polarity flip
      if (c.feedbackTimer > 0) {
        const a = Math.min(1, c.feedbackTimer / 0.3);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = "800 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "rgba(8, 16, 26, 0.9)";
        ctx.strokeText(c.feedback, 0, -36);
        ctx.fillStyle = c.feedbackColor;
        ctx.fillText(c.feedback, 0, -36);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  NS.CoilSystem = CoilSystem;
})(window);
