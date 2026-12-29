/**
 * @fileoverview Full-bleed atmospheric Alpine world renderer.
 * Smoothly blends sky gradients across 5 altitude zones, renders drifting clouds,
 * parallax mountain ridges, twilight stars, aurora ribbons, falling snow,
 * and subtle brass altitude guide cables.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRGB(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  class WorldRenderer {
    constructor() {
      // Seed deterministic decorative stars, clouds, and snow flakes
      this.stars = [];
      for (let i = 0; i < 95; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random() * 0.88,
          r: 0.7 + Math.random() * 1.9,
          twinkle: Math.random() * Math.PI * 2
        });
      }

      this.clouds = [];
      for (let i = 0; i < 14; i++) {
        this.clouds.push({
          x: Math.random(),
          y: Math.random(),
          w: 90 + Math.random() * 130,
          h: 28 + Math.random() * 26,
          speed: 0.008 + Math.random() * 0.014,
          depth: 0.35 + Math.random() * 0.65
        });
      }

      this.snow = [];
      for (let i = 0; i < 70; i++) {
        this.snow.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.2 + Math.random() * 2.4,
          speedY: 0.14 + Math.random() * 0.24,
          drift: Math.random() * Math.PI * 2
        });
      }

      this.scroll = 0;
    }

    update(dt, climbSpeed) {
      this.scroll += climbSpeed * dt;

      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.x += c.speed * dt;
        c.y += (climbSpeed * 0.00055 * c.depth) * dt;
        if (c.x > 1.2) c.x = -0.2;
        if (c.y > 1.15) {
          c.y = -0.15;
          c.x = Math.random();
        }
      }

      for (let i = 0; i < this.snow.length; i++) {
        const s = this.snow[i];
        s.y += (s.speedY + climbSpeed * 0.0012) * dt;
        s.x += Math.sin(s.drift + this.scroll * 0.01) * 0.02 * dt;
        if (s.y > 1.05) {
          s.y = -0.05;
          s.x = Math.random();
        }
        if (s.x > 1.05) s.x = -0.05;
        if (s.x < -0.05) s.x = 1.05;
      }
    }

    /**
     * Render full-viewport sky backdrop (outside logical world letterboxing so
     * ultra-wide and mobile portrait screens always look seamless).
     */
    renderBackdrop(ctx, width, height, altitudeM, timeSec) {
      const zInfo = NS.HypsometerModel.zoneAtAltitude(altitudeM);
      const a = zInfo.current;
      const b = zInfo.next;
      const t = zInfo.blend;

      const top = lerpRGB(a.skyTop, b.skyTop, t);
      const mid = lerpRGB(a.skyMid, b.skyMid, t);
      const bot = lerpRGB(a.skyBottom, b.skyBottom, t);

      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, top);
      sky.addColorStop(0.55, mid);
      sky.addColorStop(1, bot);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Stars fade in above Timberline
      const starAlpha = lerp(a.starAlpha, b.starAlpha, t);
      if (starAlpha > 0.01) {
        ctx.save();
        for (let i = 0; i < this.stars.length; i++) {
          const st = this.stars[i];
          const tw = 0.55 + 0.45 * Math.sin(timeSec * 2.2 + st.twinkle);
          ctx.fillStyle = `rgba(255, 250, 232, ${starAlpha * tw})`;
          ctx.beginPath();
          ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Soft warm Alpine Sun descending gently as altitude climbs
      const sunAlpha = Math.max(0, 1 - altitudeM / 4800);
      if (sunAlpha > 0.02) {
        const sunX = width * 0.78;
        const sunY = height * (0.2 + Math.min(0.45, altitudeM / 9000));
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.min(width, height) * 0.28);
        sunGrad.addColorStop(0, `rgba(255, 248, 214, ${0.9 * sunAlpha})`);
        sunGrad.addColorStop(0.25, `rgba(253, 215, 130, ${0.42 * sunAlpha})`);
        sunGrad.addColorStop(1, "rgba(253, 215, 130, 0)");
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, Math.min(width, height) * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // High-altitude Aurora ribbons
      const auroraAlpha = lerp(a.auroraAlpha, b.auroraAlpha, t);
      if (auroraAlpha > 0.02) {
        this._renderAurora(ctx, width, height, auroraAlpha, timeSec);
      }

      // Parallax Alpine Mountain Peaks (anchored lower and sliding softly as you climb)
      const peakDrop = Math.min(height * 0.28, altitudeM * 0.032);
      this._renderRidge(ctx, width, height, height * 0.72 + peakDrop, 0.24, a.mountainFar, 120, 0.0028, 1.3);
      this._renderRidge(ctx, width, height, height * 0.8 + peakDrop * 1.15, 0.19, a.mountainMid, 102, 0.0042, 2.7);
      this._renderRidge(ctx, width, height, height * 0.89 + peakDrop * 1.3, 0.14, a.mountainNear, 78, 0.0056, 4.1);

      // Drifting clouds
      ctx.save();
      const cloudOpacity = Math.max(0.08, 0.52 - altitudeM / 9500);
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const cx = c.x * width;
        const cy = c.y * height;
        ctx.fillStyle = `rgba(245, 249, 255, ${cloudOpacity * c.depth})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, c.w * 0.5, c.h * 0.5, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - c.w * 0.26, cy + 5, c.w * 0.34, c.h * 0.42, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + c.w * 0.28, cy + 6, c.w * 0.3, c.h * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Atmospheric snowfall / frost motes
      const snowAmount = lerp(a.snowAmount, b.snowAmount, t);
      if (snowAmount > 0.03) {
        const count = Math.floor(this.snow.length * snowAmount);
        ctx.fillStyle = "rgba(232, 246, 255, 0.72)";
        for (let i = 0; i < count; i++) {
          const s = this.snow[i];
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    /**
     * Render vertical brass survey guide cables & tick marks inside logical playfield.
     */
    renderPlayfieldGuides(ctx, worldW, worldH, altitudeM, windForce) {
      const margin = NS.Config.PLAY_MARGIN_X;
      const leftX = margin;
      const rightX = worldW - margin;

      // Subtle translucent dark vignette column so player & hazards pop cleanly
      const laneGrad = ctx.createLinearGradient(leftX, 0, rightX, 0);
      laneGrad.addColorStop(0, "rgba(8, 18, 30, 0.16)");
      laneGrad.addColorStop(0.5, "rgba(8, 18, 30, 0.04)");
      laneGrad.addColorStop(1, "rgba(8, 18, 30, 0.16)");
      ctx.fillStyle = laneGrad;
      ctx.fillRect(leftX, 0, rightX - leftX, worldH);

      // Left & right brass tension cables
      ctx.strokeStyle = "rgba(245, 206, 114, 0.34)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX, 0);
      ctx.lineTo(leftX, worldH);
      ctx.moveTo(rightX, 0);
      ctx.lineTo(rightX, worldH);
      ctx.stroke();

      // Scrolling cable clamps showing ascent speed
      const spacing = 90;
      const offset = (altitudeM * 2.4) % spacing;
      ctx.fillStyle = "rgba(249, 219, 136, 0.48)";
      for (let y = offset; y < worldH; y += spacing) {
        ctx.fillRect(leftX - 5, y - 2, 10, 4);
        ctx.fillRect(rightX - 5, y - 2, 10, 4);
      }

      // Subtle horizontal wind streaks when crosswind is blowing
      if (Math.abs(windForce) > 22) {
        const dir = Math.sign(windForce);
        const strength = Math.min(1, Math.abs(windForce) / 90);
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.14 + strength * 0.2})`;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 6; i++) {
          const sx = ((this.scroll * 1.4 * dir + i * 190) % (rightX - leftX) + (rightX - leftX)) % (rightX - leftX) + leftX;
          const sy = (i * 150 + 60) % worldH;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + dir * (36 + strength * 44), sy);
          ctx.stroke();
        }
      }
    }

    _renderAurora(ctx, width, height, alpha, timeSec) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let band = 0; band < 2; band++) {
        const grad = ctx.createLinearGradient(0, height * 0.08, 0, height * 0.42);
        grad.addColorStop(0, "rgba(94, 234, 212, 0)");
        grad.addColorStop(0.5, band === 0 ? `rgba(94, 234, 212, ${0.28 * alpha})` : `rgba(129, 140, 248, ${0.22 * alpha})`);
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.45);
        for (let x = 0; x <= width; x += 40) {
          const wave = Math.sin(x * 0.0055 + timeSec * (0.45 + band * 0.18) + band * 2.2) * 34;
          ctx.lineTo(x, height * (0.2 + band * 0.07) + wave);
        }
        ctx.lineTo(width, height * 0.45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _renderRidge(ctx, width, height, baseY, _ampRatio, color, peakH, freq, seed) {
      if (baseY - peakH > height) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      const step = 28;
      for (let x = 0; x <= width + step; x += step) {
        const h1 = Math.abs(Math.sin(x * freq + seed)) * peakH;
        const h2 = Math.abs(Math.sin(x * freq * 2.3 + seed * 1.9)) * peakH * 0.42;
        ctx.lineTo(x, baseY - h1 * 0.65 - h2 * 0.35);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  NS.WorldRenderer = WorldRenderer;
})(window);
