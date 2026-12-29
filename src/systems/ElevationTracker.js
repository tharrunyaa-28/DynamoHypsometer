/**
 * @fileoverview Hypsometer-inspired vertical elevation measurement system.
 * Tracks vertical distances (ΔH) between completed polarity-block bridge
 * platforms, computes corresponding boiling-point shifts (ΔTb), renders
 * animated plumb lines & measurement ticks, and tracks path completion progress.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class ElevationTracker {
    constructor() {
      this.reset();
    }

    reset() {
      this.steps = []; // { fromX, fromY, toX, toY, deltaM, deltaTb, progress }
      this.totalElevationM = 0;
      this.requiredBridges = 2;
      this.requiredTubeReadings = 2;
      this.levelNumber = 1;
      this.laneRequired = 1;
      this.laneCounts = { left: 0, right: 0 };
      this.bridgeCount = 0;
      this.tubeReadings = 0;
      this.completed = false;
      this.bannerText = "";
      this.bannerTimer = 0;
    }

    configureLevel(levelNumber) {
      this.reset();
      this.levelNumber = levelNumber;
      if (levelNumber === 2) {
        this.requiredBridges = 4;
        this.requiredTubeReadings = 2;
        this.laneRequired = 2;
      }
    }

    recordTubeReading(pressureKpa, boilingC) {
      if (this.tubeReadings >= this.requiredTubeReadings) {
        return { recorded: false, pathCompleted: this.completed };
      }

      this.tubeReadings += 1;
      this.bannerText = `PRESSURE LOCKED · ${pressureKpa.toFixed(1)} kPa`;
      this.bannerTimer = 2.1;
      const lanesComplete = this.levelNumber === 1 ||
        (this.laneCounts.left >= this.laneRequired && this.laneCounts.right >= this.laneRequired);
      const pathCompleted = this.bridgeCount >= this.requiredBridges &&
        lanesComplete && this.tubeReadings >= this.requiredTubeReadings;

      if (pathCompleted) {
        this.completed = true;
        this.bannerText = `VERTICAL PATH COMPLETE · ${this.totalElevationM} m`;
      }

      return { recorded: true, pathCompleted, pressureKpa, boilingC };
    }

    /**
     * Record a newly locked bridge platform and measure vertical distance from
     * the previous bridge (or base datum).
     * @param {Array} bridges Current list of bridges from PolarityBlocks
     * @returns {{ measured: boolean, deltaM: number, completed: boolean }}
     */
    recordBridges(bridges) {
      if (bridges.length <= this.bridgeCount) {
        return { measured: false, deltaM: 0, completed: this.completed };
      }

      const prevCount = this.bridgeCount;
      this.bridgeCount = bridges.length;
      const latest = bridges[bridges.length - 1];
      const lane = latest.cx < NS.Config.WORLD_WIDTH * 0.5 ? "left" : "right";
      if (this.levelNumber === 2) this.laneCounts[lane] += 1;

      if (prevCount === 0) {
        this.bannerText = "DATUM SET · BUILD NEXT BRIDGE";
        this.bannerTimer = 2.0;
        return { measured: false, deltaM: 0, completed: false };
      }

      const prev = bridges[bridges.length - 2];
      // Convert vertical pixel gap into scaled hypsometric elevation meters
      const dy = Math.abs(latest.y - prev.y);
      const deltaM = Math.max(12, Math.round(dy * 0.85));
      const deltaTb = -(deltaM * 0.0033);
      this.totalElevationM += deltaM;

      this.steps.push({
        fromX: prev.cx,
        fromY: prev.y,
        toX: latest.cx,
        toY: latest.y,
        deltaM,
        deltaTb,
        progress: 0
      });

      const justCompleted = !this.completed &&
        this.bridgeCount >= this.requiredBridges &&
        (this.levelNumber === 1 ||
          (this.laneCounts.left >= this.laneRequired && this.laneCounts.right >= this.laneRequired)) &&
        this.tubeReadings >= this.requiredTubeReadings;
      if (justCompleted) {
        this.completed = true;
        this.bannerText = `PATH COMPLETE · ΔH ${this.totalElevationM} m`;
      } else {
        this.bannerText = `MEASURED · ΔH ${deltaM} m`;
      }
      this.bannerTimer = 2.6;

      return { measured: true, deltaM, completed: justCompleted };
    }

    update(dt) {
      if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      for (const s of this.steps) {
        if (s.progress < 1) {
          s.progress = Math.min(1, s.progress + dt * 2.2);
        }
      }
    }

    render(ctx, timeSec) {
      ctx.save();

      // 1. Render animated vertical hypsometer measurement lines between bridges
      for (const s of this.steps) {
        const curX = s.fromX + (s.toX - s.fromX) * s.progress;
        const curY = s.fromY + (s.toY - s.fromY) * s.progress;
        const midX = (s.fromX + s.toX) * 0.5;
        const midY = (s.fromY + s.toY) * 0.5;

        // Vertical brass plumb line with glowing dash
        ctx.strokeStyle = "rgba(253, 224, 71, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -timeSec * 28;
        ctx.beginPath();
        ctx.moveTo(s.fromX, s.fromY);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Measurement readout badge at midpoint
        if (s.progress > 0.6) {
          ctx.fillStyle = "rgba(9, 20, 32, 0.9)";
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(midX - 58, midY - 16, 116, 32, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#fef08a";
          ctx.font = "800 10.5px ui-monospace, Consolas, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`ΔH ${s.deltaM} m`, midX, midY - 5);

          ctx.fillStyle = "#5eead4";
          ctx.font = "700 8.5px ui-monospace, Consolas, monospace";
          ctx.fillText(`ΔTb ${s.deltaTb.toFixed(2)}°C`, midX, midY + 8);
        }
      }

      // 2. Compact vertical survey progress pill (top-left inside play lane)
      const px = NS.Config.PLAY_MARGIN_X + 16;
      const py = 74;
      const completedSteps = this.bridgeCount + this.tubeReadings;
      const requiredSteps = this.requiredBridges + this.requiredTubeReadings;
      const pct = Math.min(1, completedSteps / requiredSteps);

      ctx.fillStyle = "rgba(9, 20, 32, 0.82)";
      ctx.strokeStyle = this.completed ? "rgba(74, 222, 128, 0.85)" : "rgba(251, 191, 36, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(px, py, 168, 38, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.completed ? "#86efac" : "#fde68a";
      ctx.font = "800 7.6px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        this.completed
          ? "VERTICAL PATH COMPLETE"
          : `PATH ${this.bridgeCount}/${this.requiredBridges} BRIDGE · ${this.tubeReadings}/${this.requiredTubeReadings} TUBE`,
        px + 10,
        py + 13
      );

      // Progress track
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.roundRect(px + 10, py + 22, 148, 7, 3.5);
      ctx.fill();

      ctx.fillStyle = this.completed ? "#4ade80" : "#2dd4bf";
      ctx.beginPath();
      ctx.roundRect(px + 10, py + 22, Math.max(4, 148 * pct), 7, 3.5);
      ctx.fill();

      // 3. Transient banner when a measurement step completes
      if (this.bannerTimer > 0) {
        const a = Math.min(1, this.bannerTimer / 0.35);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = "800 13.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(8, 16, 26, 0.92)";
        ctx.strokeText(this.bannerText, NS.Config.WORLD_WIDTH * 0.5, 134);
        ctx.fillStyle = this.completed ? "#86efac" : "#fde047";
        ctx.fillText(this.bannerText, NS.Config.WORLD_WIDTH * 0.5, 134);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  NS.ElevationTracker = ElevationTracker;
})(window);
