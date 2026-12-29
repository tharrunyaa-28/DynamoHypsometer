/**
 * @fileoverview Renderers & behavior helpers for collectibles and alpine hazards.
 *
 * Collectibles:
 *  - gear:    Brass calibration gear (+score, +dynamo charge)
 *  - coal:    Ember cell (+boiler heat, +score)
 *  - coolant: Frost vial (-boiler heat, +score)
 *  - beacon:  Altitude Survey Milestone gate (huge bonus on fly-through / pulse)
 *
 * Hazards:
 *  - boulder: Falling mountain stone
 *  - icicle:  High-altitude falling ice shard
 *  - mine:    Static high-voltage arc mine (stratosphere & glacier)
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  const EntityRenderer = {
    draw(ctx, e, timeSec) {
      ctx.save();
      ctx.translate(e.x, e.y);

      switch (e.kind) {
        case "gear":
          this._drawGear(ctx, e, timeSec);
          break;
        case "coal":
          this._drawCoal(ctx, e, timeSec);
          break;
        case "coolant":
          this._drawCoolant(ctx, e, timeSec);
          break;
        case "beacon":
          this._drawBeacon(ctx, e, timeSec);
          break;
        case "boulder":
          this._drawBoulder(ctx, e);
          break;
        case "icicle":
          this._drawIcicle(ctx, e);
          break;
        case "mine":
          this._drawMine(ctx, e, timeSec);
          break;
        default:
          break;
      }

      ctx.restore();
    },

    _drawGear(ctx, e, timeSec) {
      ctx.rotate(e.rot + timeSec * 1.9);
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.5)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f2be54";
      ctx.strokeStyle = "#fff5cb";
      ctx.lineWidth = 1.5;
      const teeth = 8;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? e.radius : e.radius * 0.72;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#162a40";
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
    },

    _drawCoal(ctx, e, timeSec) {
      const pulse = 1 + Math.sin(timeSec * 8 + e.rot) * 0.08;
      ctx.scale(pulse, pulse);

      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
      glow.addColorStop(0, "rgba(251, 146, 60, 0.72)");
      glow.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#2b1c18";
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(13, -7);
      ctx.lineTo(10, 12);
      ctx.lineTo(-4, 15);
      ctx.lineTo(-14, 5);
      ctx.lineTo(-10, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner glowing core
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(1, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    },

    _drawCoolant(ctx, e, timeSec) {
      const bob = Math.sin(timeSec * 5 + e.rot) * 2.5;
      ctx.translate(0, bob);

      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
      glow.addColorStop(0, "rgba(103, 232, 249, 0.65)");
      glow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#a5f3fc";
      ctx.strokeStyle = "#f0f9ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(11, -3);
      ctx.lineTo(0, 18);
      ctx.lineTo(-11, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(5, -2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-5, -2);
      ctx.closePath();
      ctx.fill();
    },

    _drawBeacon(ctx, e, timeSec) {
      const glowPulse = 0.6 + 0.4 * Math.sin(timeSec * 6);
      const halfSpan = e.width * 0.5;

      // Translucent measurement beam spanning the milestone marker
      const beamGrad = ctx.createLinearGradient(-halfSpan, 0, halfSpan, 0);
      beamGrad.addColorStop(0, "rgba(94, 234, 212, 0.05)");
      beamGrad.addColorStop(0.5, `rgba(94, 234, 212, ${0.28 + glowPulse * 0.16})`);
      beamGrad.addColorStop(1, "rgba(94, 234, 212, 0.05)");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(-halfSpan, -9, e.width, 18);

      // Dashed brass survey line
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(-halfSpan, 0);
      ctx.lineTo(halfSpan, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      // Left & right brass beacon buoys
      [-halfSpan, halfSpan].forEach((bx) => {
        ctx.fillStyle = "#c98b2c";
        ctx.strokeStyle = "#fff1be";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#5eead4";
        ctx.beginPath();
        ctx.arc(bx, 0, 4.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Center altitude label pill
      ctx.fillStyle = "rgba(10, 22, 36, 0.85)";
      ctx.strokeStyle = "rgba(94, 234, 212, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-52, -14, 104, 28, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f0fdfa";
      ctx.font = "700 13px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${e.milestoneM} m`, 0, 1);
    },

    _drawBoulder(ctx, e) {
      const r = e.radius;
      // Subtle warm arcade danger halo so falling debris reads instantly over steel
      const warn = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r * 1.45);
      warn.addColorStop(0, "rgba(251, 146, 60, 0.28)");
      warn.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = warn;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(e.rot);
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r * 1.15);
      grad.addColorStop(0, "#b8c4cf");
      grad.addColorStop(0.55, "#5c6c7b");
      grad.addColorStop(1, "#242e38");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#fdba74";
      ctx.lineWidth = 2;

      ctx.beginPath();
      const verts = 7;
      for (let i = 0; i < verts; i++) {
        const a = (i / verts) * Math.PI * 2;
        const rad = r * (i % 2 === 0 ? 1.04 : 0.84);
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle mineral crack
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.2);
      ctx.lineTo(0, r * 0.12);
      ctx.lineTo(r * 0.3, -r * 0.05);
      ctx.stroke();
    },

    _drawIcicle(ctx, e) {
      const r = e.radius;
      // Sharp cyan-white backlight rim for fast arcade readability
      const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.5);
      halo.addColorStop(0, "rgba(56, 189, 248, 0.35)");
      halo.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createLinearGradient(-r * 0.6, -r * 1.2, r * 0.6, r * 1.4);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, "#7dd3fc");
      grad.addColorStop(1, "#0284c7");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#f0f9ff";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 1.05);
      ctx.lineTo(r * 0.72, -r * 1.05);
      ctx.lineTo(r * 0.3, r * 0.15);
      ctx.lineTo(0, r * 1.45);
      ctx.lineTo(-r * 0.32, r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.9);
      ctx.lineTo(-r * 0.08, -r * 0.9);
      ctx.lineTo(-r * 0.1, r * 0.5);
      ctx.closePath();
      ctx.fill();
    },

    _drawMine(ctx, e, timeSec) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 12 + e.rot);
      const r = e.radius;

      // Danger arc halo
      const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
      halo.addColorStop(0, `rgba(248, 113, 113, ${0.42 + pulse * 0.28})`);
      halo.addColorStop(1, "rgba(248, 113, 113, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(timeSec * 1.2 + e.rot);
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r * 0.65), Math.sin(a) * (r * 0.65));
        ctx.lineTo(Math.cos(a) * (r * 1.22), Math.sin(a) * (r * 1.22));
        ctx.stroke();
      }

      ctx.fillStyle = "#1f2937";
      ctx.strokeStyle = "#f87171";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pulse > 0.5 ? "#fef08a" : "#ef4444";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  NS.EntityRenderer = EntityRenderer;
})(window);
