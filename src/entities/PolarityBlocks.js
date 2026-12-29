/**
 * @fileoverview Interactive Positive (+) and Negative (-) Polarity Blocks.
 * Players can select, drag with the mouse, or nudge with keyboard (B to cycle,
 * I/J/K/L to move). Opposite polarities snap together and form energy links
 * (+score & +dynamo charge); same polarities visibly repel apart.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class PolarityBlocks {
    constructor(bus) {
      this.bus = bus;
      this.blocks = [];
      this.links = [];
      this.selectedIndex = -1;
      this.draggingBlock = null;
      this.dragOffsetX = 0;
      this.dragOffsetY = 0;
      this.matchedPairs = new Set();
      this.reset();
    }

    reset(levelNumber = 1) {
      const cfg = NS.Config;
      const cx = cfg.WORLD_WIDTH * 0.5;
      const baseY = cfg.WORLD_HEIGHT * 0.78;

      this.blocks = levelNumber === 2 ? [
        { id: 1, polarity: 1, lane: "left", x: 170, y: baseY - 24, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#fde047", labelTimer: 0 },
        { id: 2, polarity: -1, lane: "left", x: 270, y: baseY + 26, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#38bdf8", labelTimer: 0 },
        { id: 3, polarity: 1, lane: "left", x: 170, y: baseY + 76, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#fde047", labelTimer: 0 },
        { id: 4, polarity: -1, lane: "left", x: 270, y: baseY + 126, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#38bdf8", labelTimer: 0 },
        { id: 5, polarity: 1, lane: "right", x: 490, y: baseY - 24, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#fde047", labelTimer: 0 },
        { id: 6, polarity: -1, lane: "right", x: 590, y: baseY + 26, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#38bdf8", labelTimer: 0 },
        { id: 7, polarity: 1, lane: "right", x: 490, y: baseY + 76, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#fde047", labelTimer: 0 },
        { id: 8, polarity: -1, lane: "right", x: 590, y: baseY + 126, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#38bdf8", labelTimer: 0 }
      ] : [
        { id: 1, polarity: 1, lane: "left", x: cx - 155, y: baseY - 24, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#fde047", labelTimer: 0 },
        { id: 2, polarity: -1, lane: "left", x: cx - 55, y: baseY + 26, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#38bdf8", labelTimer: 0 },
        { id: 3, polarity: 1, lane: "right", x: cx + 55, y: baseY + 26, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#fde047", labelTimer: 0 },
        { id: 4, polarity: -1, lane: "right", x: cx + 155, y: baseY - 24, size: 42, vx: 0, vy: 0, flash: 0, locked: false, label: "", labelColor: "#38bdf8", labelTimer: 0 }
      ];

      this.links = [];
      this.bridges = [];
      this.selectedIndex = -1;
      this.draggingBlock = null;
      this.matchedPairs.clear();
      this.bridgeStability = 1;
      this.bridgeJitter = 0;
      this.bridgeShockTimer = 0;
    }

    cycleSelection() {
      if (this.blocks.length === 0) return;
      this.selectedIndex = (this.selectedIndex + 1) % this.blocks.length;
      const b = this.blocks[this.selectedIndex];
      b.label = `SELECTED`;
      b.labelColor = b.polarity > 0 ? "#fde047" : "#38bdf8";
      b.labelTimer = 1.0;
    }

    switchSelectedPolarity() {
      if (this.selectedIndex < 0 || this.selectedIndex >= this.blocks.length) {
        this.cycleSelection();
      }
      const b = this.blocks[this.selectedIndex];
      if (b.locked) return false;
      b.polarity *= -1;
      b.label = b.polarity > 0 ? "POSITIVE +" : "NEGATIVE −";
      b.labelColor = b.polarity > 0 ? "#fde047" : "#38bdf8";
      b.labelTimer = 1.2;
      return true;
    }

    hoverAt(wx, wy) {
      this.hoverIndex = this.hitTest(wx, wy)?.index ?? -1;
    }

    nudgeSelected(dx, dy) {
      if (this.selectedIndex < 0 || this.selectedIndex >= this.blocks.length) {
        this.selectedIndex = 0;
      }
      const b = this.blocks[this.selectedIndex];
      if (b.locked) return;
      b.x += dx * 24;
      b.y += dy * 24;
      b.moveCount = (b.moveCount || 0) + 1;
      this._clampBlock(b);
    }

    hitTest(wx, wy) {
      for (let i = this.blocks.length - 1; i >= 0; i--) {
        const b = this.blocks[i];
        const half = b.size * 0.5 + 4;
        if (Math.abs(wx - b.x) <= half && Math.abs(wy - b.y) <= half) {
          return { block: b, index: i };
        }
      }
      return null;
    }

    startDrag(wx, wy) {
      const hit = this.hitTest(wx, wy);
      if (!hit || hit.block.locked) return false;
      this.selectedIndex = hit.index;
      this.draggingBlock = hit.block;
      this.dragOffsetX = hit.block.x - wx;
      this.dragOffsetY = hit.block.y - wy;
      return true;
    }

    /**
     * Return solid bounding rectangles for all completed bridges (used for collision).
     */
    getSolidBridges() {
      const solids = [];
      for (const br of this.bridges) {
        if (br.progress < 0.85) continue;
        const left = Math.min(br.a.x, br.b.x) - br.a.size * 0.5;
        const right = Math.max(br.a.x, br.b.x) + br.b.size * 0.5;
        solids.push({
          x: left,
          y: br.y - 11,
          w: right - left,
          h: 22,
          bridge: br
        });
      }
      return solids;
    }

    getSolidBlocks() {
      return this.blocks
        .filter((b) => !b.locked)
        .map((b) => ({
          x: b.x - b.size * 0.5,
          y: b.y - b.size * 0.5,
          w: b.size,
          h: b.size,
          block: b
        }));
    }

    moveDrag(wx, wy) {
      if (!this.draggingBlock) return false;
      this.draggingBlock.moveCount = (this.draggingBlock.moveCount || 0) + 1;
      this.draggingBlock.x = wx + this.dragOffsetX;
      this.draggingBlock.y = wy + this.dragOffsetY;
      this._clampBlock(this.draggingBlock);
      return true;
    }

    endDrag() {
      this.draggingBlock = null;
    }

    _clampBlock(b) {
      const cfg = NS.Config;
      const half = b.size * 0.5 + 8;
      const minX = cfg.PLAY_MARGIN_X + half;
      const maxX = cfg.WORLD_WIDTH - cfg.PLAY_MARGIN_X - half;
      const minY = cfg.PLAY_MIN_Y;
      const maxY = cfg.PLAY_MAX_Y;
      if (b.x < minX) b.x = minX;
      if (b.x > maxX) b.x = maxX;
      if (b.y < minY) b.y = minY;
      if (b.y > maxY) b.y = maxY;
    }

    update(dt) {
      this._previousPositions = new Map(this.blocks.map((b) => [b.id, { x: b.x, y: b.y }]));
      // Decay velocity & feedback timers
      for (const b of this.blocks) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.exp(-8 * dt);
        b.vy *= Math.exp(-8 * dt);
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3);
        if (b.labelTimer > 0) b.labelTimer = Math.max(0, b.labelTimer - dt);
        this._clampBlock(b);
      }

      // Animate existing locked bridges expanding into stable platforms
      if (this.bridgeShockTimer > 0) {
        this.bridgeShockTimer = Math.max(0, this.bridgeShockTimer - dt);
        if (this.bridgeShockTimer === 0) {
          this.bridgeStability = 1;
          this.bridgeJitter = 0;
        }
      }
      for (const br of this.bridges) {
        br.stability = this.bridgeStability;
        if (this.bridgeJitter > 0) {
          br.a.x += (Math.random() - 0.5) * this.bridgeJitter;
          br.b.x += (Math.random() - 0.5) * this.bridgeJitter;
        }
        if (br.progress < 1) {
          br.progress = Math.min(1, br.progress + dt * 2.6);
        }
        if (br.bannerTimer > 0) {
          br.bannerTimer = Math.max(0, br.bannerTimer - dt);
        }
        // Keep locked blocks aligned neatly at bridge ends
        const halfGap = 52;
        const targetAx = br.cx - halfGap * br.dir;
        const targetBx = br.cx + halfGap * br.dir;
        br.a.x += (targetAx - br.a.x) * Math.min(1, dt * 10);
        br.a.y += (br.y - br.a.y) * Math.min(1, dt * 10);
        br.b.x += (targetBx - br.b.x) * Math.min(1, dt * 10);
        br.b.y += (br.y - br.b.y) * Math.min(1, dt * 10);
      }

      // Opposite-polarity attraction/lock & same-polarity repulsion rules
      const newLinks = [];
      const currentMatches = new Set();

      for (let i = 0; i < this.blocks.length; i++) {
        for (let j = i + 1; j < this.blocks.length; j++) {
          const a = this.blocks[i];
          const b = this.blocks[j];
          if (a.locked && b.locked) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const nx = dx / dist;
          const ny = dy / dist;
          const key = `${a.id}-${b.id}`;

          if (a.polarity !== b.polarity) {
            // COMPATIBLE: lock into a stable bridge platform when within 92px
            if (!a.locked && !b.locked && dist < 92) {
              const cx = (a.x + b.x) * 0.5;
              const cy = (a.y + b.y) * 0.5;
              const dir = b.x >= a.x ? 1 : -1;

              a.locked = true;
              b.locked = true;
              a.vx = 0; a.vy = 0;
              b.vx = 0; b.vy = 0;
              a.flash = 1;
              b.flash = 1;
              a.label = "LOCKED";
              a.labelColor = "#5eead4";
              a.labelTimer = 1.4;
              b.label = "LOCKED";
              b.labelColor = "#5eead4";
              b.labelTimer = 1.4;

              if (this.draggingBlock === a || this.draggingBlock === b) {
                this.draggingBlock = null;
              }

              this.bridges.push({
                key,
                a,
                b,
                cx,
                y: cy,
                dir,
                progress: 0.05,
                bannerTimer: 2.2
              });

              newLinks.push({ a, b });
              currentMatches.add(key);

              if (!this.matchedPairs.has(key) && this.bus) {
                this.bus.emit("blocks:matched", { x: cx, y: cy });
              }
            }
          } else if (!a.locked && !b.locked) {
            // INCOMPATIBLE: repel apart within 72px so same-polarity blocks stay separate
            if (dist < 72) {
              const push = (72 - dist) * 18;
              if (this.draggingBlock !== a) {
                a.vx -= nx * push * dt * 12;
                a.vy -= ny * push * dt * 12;
              }
              if (this.draggingBlock !== b) {
                b.vx += nx * push * dt * 12;
                b.vy += ny * push * dt * 12;
              }
              if (a.labelTimer <= 0.1) {
                a.label = "REPELLED!";
                a.labelColor = "#fb7185";
                a.labelTimer = 0.85;
              }
            }
          }
        }
      }

      this.links = newLinks;
      this.matchedPairs = currentMatches;
    }

    applyBridgeShock(strength, duration) {
      this.bridgeStability = Math.max(0.35, 1 - strength);
      this.bridgeJitter = duration > 0 ? 2.8 : 0;
      this.bridgeShockTimer = duration;
    }

    resolveSolidCollisions(solids) {
      const half = (b) => b.size * 0.5;
      for (const b of this.blocks) {
        if (b.locked) continue;
        const previous = this._previousPositions.get(b.id) || { x: b.x, y: b.y };
        for (const solid of solids) {
          const left = b.x - half(b);
          const right = b.x + half(b);
          const top = b.y - half(b);
          const bottom = b.y + half(b);
          if (right <= solid.x || left >= solid.x + solid.w || bottom <= solid.y || top >= solid.y + solid.h) continue;

          const prev = previous;
          const previousBottom = prev.y + half(b);
          const previousTop = prev.y - half(b);
          const previousRight = prev.x + half(b);
          const previousLeft = prev.x - half(b);

          if (b.vy >= 0 && previousBottom <= solid.y + 2) {
            b.y = solid.y - half(b);
            b.vy = 0;
          } else if (b.vy < 0 && previousTop >= solid.y + solid.h - 2) {
            b.y = solid.y + solid.h + half(b);
            b.vy = 0;
          } else if (b.vx > 0 && previousRight <= solid.x + 2) {
            b.x = solid.x - half(b);
            b.vx = 0;
          } else if (b.vx < 0 && previousLeft >= solid.x + solid.w - 2) {
            b.x = solid.x + solid.w + half(b);
            b.vx = 0;
          }
        }
      }
    }

    render(ctx, timeSec) {
      ctx.save();

      // Completed & expanding stable bridge platforms between locked blocks
      for (const br of this.bridges) {
        const halfSpan = 52 * br.progress;
        const leftX = br.cx - halfSpan;
        const w = halfSpan * 2;
        const y = br.y;

        ctx.save();
        // Under-bridge glowing teal energy cushion
        const glowGrad = ctx.createLinearGradient(0, y - 14, 0, y + 18);
        glowGrad.addColorStop(0, "rgba(94, 234, 212, 0)");
        glowGrad.addColorStop(0.5, "rgba(94, 234, 212, 0.34)");
        glowGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = glowGrad;
        ctx.fillRect(leftX, y - 14, w, 32);

        // Solid steel bridge deck
        ctx.fillStyle = "#162a3e";
        ctx.strokeStyle = "#5eead4";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(leftX, y - 9, w, 18, 4);
        ctx.fill();
        ctx.stroke();

        // Bright top walkway strip with animated energy scanline
        ctx.fillStyle = "rgba(240, 253, 250, 0.72)";
        ctx.fillRect(leftX + 4, y - 7, Math.max(0, w - 8), 3);

        if (br.progress >= 0.99) {
          const scanX = leftX + ((timeSec * 85) % Math.max(10, w - 16));
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx.fillRect(scanX, y - 8, 12, 4);

          // Small completed bridge status badge
          ctx.fillStyle = "rgba(9, 22, 34, 0.86)";
          ctx.strokeStyle = "rgba(94, 234, 212, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(br.cx - 46, y - 34, 92, 18, 9);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#5eead4";
          ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("BRIDGE LOCKED", br.cx, y - 25);
        }
        ctx.restore();
      }

      // Glowing energy links between matched opposite-polarity blocks
      for (const link of this.links) {
        const { a, b } = link;
        ctx.save();
        ctx.strokeStyle = "rgba(94, 234, 212, 0.45)";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = "#f0fdfa";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -timeSec * 48;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Render each polarity block
      for (let i = 0; i < this.blocks.length; i++) {
        const b = this.blocks[i];
        const isPos = b.polarity > 0;
        const isSelected = i === this.selectedIndex;
        const isHovered = i === this.hoverIndex;
        const half = b.size * 0.5;

        ctx.save();
        ctx.translate(b.x, b.y);

        const glow = ctx.createRadialGradient(0, 0, half * 0.25, 0, 0, half * 1.65);
        glow.addColorStop(0, isPos ? "rgba(253,224,71,0.42)" : "rgba(56,189,248,0.42)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, half * 1.65, 0, Math.PI * 2);
        ctx.fill();

        if (isHovered) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([3, 4]);
          ctx.strokeRect(-half - 10, -half - 10, b.size + 20, b.size + 20);
          ctx.setLineDash([]);
        }

        // Selection dashed bracket ring
        if (isSelected) {
          ctx.strokeStyle = "#f8fafc";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(-half - 6, -half - 6, b.size + 12, b.size + 12);
          ctx.setLineDash([]);
        }

        // Outer polarity aura
        const aura = ctx.createRadialGradient(0, 0, half * 0.3, 0, 0, half * 1.55);
        aura.addColorStop(0, isPos ? "rgba(251, 191, 36, 0.38)" : "rgba(56, 189, 248, 0.38)");
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, half * 1.55, 0, Math.PI * 2);
        ctx.fill();

        // Rounded metallic block body
        const grad = ctx.createLinearGradient(-half, -half, half, half);
        if (isPos) {
          grad.addColorStop(0, "#fde047");
          grad.addColorStop(0.55, "#d97706");
          grad.addColorStop(1, "#78350f");
        } else {
          grad.addColorStop(0, "#7dd3fc");
          grad.addColorStop(0.55, "#0284c7");
          grad.addColorStop(1, "#0c4a6e");
        }
        ctx.fillStyle = grad;
        ctx.strokeStyle = b.flash > 0.1 ? "#5eead4" : isPos ? "#fef08a" : "#e0f2fe";
        ctx.lineWidth = b.flash > 0.1 ? 3 : 2;
        ctx.beginPath();
        ctx.roundRect(-half, -half, b.size, b.size, 9);
        ctx.fill();
        ctx.stroke();

        // Clear + / - polarity glyph
        ctx.fillStyle = "#081421";
        ctx.font = "900 22px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isPos ? "+" : "−", 0, 1);

        // Floating match / repel / selection feedback
        if (b.labelTimer > 0) {
          ctx.globalAlpha = Math.min(1, b.labelTimer / 0.25);
          ctx.font = "800 10.5px system-ui, sans-serif";
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(8, 16, 26, 0.9)";
          ctx.strokeText(b.label, 0, -half - 12);
          ctx.fillStyle = b.labelColor;
          ctx.fillText(b.label, 0, -half - 12);
        }

        ctx.restore();
      }

      ctx.restore();
    }
  }

  NS.PolarityBlocks = PolarityBlocks;
})(window);
