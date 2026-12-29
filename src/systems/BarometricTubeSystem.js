/**
 * @fileoverview Arcade barometric tube activity linked to boiling-point readings.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class BarometricTubeSystem {
    constructor() {
      this.reset();
    }

    reset() {
      this.tubes = [
        { x: 176, y: 190, h: 168, label: "LOW", calibrated: false, level: 0.34, pulse: 0 },
        { x: 380, y: 190, h: 168, label: "MID", calibrated: false, level: 0.34, pulse: 0 },
        { x: 584, y: 190, h: 168, label: "HIGH", calibrated: false, level: 0.34, pulse: 0 }
      ];
      this.activeIndex = -1;
      this.cooldown = 0;
      this.feedbackText = "";
      this.feedbackTimer = 0;
      this.feedbackColor = "#fde047";
    }

    update(dt, player, altitudeM) {
      const pressure = NS.HypsometerModel.pressureAtAltitude(altitudeM);
      const pressureLevel = Math.max(0.18, Math.min(0.92, pressure / 101.325));
      const heatLevel = Math.max(0.1, Math.min(0.92, (player.tempC - 58) / 54));

      for (let i = 0; i < this.tubes.length; i++) {
        const tube = this.tubes[i];
        tube.level += ((tube.calibrated ? pressureLevel : heatLevel) - tube.level) * Math.min(1, dt * 2.8);
        tube.pulse = Math.max(0, tube.pulse - dt * 2.8);
      }

      this.cooldown = Math.max(0, this.cooldown - dt);
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    }

    hitTest(wx, wy) {
      for (let i = 0; i < this.tubes.length; i++) {
        const tube = this.tubes[i];
        if (wx >= tube.x - 34 && wx <= tube.x + 34 && wy >= tube.y - 18 && wy <= tube.y + tube.h + 18) {
          return i;
        }
      }
      return -1;
    }

    activate(index, player, altitudeM) {
      if (this.cooldown > 0) return { activated: false, calibrated: false };
      const tube = this.tubes[index];
      if (!tube) return { activated: false, calibrated: false };

      this.activeIndex = index;
      tube.pulse = 1;
      this.cooldown = 0.32;

      if (tube.calibrated) {
        this.feedbackText = "READING ALREADY LOCKED";
        this.feedbackColor = "#bae6fd";
        this.feedbackTimer = 1.35;
        return { activated: true, calibrated: false, duplicate: true };
      }

      if (!player.inSweetSpot) {
        this.feedbackText = "HEAT WATER TO BOILING POINT";
        this.feedbackColor = "#fb923c";
        this.feedbackTimer = 1.55;
        return { activated: true, calibrated: false };
      }

      tube.calibrated = true;
      tube.level = Math.max(0.18, Math.min(0.92, NS.HypsometerModel.pressureAtAltitude(altitudeM) / 101.325));
      this.feedbackText = `${tube.label} TUBE · PRESSURE LOCKED`;
      this.feedbackColor = "#5eead4";
      this.feedbackTimer = 1.75;
      return {
        activated: true,
        calibrated: true,
        pressureKpa: NS.HypsometerModel.pressureAtAltitude(altitudeM),
        boilingC: NS.HypsometerModel.boilingPointAtAltitude(altitudeM)
      };
    }

    render(ctx, timeSec, altitudeM) {
      const pressure = NS.HypsometerModel.pressureAtAltitude(altitudeM);
      const boilingC = NS.HypsometerModel.boilingPointAtAltitude(altitudeM);

      ctx.save();
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";

      for (let i = 0; i < this.tubes.length; i++) {
        const tube = this.tubes[i];
        const pulse = 0.5 + tube.pulse * 0.5;
        const liquidH = tube.h * tube.level;
        const liquidY = tube.y + tube.h - liquidH;

        ctx.fillStyle = "rgba(8, 20, 34, 0.88)";
        ctx.strokeStyle = tube.calibrated ? "#5eead4" : i === this.activeIndex ? "#fde047" : "rgba(186, 230, 253, 0.72)";
        ctx.lineWidth = tube.calibrated ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.roundRect(tube.x - 24, tube.y - 12, 48, tube.h + 24, 22);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(tube.x - 17, tube.y, 34, tube.h, 15);
        ctx.clip();

        const water = ctx.createLinearGradient(0, liquidY, 0, tube.y + tube.h);
        water.addColorStop(0, tube.calibrated ? "#99f6e4" : "#7dd3fc");
        water.addColorStop(1, tube.calibrated ? "#14b8a6" : "#0369a1");
        ctx.fillStyle = water;
        const wave = Math.sin(timeSec * (tube.calibrated ? 5 : 3) + i * 1.7) * 3;
        ctx.beginPath();
        ctx.moveTo(tube.x - 18, liquidY + wave);
        ctx.quadraticCurveTo(tube.x - 6, liquidY - wave, tube.x + 6, liquidY + wave);
        ctx.quadraticCurveTo(tube.x + 14, liquidY - wave, tube.x + 18, liquidY + wave);
        ctx.lineTo(tube.x + 18, tube.y + tube.h);
        ctx.lineTo(tube.x - 18, tube.y + tube.h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = tube.calibrated ? "#99f6e4" : "#e0f2fe";
        ctx.fillText(tube.label, tube.x, tube.y - 25);
        ctx.font = "700 8px ui-monospace, Consolas, monospace";
        ctx.fillText(tube.calibrated ? "LOCKED" : "ACTIVATE", tube.x, tube.y + tube.h + 23);
        ctx.font = "800 9px system-ui, sans-serif";
      }

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 10px ui-monospace, Consolas, monospace";
      ctx.fillText(`${pressure.toFixed(1)} kPa  ·  Tb ${boilingC.toFixed(1)}°C`, 380, 174);

      if (this.feedbackTimer > 0) {
        ctx.globalAlpha = Math.min(1, this.feedbackTimer * 2);
        ctx.fillStyle = this.feedbackColor;
        ctx.font = "800 12px system-ui, sans-serif";
        ctx.fillText(this.feedbackText, 380, 382);
      }

      ctx.restore();
    }
  }

  NS.BarometricTubeSystem = BarometricTubeSystem;
})(window);
