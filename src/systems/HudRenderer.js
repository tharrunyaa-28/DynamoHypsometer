/**
 * @fileoverview Diegetic brass canvas instruments flanking the playfield:
 *  - Left rail:  Live Altimeter (m), Barometric Pressure (kPa), Dynamo Charge ring
 *  - Right rail: Hypsometer Thermometer Tube with dynamic Boiling-Point Sweet Spot
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  const HudRenderer = {
    render(ctx, player, altitudeM, worldW, worldH, timeSec) {
      const margin = NS.Config.PLAY_MARGIN_X;
      this._renderAltimeter(ctx, margin * 0.5, worldH * 0.5, altitudeM, player.dynamoCharge);
      this._renderThermometer(ctx, worldW - margin * 0.5, worldH * 0.5, player, altitudeM, timeSec);
    },

    _renderAltimeter(ctx, cx, cy, altitudeM, dynamoCharge) {
      const barH = 380;
      const top = cy - barH * 0.5;
      const pKpa = NS.HypsometerModel.pressureAtAltitude(altitudeM);

      ctx.save();
      // Bolted industrial steel housing plate
      const plateGrad = ctx.createLinearGradient(cx - 26, 0, cx + 26, 0);
      plateGrad.addColorStop(0, "rgba(15, 29, 44, 0.92)");
      plateGrad.addColorStop(0.5, "rgba(24, 46, 68, 0.9)");
      plateGrad.addColorStop(1, "rgba(11, 22, 34, 0.92)");
      ctx.fillStyle = plateGrad;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(cx - 25, top - 30, 50, barH + 112, 16);
      ctx.fill();
      ctx.stroke();

      // Corner brass rivets
      ctx.fillStyle = "#eab252";
      [
        [cx - 18, top - 23],
        [cx + 18, top - 23],
        [cx - 18, top + barH + 74],
        [cx + 18, top + barH + 74]
      ].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Altimeter label
      ctx.fillStyle = "#fde68a";
      ctx.font = "800 9.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HEAD", cx, top - 11);

      // Vertical barometric track
      const nextStep = Math.ceil((altitudeM + 1) / 250) * 250;
      const prevStep = nextStep - 250;
      const progress = Math.max(0, Math.min(1, (altitudeM - prevStep) / 250));

      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.beginPath();
      ctx.roundRect(cx - 5, top + 6, 10, barH - 22, 5);
      ctx.fill();

      const fillH = (barH - 22) * progress;
      const fillGrad = ctx.createLinearGradient(0, top + barH - 16, 0, top + 6);
      fillGrad.addColorStop(0, "#38bdf8");
      fillGrad.addColorStop(1, "#5eead4");
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 5, top + barH - 16 - fillH, 10, Math.max(4, fillH), 5);
      ctx.fill();

      // Tick marks along scale
      ctx.strokeStyle = "rgba(255, 240, 190, 0.38)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 10; i++) {
        const ty = top + 6 + ((barH - 22) * i) / 10;
        const len = i % 5 === 0 ? 10 : 5;
        ctx.beginPath();
        ctx.moveTo(cx + 8, ty);
        ctx.lineTo(cx + 8 + len, ty);
        ctx.stroke();
      }

      // Live pressure readout (kPa)
      ctx.fillStyle = "#bae6fd";
      ctx.font = "700 9.5px ui-monospace, Consolas, monospace";
      ctx.fillText(`${pKpa.toFixed(0)}kPa`, cx, top + barH + 6);

      // Circular Dynamo Charge Gauge at bottom of rail
      const dy = top + barH + 46;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, dy, 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = dynamoCharge > 0.7 ? "#5eead4" : "#38bdf8";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, dy, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dynamoCharge);
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "700 8px system-ui, sans-serif";
      ctx.fillText("DYN", cx, dy + 3);

      ctx.restore();
    },

    _renderThermometer(ctx, cx, cy, player, altitudeM, timeSec) {
      const tubeH = 380;
      const tubeW = 14;
      const top = cy - tubeH * 0.5;
      const bot = top + tubeH;

      const band = NS.HypsometerModel.sweetSpotBand(altitudeM);
      const normTemp = NS.HypsometerModel.normalizeTemp(player.tempC);
      const normLow = NS.HypsometerModel.normalizeTemp(band.lowC);
      const normHigh = NS.HypsometerModel.normalizeTemp(band.highC);
      const normCrit = NS.HypsometerModel.normalizeTemp(band.criticalC);

      ctx.save();
      // Bolted industrial steel housing plate
      const plateGrad = ctx.createLinearGradient(cx - 26, 0, cx + 26, 0);
      plateGrad.addColorStop(0, "rgba(15, 29, 44, 0.92)");
      plateGrad.addColorStop(0.5, "rgba(24, 46, 68, 0.9)");
      plateGrad.addColorStop(1, "rgba(11, 22, 34, 0.92)");
      ctx.fillStyle = plateGrad;
      ctx.strokeStyle = player.overheating
        ? "rgba(251, 113, 133, 0.95)"
        : player.inSweetSpot
        ? "rgba(45, 212, 191, 0.95)"
        : "rgba(251, 191, 36, 0.72)";
      ctx.lineWidth = player.inSweetSpot || player.overheating ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.roundRect(cx - 25, top - 30, 50, tubeH + 112, 16);
      ctx.fill();
      ctx.stroke();

      // Corner brass rivets
      ctx.fillStyle = "#eab252";
      [
        [cx - 18, top - 23],
        [cx + 18, top - 23],
        [cx - 18, top + tubeH + 74],
        [cx + 18, top + tubeH + 74]
      ].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Label
      ctx.fillStyle = "#fde68a";
      ctx.font = "800 9.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BOIL", cx, top - 11);

      // Glass tube track
      ctx.fillStyle = "#091523";
      ctx.beginPath();
      ctx.roundRect(cx - tubeW * 0.5, top + 6, tubeW, tubeH - 12, 7);
      ctx.fill();

      const usableH = tubeH - 18;
      const yFromNorm = (n) => bot - 9 - n * usableH;

      // Redline overheat zone above critical temperature
      const critY = yFromNorm(normCrit);
      ctx.fillStyle = "rgba(248, 113, 113, 0.28)";
      ctx.fillRect(cx - tubeW * 0.5, top + 6, tubeW, Math.max(0, critY - (top + 6)));

      // Moving Boiling-Point Sweet Spot band!
      const bandTopY = yFromNorm(normHigh);
      const bandBotY = yFromNorm(normLow);
      const bandH = Math.max(8, bandBotY - bandTopY);
      const sweetPulse = player.inSweetSpot ? 0.55 + 0.35 * Math.sin(timeSec * 14) : 0.28;
      ctx.fillStyle = `rgba(94, 234, 212, ${sweetPulse})`;
      ctx.fillRect(cx - tubeW * 0.5 - 5, bandTopY, tubeW + 10, bandH);
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(cx - tubeW * 0.5 - 5, bandTopY, tubeW + 10, bandH);

      // Mercury / steam fluid fill
      const fluidY = yFromNorm(normTemp);
      const fluidGrad = ctx.createLinearGradient(0, bot, 0, top);
      fluidGrad.addColorStop(0, "#d94e2a");
      fluidGrad.addColorStop(0.6, player.inSweetSpot ? "#5eead4" : "#f59e0b");
      fluidGrad.addColorStop(1, player.overheating ? "#ef4444" : "#fef08a");
      ctx.fillStyle = fluidGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 4, fluidY, 8, Math.max(6, bot - 8 - fluidY), 4);
      ctx.fill();

      // Thermometer bulb at base
      const bulbY = bot + 22;
      ctx.fillStyle = "#091523";
      ctx.strokeStyle = "#f9db88";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, bulbY, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = player.overheating ? "#ef4444" : player.inSweetSpot ? "#5eead4" : "#f59e0b";
      ctx.beginPath();
      ctx.arc(cx, bulbY, 11.5, 0, Math.PI * 2);
      ctx.fill();

      // Temperature numeric readout & dynamic boiling point readout
      ctx.fillStyle = "#fff8dc";
      ctx.font = "800 10px ui-monospace, Consolas, monospace";
      ctx.fillText(`${Math.round(player.tempC)}°`, cx, bulbY + 3.5);

      ctx.fillStyle = "#5eead4";
      ctx.font = "700 9px ui-monospace, Consolas, monospace";
      ctx.fillText(`Tb ${band.boilingC.toFixed(0)}°`, cx, bulbY + 32);

      // Tiny "VENT" prompt pill when player hits sweet spot!
      if (player.inSweetSpot) {
        ctx.fillStyle = "rgba(94, 234, 212, 0.95)";
        ctx.font = "800 9px system-ui, sans-serif";
        ctx.fillText("VENT!", cx, bulbY + 46);
      }

      ctx.restore();
    }
  };

  NS.HudRenderer = HudRenderer;
})(window);
