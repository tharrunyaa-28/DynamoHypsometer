/**
 * @fileoverview Pooled particle system for steam jets, sparks, ember trails,
 * shockwave rings, and floating score/status callouts.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class ParticleSystem {
    constructor() {
      this.pool = new NS.ObjectPool(
        () => ({
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 1,
          size: 4,
          sizeEnd: 12,
          color: "#ffffff",
          alpha: 1,
          type: "puff" // puff | spark | ring
        }),
        220
      );
      this.callouts = [];
    }

    clear() {
      this.pool.clear();
      this.callouts.length = 0;
    }

    spawnSteam(x, y, count, vxBase, vyBase, tint) {
      for (let i = 0; i < count; i++) {
        const p = this.pool.acquire();
        p.type = "puff";
        p.x = x + (Math.random() - 0.5) * 16;
        p.y = y + (Math.random() - 0.5) * 10;
        p.vx = (vxBase || 0) + (Math.random() - 0.5) * 65;
        p.vy = (vyBase || 35) + Math.random() * 55;
        p.maxLife = 0.45 + Math.random() * 0.38;
        p.life = p.maxLife;
        p.size = 5 + Math.random() * 6;
        p.sizeEnd = 20 + Math.random() * 14;
        p.color = tint || "rgba(241, 245, 249, 0.85)";
        p.alpha = 0.72;
      }
    }

    spawnSparks(x, y, count, color, speed) {
      const spd = speed || 190;
      for (let i = 0; i < count; i++) {
        const p = this.pool.acquire();
        const a = Math.random() * Math.PI * 2;
        const v = spd * (0.4 + Math.random() * 0.8);
        p.type = "spark";
        p.x = x;
        p.y = y;
        p.vx = Math.cos(a) * v;
        p.vy = Math.sin(a) * v;
        p.maxLife = 0.32 + Math.random() * 0.28;
        p.life = p.maxLife;
        p.size = 2.4 + Math.random() * 2.5;
        p.sizeEnd = 0.5;
        p.color = color || "#fde68a";
        p.alpha = 1;
      }
    }

    spawnRing(x, y, maxRadius, color) {
      const p = this.pool.acquire();
      p.type = "ring";
      p.x = x;
      p.y = y;
      p.vx = 0;
      p.vy = 0;
      p.maxLife = 0.46;
      p.life = p.maxLife;
      p.size = 18;
      p.sizeEnd = maxRadius;
      p.color = color || "#5eead4";
      p.alpha = 0.92;
    }

    spawnCallout(x, y, text, color, scale) {
      this.callouts.push({
        x,
        y,
        vy: -56,
        text,
        color: color || "#fef08a",
        scale: scale || 1,
        life: 1.05,
        maxLife: 1.05
      });
    }

    update(dt) {
      for (let i = this.pool.active.length - 1; i >= 0; i--) {
        const p = this.pool.active[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.pool.releaseAt(i);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === "spark") {
          p.vx *= Math.exp(-3.2 * dt);
          p.vy = p.vy * Math.exp(-3.2 * dt) + 120 * dt;
        } else if (p.type === "puff") {
          p.vx *= Math.exp(-2.0 * dt);
          p.vy *= Math.exp(-1.2 * dt);
        }
      }

      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life -= dt;
        if (c.life <= 0) {
          this.callouts.splice(i, 1);
          continue;
        }
        c.y += c.vy * dt;
        c.vy *= Math.exp(-2.0 * dt);
      }
    }

    render(ctx) {
      // Pooled particles
      for (let i = 0; i < this.pool.active.length; i++) {
        const p = this.pool.active[i];
        const t = 1 - p.life / p.maxLife;
        const size = p.size + (p.sizeEnd - p.size) * t;
        const alpha = p.alpha * (1 - t);

        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        if (p.type === "puff") {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === "spark") {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === "ring") {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.5, 9 * (1 - t));
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Floating score & calibration callouts
      for (let i = 0; i < this.callouts.length; i++) {
        const c = this.callouts[i];
        const t = 1 - c.life / c.maxLife;
        const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = `800 ${Math.round(16 * c.scale)}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(9, 18, 30, 0.85)";
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }
    }
  }

  NS.ParticleSystem = ParticleSystem;
})(window);
