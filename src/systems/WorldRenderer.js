/**
 * @fileoverview Hydroelectric Turbine Pit environment renderer.
 * Features procedural metallic & concrete textures, multi-layer vertical shaft
 * parallax, colossal rotating hydro-turbine runners, interlocking brass gears,
 * flanged penstock pipes with sight-tubes and valve wheels, industrial catwalk
 * platforms with hazard chevrons, cascading waterfalls, splash foam, caustic
 * light rays, and bulkhead lamp cones — all tuned for crisp arcade readability.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRGB(c1, c2, t, alpha) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    if (alpha !== undefined) return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    return `rgb(${r}, ${g}, ${b})`;
  }

  class WorldRenderer {
    constructor() {
      this.scroll = 0;
      this.patternsReady = false;
      this.steelPattern = null;
      this.concretePattern = null;
      this.hazardPattern = null;

      // Seeded rotating background turbines (far cavern layer)
      this.turbines = [
        { side: -1, xFrac: 0.22, yBase: 220, r: 138, speed: 0.55, kind: "francis" },
        { side: 1, xFrac: 0.78, yBase: 560, r: 162, speed: -0.44, kind: "francis" },
        { side: 0, xFrac: 0.5, yBase: 910, r: 196, speed: 0.34, kind: "stator" },
        { side: -1, xFrac: 0.28, yBase: 1240, r: 112, speed: -0.78, kind: "gear" },
        { side: 1, xFrac: 0.74, yBase: 1320, r: 128, speed: 0.62, kind: "gear" }
      ];

      // Seeded industrial catwalk platforms (mid-depth parallax)
      this.platforms = [
        { yBase: 180, side: "left", wFrac: 0.24, hasValve: true, hasWaterfallHit: true },
        { yBase: 470, side: "right", wFrac: 0.26, hasValve: true, hasWaterfallHit: true },
        { yBase: 760, side: "left", wFrac: 0.21, hasValve: false, hasWaterfallHit: false },
        { yBase: 1030, side: "right", wFrac: 0.23, hasValve: false, hasWaterfallHit: true },
        { yBase: 1290, side: "left", wFrac: 0.27, hasValve: true, hasWaterfallHit: true }
      ];

      // Rising mist / water spray motes & shimmering hydro bubbles
      this.droplets = [];
      for (let i = 0; i < 64; i++) {
        this.droplets.push({
          x: Math.random(),
          y: Math.random(),
          r: 1.4 + Math.random() * 2.8,
          speedY: 0.08 + Math.random() * 0.24,
          sway: Math.random() * Math.PI * 2,
          isBubble: i % 3 === 0
        });
      }

      // Vertical waterfall streaks
      this.waterStreaks = [];
      for (let i = 0; i < 28; i++) {
        this.waterStreaks.push({
          lane: i % 4, // 0,1 left cascades; 2,3 right cascades
          offset: (Math.random() - 0.5) * 0.8,
          y: Math.random(),
          len: 0.06 + Math.random() * 0.14,
          speed: 0.55 + Math.random() * 0.65,
          alpha: 0.22 + Math.random() * 0.42
        });
      }
    }

    _ensurePatterns(ctx) {
      if (this.patternsReady) return;
      this.patternsReady = true;

      // 1. Brushed steel riveted plate pattern
      const steel = document.createElement("canvas");
      steel.width = 96;
      steel.height = 96;
      const sctx = steel.getContext("2d");
      sctx.fillStyle = "#1d3145";
      sctx.fillRect(0, 0, 96, 96);

      // Brushed metal horizontal grain
      for (let y = 0; y < 96; y += 2) {
        const shade = (y * 17) % 10 < 5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
        sctx.fillStyle = shade;
        sctx.fillRect(0, y, 96, 1);
      }
      // Subtle diagonal sheen
      const sGrad = sctx.createLinearGradient(0, 0, 96, 96);
      sGrad.addColorStop(0, "rgba(180,220,255,0.05)");
      sGrad.addColorStop(0.5, "rgba(0,0,0,0)");
      sGrad.addColorStop(1, "rgba(0,0,0,0.12)");
      sctx.fillStyle = sGrad;
      sctx.fillRect(0, 0, 96, 96);

      // Panel seam & bevel
      sctx.strokeStyle = "rgba(8, 16, 26, 0.72)";
      sctx.lineWidth = 2;
      sctx.strokeRect(1, 1, 94, 94);
      sctx.strokeStyle = "rgba(155, 198, 232, 0.14)";
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.moveTo(3, 93);
      sctx.lineTo(3, 3);
      sctx.lineTo(93, 3);
      sctx.stroke();

      // Corner rivets
      const rivets = [[9, 9], [87, 9], [9, 87], [87, 87], [48, 9], [48, 87]];
      for (const [rx, ry] of rivets) {
        sctx.fillStyle = "rgba(8, 16, 24, 0.65)";
        sctx.beginPath();
        sctx.arc(rx + 0.8, ry + 0.8, 2.6, 0, Math.PI * 2);
        sctx.fill();
        sctx.fillStyle = "#5c7a99";
        sctx.beginPath();
        sctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        sctx.fill();
      }
      this.steelPattern = ctx.createPattern(steel, "repeat");

      // 2. Concrete turbine shaft wall pattern
      const conc = document.createElement("canvas");
      conc.width = 128;
      conc.height = 128;
      const cctx = conc.getContext("2d");
      cctx.fillStyle = "#162636";
      cctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 180; i++) {
        const px = (i * 53) % 128;
        const py = (i * 97) % 128;
        cctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.09)";
        cctx.fillRect(px, py, 2, 2);
      }
      // Horizontal pour lines / structural seams
      cctx.strokeStyle = "rgba(5, 12, 20, 0.55)";
      cctx.lineWidth = 2;
      cctx.beginPath();
      cctx.moveTo(0, 64);
      cctx.lineTo(128, 64);
      cctx.moveTo(64, 0);
      cctx.lineTo(64, 64);
      cctx.moveTo(0, 128);
      cctx.lineTo(128, 128);
      cctx.stroke();
      cctx.strokeStyle = "rgba(120, 170, 210, 0.08)";
      cctx.lineWidth = 1;
      cctx.beginPath();
      cctx.moveTo(0, 66);
      cctx.lineTo(128, 66);
      cctx.stroke();
      this.concretePattern = ctx.createPattern(conc, "repeat");

      // 3. Arcade hazard chevron stripe pattern
      const haz = document.createElement("canvas");
      haz.width = 24;
      haz.height = 12;
      const hctx = haz.getContext("2d");
      hctx.fillStyle = "#121a24";
      hctx.fillRect(0, 0, 24, 12);
      hctx.fillStyle = "#f5b024";
      hctx.beginPath();
      hctx.moveTo(0, 12);
      hctx.lineTo(8, 0);
      hctx.lineTo(17, 0);
      hctx.lineTo(9, 12);
      hctx.closePath();
      hctx.fill();
      this.hazardPattern = ctx.createPattern(haz, "repeat");
    }

    getSolidPlatforms() {
      const wrapH = 1480;
      const scrollY = this.scroll * 0.55;
      const solids = [];
      for (const pl of this.platforms) {
        const y = ((pl.yBase + scrollY) % wrapH + wrapH) % wrapH - 120;
        if (y < -40 || y > NS.Config.WORLD_HEIGHT + 40) continue;
        const w = Math.max(110, NS.Config.WORLD_WIDTH * pl.wFrac);
        solids.push({
          x: pl.side === "left" ? 0 : NS.Config.WORLD_WIDTH - w,
          y,
          w,
          h: 20,
          kind: "environment"
        });
      }
      return solids;
    }

    update(dt, climbSpeed) {
      this.scroll += climbSpeed * dt;

      for (let i = 0; i < this.droplets.length; i++) {
        const d = this.droplets[i];
        if (d.isBubble) {
          d.y -= (d.speedY * 0.65) * dt;
          if (d.y < -0.05) {
            d.y = 1.05;
            d.x = Math.random();
          }
        } else {
          d.y += (d.speedY + climbSpeed * 0.0022) * dt;
          if (d.y > 1.06) {
            d.y = -0.06;
            d.x = Math.random();
          }
        }
        d.x += Math.sin(d.sway + this.scroll * 0.008) * 0.012 * dt;
      }

      for (let i = 0; i < this.waterStreaks.length; i++) {
        const ws = this.waterStreaks[i];
        ws.y += (ws.speed + climbSpeed * 0.003) * dt;
        if (ws.y > 1.15) {
          ws.y = -0.2;
        }
      }
    }

    /**
     * Render full-viewport hydroelectric turbine pit backdrop across any screen size.
     */
    renderBackdrop(ctx, width, height, altitudeM, timeSec) {
      this._ensurePatterns(ctx);

      const zInfo = NS.HypsometerModel.zoneAtAltitude(altitudeM);
      const a = zInfo.current;
      const b = zInfo.next;
      const t = zInfo.blend;

      // Layer 1: Deep illuminated shaft atmosphere gradient
      const top = lerpRGB(a.shaftTop, b.shaftTop, t);
      const mid = lerpRGB(a.shaftMid, b.shaftMid, t);
      const bot = lerpRGB(a.shaftBottom, b.shaftBottom, t);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, top);
      bgGrad.addColorStop(0.58, mid);
      bgGrad.addColorStop(1, bot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle concrete back-wall pattern scrolling slowly for depth
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.translate(0, (this.scroll * 0.14) % 128);
      ctx.fillStyle = this.concretePattern;
      ctx.fillRect(0, -128, width, height + 256);
      ctx.restore();

      // Animated underwater caustic / spillway light rays
      this._renderLightRays(ctx, width, height, a, b, t, timeSec);

      // Layer 2: Monumental concrete arch ribs in deep background
      this._renderShaftArches(ctx, width, height, a);

      // Layer 2b: Colossal rotating hydro-turbine runner wheels & gears
      this._renderBackgroundTurbines(ctx, width, height, a, b, t, timeSec);

      // Layer 3: Cascading vertical waterfalls on left & right shaft flanks
      this._renderWaterfalls(ctx, width, height, a, b, t, timeSec);

      // Layer 3b: Flanged penstock pipes with glowing cyan sight-tubes
      this._renderBackgroundPipes(ctx, width, height, a, b, t, timeSec);

      // Layer 4: Scrolling industrial catwalk platforms with hazard chevrons & bulkhead lights
      this._renderPlatforms(ctx, width, height, a, b, t, timeSec);

      // Layer 4b: Rising hydro mist from the tailrace pit below
      const mistAmt = lerp(a.mistAmount, b.mistAmount, t);
      const mistGrad = ctx.createLinearGradient(0, height * 0.68, 0, height);
      mistGrad.addColorStop(0, lerpRGB(a.waterTint, b.waterTint, t, 0));
      mistGrad.addColorStop(0.7, lerpRGB(a.waterTint, b.waterTint, t, 0.12 * mistAmt));
      mistGrad.addColorStop(1, "rgba(207, 250, 254, 0.26)");
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, height * 0.68, width, height * 0.32);

      // Shimmering foreground water spray droplets & bubbles
      this._renderDroplets(ctx, width, height, a, b, t);

      // Layer 5: Outer structural vertical shaft walls (frame wide screens tightly!)
      this._renderOuterShaftWalls(ctx, width, height, a, timeSec);
    }

    /**
     * Render vertical flanged guide rails & speed indicators inside logical playfield.
     */
    renderPlayfieldGuides(ctx, worldW, worldH, altitudeM, windForce) {
      this._ensurePatterns(ctx);

      const margin = NS.Config.PLAY_MARGIN_X;
      const leftX = margin;
      const rightX = worldW - margin;

      // Subtle central readability lane (keeps player & hazards crisp over rich pit art)
      const laneGrad = ctx.createLinearGradient(leftX, 0, rightX, 0);
      laneGrad.addColorStop(0, "rgba(7, 16, 26, 0.42)");
      laneGrad.addColorStop(0.08, "rgba(7, 16, 26, 0.18)");
      laneGrad.addColorStop(0.5, "rgba(7, 16, 26, 0.08)");
      laneGrad.addColorStop(0.92, "rgba(7, 16, 26, 0.18)");
      laneGrad.addColorStop(1, "rgba(7, 16, 26, 0.42)");
      ctx.fillStyle = laneGrad;
      ctx.fillRect(leftX, 0, rightX - leftX, worldH);

      // Left & right vertical steel I-beam guide rails
      [leftX, rightX].forEach((rx, idx) => {
        const dir = idx === 0 ? -1 : 1;
        // Dark metallic rail track
        ctx.fillStyle = "#0e1b28";
        ctx.fillRect(rx - 5, 0, 10, worldH);
        // Brushed steel center flange
        ctx.fillStyle = "#4b6987";
        ctx.fillRect(rx - 2.5, 0, 5, worldH);
        // Bright arcade inner specular edge (cyan/brass bounce light)
        ctx.fillStyle = "rgba(103, 232, 249, 0.45)";
        ctx.fillRect(idx === 0 ? rx + 2.5 : rx - 4, 0, 1.5, worldH);

        // Scrolling rail clamp brackets & amber guide LEDs
        const spacing = 90;
        const offset = (this.scroll * 1.4) % spacing;
        for (let y = offset - spacing; y < worldH + spacing; y += spacing) {
          // Brass bracket clamp
          ctx.fillStyle = "#b57c24";
          ctx.fillRect(rx - 6, y - 4, 12, 8);
          ctx.fillStyle = "#fde68a";
          ctx.fillRect(rx - 6, y - 4, 12, 2);

          // Side anchor pin extending toward instrument rail
          ctx.fillStyle = "#2d455e";
          ctx.fillRect(dir < 0 ? rx - 14 : rx + 6, y - 2, 8, 4);

          // Tiny glowing guide marker every 180px
          if (Math.round((y - offset) / spacing) % 2 === 0) {
            ctx.fillStyle = "#22d3ee";
            ctx.fillRect(rx - 2, y + 18, 4, 10);
          }
        }
      });

      // Subtle crosswind turbine-draft streaks
      if (Math.abs(windForce) > 20) {
        const dir = Math.sign(windForce);
        const strength = Math.min(1, Math.abs(windForce) / 90);
        ctx.strokeStyle = `rgba(165, 243, 252, ${0.14 + strength * 0.22})`;
        ctx.lineWidth = 1.8;
        const span = rightX - leftX;
        for (let i = 0; i < 6; i++) {
          const sx = (((this.scroll * 1.5 * dir + i * 205) % span) + span) % span + leftX;
          const sy = (i * 152 + 68) % worldH;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + dir * (40 + strength * 46), sy);
          ctx.stroke();
        }
      }

      // Faint stencil depth marker lines across the back wall inside lane
      const step = 300;
      const depthOffset = (this.scroll * 0.9) % step;
      ctx.save();
      ctx.strokeStyle = "rgba(103, 232, 249, 0.12)";
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 10]);
      for (let y = depthOffset; y < worldH; y += step) {
        ctx.beginPath();
        ctx.moveTo(leftX + 18, y);
        ctx.lineTo(rightX - 18, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    _renderLightRays(ctx, width, height, a, b, t, timeSec) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 4; i++) {
        const sway = Math.sin(timeSec * (0.35 + i * 0.08) + i * 1.7) * width * 0.06;
        const topX = width * (0.18 + i * 0.22) + sway;
        const rayW = width * 0.16;
        const grad = ctx.createLinearGradient(topX, 0, topX, height);
        grad.addColorStop(0, lerpRGB(a.waterTint, b.waterTint, t, 0.14));
        grad.addColorStop(0.55, lerpRGB(a.waterTint, b.waterTint, t, 0.04));
        grad.addColorStop(1, lerpRGB(a.waterTint, b.waterTint, t, 0.1));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(topX - rayW * 0.28, 0);
        ctx.lineTo(topX + rayW * 0.28, 0);
        ctx.lineTo(topX + rayW * 0.85, height);
        ctx.lineTo(topX - rayW * 0.85, height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _renderShaftArches(ctx, width, height, zone) {
      const archH = 260;
      const offset = (this.scroll * 0.22) % archH;
      ctx.save();
      for (let y = offset - archH; y < height + archH; y += archH) {
        // Horizontal concrete cross-beam shadow
        ctx.fillStyle = "rgba(6, 14, 24, 0.36)";
        ctx.fillRect(0, y, width, 34);

        // Steel girder underside lip
        ctx.fillStyle = zone.wallMid;
        ctx.globalAlpha = 0.52;
        ctx.fillRect(0, y + 6, width, 16);

        // Subtle curved buttress recesses
        ctx.fillStyle = "rgba(103, 232, 249, 0.08)";
        ctx.fillRect(0, y + 22, width, 2);

        // Center structural ring halo behind playfield
        ctx.strokeStyle = "rgba(148, 197, 235, 0.09)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(width * 0.5, y + archH * 0.5, Math.min(width, 720) * 0.34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    _renderBackgroundTurbines(ctx, width, height, a, b, t, timeSec) {
      const wrapH = 1520;
      const scrollY = this.scroll * 0.28;
      const accentGlow = lerpRGB(a.accentGlow, b.accentGlow, t, 0.35);
      const waterGlow = lerpRGB(a.waterTint, b.waterTint, t, 0.28);

      ctx.save();
      for (let i = 0; i < this.turbines.length; i++) {
        const tb = this.turbines[i];
        const y = ((tb.yBase + scrollY) % wrapH + wrapH) % wrapH - 220;
        if (y < -tb.r - 40 || y > height + tb.r + 40) continue;

        const x = width * tb.xFrac;
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = tb.kind === "stator" ? 0.38 : 0.44;

        // Outer bolted casing ring
        ctx.fillStyle = "#102030";
        ctx.strokeStyle = "#3a5b7a";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, tb.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Ambient glow behind runner blades
        const coreGrad = ctx.createRadialGradient(0, 0, tb.r * 0.15, 0, 0, tb.r * 0.92);
        coreGrad.addColorStop(0, tb.kind === "stator" ? accentGlow : waterGlow);
        coreGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, tb.r * 0.92, 0, Math.PI * 2);
        ctx.fill();

        // Rotating blades / gear teeth
        ctx.save();
        ctx.rotate(timeSec * tb.speed);
        if (tb.kind === "francis") {
          const blades = 10;
          ctx.fillStyle = "#2b4661";
          ctx.strokeStyle = "#7aa2c4";
          ctx.lineWidth = 1.6;
          for (let k = 0; k < blades; k++) {
            ctx.save();
            ctx.rotate((k / blades) * Math.PI * 2);
            ctx.beginPath();
            ctx.moveTo(0, -tb.r * 0.2);
            ctx.quadraticCurveTo(tb.r * 0.45, -tb.r * 0.42, tb.r * 0.84, -tb.r * 0.12);
            ctx.quadraticCurveTo(tb.r * 0.52, -tb.r * 0.14, 0, -tb.r * 0.04);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else if (tb.kind === "stator") {
          // Copper generator stator coils around a colossal rotor
          const coils = 16;
          for (let k = 0; k < coils; k++) {
            ctx.save();
            ctx.rotate((k / coils) * Math.PI * 2);
            ctx.fillStyle = k % 2 === 0 ? "#c87a2a" : "#8f5418";
            ctx.fillRect(-10, -tb.r * 0.88, 20, tb.r * 0.26);
            ctx.fillStyle = "#fcd34d";
            ctx.fillRect(-8, -tb.r * 0.86, 16, 4);
            ctx.restore();
          }
          // Inner spokes
          ctx.strokeStyle = "#486888";
          ctx.lineWidth = 10;
          for (let s = 0; s < 6; s++) {
            const sa = (s / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(sa) * tb.r * 0.62, Math.sin(sa) * tb.r * 0.62);
            ctx.stroke();
          }
        } else {
          // Interlocking industrial brass spur gear
          const teeth = 12;
          ctx.fillStyle = "#6e5225";
          ctx.strokeStyle = "#e0b354";
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < teeth * 2; k++) {
            const ang = (k * Math.PI) / teeth;
            const rad = k % 2 === 0 ? tb.r * 0.92 : tb.r * 0.76;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        // Central hub cap with rivets
        ctx.fillStyle = "#162638";
        ctx.strokeStyle = "#eab252";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, tb.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = tb.kind === "stator" ? "#fde047" : "#22d3ee";
        ctx.beginPath();
        ctx.arc(0, 0, tb.r * 0.08, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.restore();
    }

    _renderWaterfalls(ctx, width, height, a, b, t, timeSec) {
      // Twin shimmering vertical waterfall cascades flanking the central shaft
      const streams = [
        { x: width * 0.12, w: Math.max(26, width * 0.048) },
        { x: width * 0.25, w: Math.max(16, width * 0.025) },
        { x: width * 0.75, w: Math.max(16, width * 0.025) },
        { x: width * 0.88, w: Math.max(26, width * 0.048) }
      ];

      ctx.save();
      for (let i = 0; i < streams.length; i++) {
        const s = streams[i];
        const wGrad = ctx.createLinearGradient(s.x - s.w * 0.5, 0, s.x + s.w * 0.5, 0);
        wGrad.addColorStop(0, lerpRGB(a.waterTint, b.waterTint, t, 0));
        wGrad.addColorStop(0.25, lerpRGB(a.waterTint, b.waterTint, t, 0.24));
        wGrad.addColorStop(0.5, "rgba(224, 247, 255, 0.34)");
        wGrad.addColorStop(0.75, lerpRGB(a.waterTint, b.waterTint, t, 0.24));
        wGrad.addColorStop(1, lerpRGB(a.waterTint, b.waterTint, t, 0));
        ctx.fillStyle = wGrad;
        ctx.fillRect(s.x - s.w * 0.5, 0, s.w, height);
      }

      // Fast-falling whitewater foam streaks inside each cascade
      for (let i = 0; i < this.waterStreaks.length; i++) {
        const ws = this.waterStreaks[i];
        const s = streams[ws.lane];
        const sx = s.x + ws.offset * s.w * 0.75 + Math.sin(timeSec * 8 + i) * 1.6;
        const sy = ws.y * height;
        const sh = ws.len * height;
        ctx.fillStyle = `rgba(232, 252, 255, ${ws.alpha * 0.65})`;
        ctx.fillRect(sx - 1.5, sy, 3, sh);
      }
      ctx.restore();
    }

    _renderBackgroundPipes(ctx, width, height, a, b, t, timeSec) {
      // Heavy industrial penstock & coolant pipes with flanges & aqua sight-tubes
      const pipes = [
        { x: width * 0.065, r: 22, hasSight: true, side: -1 },
        { x: width * 0.935, r: 22, hasSight: true, side: 1 }
      ];
      if (width > 920) {
        pipes.push({ x: width * 0.175, r: 12, hasSight: false, side: -1 });
        pipes.push({ x: width * 0.825, r: 12, hasSight: false, side: 1 });
      }

      const flangeStep = 180;
      const flangeOff = (this.scroll * 0.55) % flangeStep;

      ctx.save();
      for (let i = 0; i < pipes.length; i++) {
        const p = pipes[i];
        const x = p.x;
        const r = p.r;

        // Cylindrical metallic shading
        const pGrad = ctx.createLinearGradient(x - r, 0, x + r, 0);
        pGrad.addColorStop(0, "#0b1622");
        pGrad.addColorStop(0.28, "#3e5f7f");
        pGrad.addColorStop(0.48, "#6f95b8");
        pGrad.addColorStop(0.76, "#243b52");
        pGrad.addColorStop(1, "#09121c");
        ctx.fillStyle = pGrad;
        ctx.fillRect(x - r, 0, r * 2, height);

        // Glowing coolant/water sight-glass strip along primary penstocks
        if (p.hasSight) {
          const flowY = (timeSec * 140) % 44;
          ctx.fillStyle = "rgba(7, 22, 34, 0.85)";
          ctx.fillRect(x - 5, 0, 10, height);
          ctx.fillStyle = lerpRGB(a.waterTint, b.waterTint, t, 0.78);
          ctx.fillRect(x - 3.5, 0, 7, height);
          // Flowing bubble highlights
          ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
          for (let y = flowY - 44; y < height; y += 44) {
            ctx.fillRect(x - 2, y, 4, 14);
          }
        }

        // Bolted flange collars scrolling down pipe
        for (let y = flangeOff - flangeStep; y < height + flangeStep; y += flangeStep) {
          ctx.fillStyle = "#18293a";
          ctx.fillRect(x - r - 5, y - 7, (r + 5) * 2, 14);
          ctx.fillStyle = "#6c89a6";
          ctx.fillRect(x - r - 5, y - 7, (r + 5) * 2, 3);
          // Brass flange bolts
          ctx.fillStyle = "#f5b024";
          ctx.beginPath();
          ctx.arc(x - r + 2, y, 2.2, 0, Math.PI * 2);
          ctx.arc(x + r - 2, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _renderPlatforms(ctx, width, height, a, b, t, timeSec) {
      const wrapH = 1480;
      const scrollY = this.scroll * 0.55;
      const lampGlow = lerpRGB(a.accentGlow, b.accentGlow, t, 0.24);

      ctx.save();
      for (let i = 0; i < this.platforms.length; i++) {
        const pl = this.platforms[i];
        const y = ((pl.yBase + scrollY) % wrapH + wrapH) % wrapH - 120;
        if (y < -120 || y > height + 120) continue;

        const w = Math.max(110, width * pl.wFrac);
        const x = pl.side === "left" ? 0 : width - w;
        const innerX = pl.side === "left" ? w : x;

        // Volumetric amber bulkhead lamp cone hanging underneath platform
        const coneGrad = ctx.createRadialGradient(innerX + (pl.side === "left" ? -26 : 26), y + 26, 4, innerX + (pl.side === "left" ? -26 : 26), y + 92, 92);
        coneGrad.addColorStop(0, lampGlow);
        coneGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.arc(innerX + (pl.side === "left" ? -26 : 26), y + 48, 92, 0, Math.PI * 2);
        ctx.fill();

        // Diagonal support truss underneath deck
        ctx.strokeStyle = "#1f3448";
        ctx.lineWidth = 7;
        ctx.beginPath();
        if (pl.side === "left") {
          ctx.moveTo(0, y + 66);
          ctx.lineTo(w - 18, y + 18);
        } else {
          ctx.moveTo(width, y + 66);
          ctx.lineTo(x + 18, y + 18);
        }
        ctx.stroke();

        // Handrail posts & safety bar above deck
        ctx.strokeStyle = "#f5b024";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y - 22);
        ctx.lineTo(x + w, y - 22);
        ctx.stroke();
        ctx.strokeStyle = "rgba(245, 176, 36, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y - 11);
        ctx.lineTo(x + w, y - 11);
        ctx.stroke();
        const posts = Math.max(3, Math.floor(w / 46));
        for (let p = 0; p <= posts; p++) {
          const px = x + (w * p) / posts;
          ctx.fillStyle = "#c98b2c";
          ctx.fillRect(px - 1.5, y - 23, 3, 23);
        }

        // Steel girder deck body
        ctx.fillStyle = "#1c2e40";
        ctx.fillRect(x, y, w, 20);
        // Bright steel top lip
        ctx.fillStyle = "#6c8ea8";
        ctx.fillRect(x, y, w, 3);

        // Arcade yellow/black hazard chevron trim strip
        ctx.save();
        ctx.translate(x, y + 10);
        ctx.fillStyle = this.hazardPattern;
        ctx.fillRect(0, 0, w, 9);
        ctx.restore();

        // Bulkhead beacon lamp housing
        const lx = innerX + (pl.side === "left" ? -26 : 26);
        ctx.fillStyle = "#101e2c";
        ctx.fillRect(lx - 7, y + 20, 14, 7);
        const blink = 0.78 + 0.22 * Math.sin(timeSec * 4 + i * 2.1);
        ctx.fillStyle = `rgba(253, 224, 71, ${blink})`;
        ctx.beginPath();
        ctx.arc(lx, y + 27, 4.8, 0, Math.PI * 2);
        ctx.fill();

        // Industrial red hand valve wheel on selected catwalks
        if (pl.hasValve) {
          const vx = pl.side === "left" ? w * 0.62 : width - w * 0.62;
          const vy = y - 14;
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(vx, vy, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = "#fca5a5";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(vx - 8, vy);
          ctx.lineTo(vx + 8, vy);
          ctx.moveTo(vx, vy - 8);
          ctx.lineTo(vx, vy + 8);
          ctx.stroke();
        }

        // Animated splash foam where side waterfalls hit catwalk edge!
        if (pl.hasWaterfallHit) {
          const fx = pl.side === "left" ? width * 0.12 : width * 0.88;
          if (fx >= x - 12 && fx <= x + w + 12) {
            const pulse = 1 + 0.18 * Math.sin(timeSec * 14 + i);
            ctx.fillStyle = "rgba(224, 248, 255, 0.56)";
            ctx.beginPath();
            ctx.ellipse(fx, y - 1, 24 * pulse, 7 * pulse, 0, Math.PI, Math.PI * 2);
            ctx.ellipse(fx - 12, y - 2, 13 * pulse, 5.5, 0, Math.PI, Math.PI * 2);
            ctx.ellipse(fx + 14, y - 2, 14 * pulse, 5.5, 0, Math.PI, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    _renderDroplets(ctx, width, height, a, b, t) {
      ctx.save();
      for (let i = 0; i < this.droplets.length; i++) {
        const d = this.droplets[i];
        const x = d.x * width;
        const y = d.y * height;
        if (d.isBubble) {
          ctx.strokeStyle = lerpRGB(a.waterTint, b.waterTint, t, 0.45);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, d.r + 1.2, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = "rgba(224, 248, 255, 0.48)";
          ctx.beginPath();
          ctx.arc(x, y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _renderOuterShaftWalls(ctx, width, height, zone, timeSec) {
      const wallW = Math.min(48, Math.max(14, width * 0.036));
      const ribStep = 96;
      const ribOff = (this.scroll * 0.85) % ribStep;

      ctx.save();
      // Left & right riveted steel outer shaft casing
      [0, width - wallW].forEach((wx, idx) => {
        ctx.save();
        ctx.translate(wx, ribOff - ribStep);
        ctx.fillStyle = this.steelPattern;
        ctx.fillRect(0, 0, wallW, height + ribStep * 2);
        ctx.restore();

        // Dark depth bevel on inner edge
        const edgeX = idx === 0 ? wallW : wx;
        const bGrad = ctx.createLinearGradient(
          idx === 0 ? wallW - 14 : wx,
          0,
          idx === 0 ? wallW : wx + 14,
          0
        );
        bGrad.addColorStop(0, idx === 0 ? "rgba(0,0,0,0)" : "rgba(4,10,18,0.85)");
        bGrad.addColorStop(1, idx === 0 ? "rgba(4,10,18,0.85)" : "rgba(0,0,0,0)");
        ctx.fillStyle = bGrad;
        ctx.fillRect(idx === 0 ? wallW - 14 : wx, 0, 14, height);

        // Glowing cyan-steel inner lip
        ctx.fillStyle = "rgba(34, 211, 238, 0.35)";
        ctx.fillRect(idx === 0 ? edgeX - 2 : edgeX, 0, 2, height);

        // Scrolling horizontal steel flange ribs & status diodes
        for (let y = ribOff - ribStep; y < height + ribStep; y += ribStep) {
          ctx.fillStyle = zone.wallDark;
          ctx.fillRect(wx, y, wallW, 10);
          ctx.fillStyle = "#5c7a99";
          ctx.fillRect(wx, y, wallW, 2);

          if (wallW >= 24 && Math.round((y - ribOff) / ribStep) % 2 === 0) {
            const pulse = 0.65 + 0.35 * Math.sin(timeSec * 5 + y * 0.02);
            ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
            ctx.beginPath();
            ctx.arc(wx + wallW * 0.5, y + 5, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
      ctx.restore();
    }
  }

  NS.WorldRenderer = WorldRenderer;
})(window);
