import { GAME_CONFIG } from "../config.js";

const { palette } = GAME_CONFIG.environment;

function formatElevation(value) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} m`;
}

export class Hypsometer {
  constructor({
    coil,
    datumY,
    metersPerWorldUnit,
    points,
    sourceId,
    targetId,
    energyCost,
    scanDuration,
    canMeasure = () => true,
    panel = { x: 408, y: 226, width: 464, height: 88 },
    scanLine = { xStart: 342, xEnd: 900, yStart: 252, yEnd: 458 },
  }) {
    if (!coil || typeof coil.consume !== "function") {
      throw new TypeError("Hypsometer requires a coil that can consume energy.");
    }
    if (!Number.isFinite(datumY) || !Number.isFinite(metersPerWorldUnit)) {
      throw new TypeError("Hypsometer datum and world-unit scale must be finite.");
    }
    if (metersPerWorldUnit <= 0 || !Number.isFinite(energyCost) || energyCost <= 0) {
      throw new RangeError("Hypsometer scale and energy cost must be positive.");
    }
    if (!Number.isFinite(scanDuration) || scanDuration <= 0) {
      throw new RangeError("Hypsometer scan duration must be positive.");
    }
    if (!Array.isArray(points) || points.length < 2) {
      throw new TypeError("Hypsometer requires at least two elevation points.");
    }
    if (typeof canMeasure !== "function") {
      throw new TypeError("Hypsometer measurement gate must be a function.");
    }
    if (
      !panel ||
      !["x", "y", "width", "height"].every((key) => Number.isFinite(panel[key])) ||
      panel.width <= 0 ||
      panel.height <= 0 ||
      !scanLine ||
      !["xStart", "xEnd", "yStart", "yEnd"].every((key) =>
        Number.isFinite(scanLine[key]),
      )
    ) {
      throw new TypeError("Hypsometer display geometry must be finite and positive.");
    }

    this.elevations = new Map();
    for (const point of points) {
      if (
        !point ||
        typeof point.id !== "string" ||
        point.id.length === 0 ||
        typeof point.label !== "string" ||
        !Number.isFinite(point.worldY) ||
        this.elevations.has(point.id)
      ) {
        throw new TypeError("Hypsometer points require unique IDs, labels, and finite world elevations.");
      }
      this.elevations.set(point.id, { ...point });
    }
    if (!this.elevations.has(sourceId) || !this.elevations.has(targetId) || sourceId === targetId) {
      throw new RangeError("Hypsometer source and target must be distinct known elevation points.");
    }

    this.coil = coil;
    this.datumY = datumY;
    this.metersPerWorldUnit = metersPerWorldUnit;
    this.sourceId = sourceId;
    this.targetId = targetId;
    this.energyCost = energyCost;
    this.scanDuration = scanDuration;
    this.canMeasure = canMeasure;
    this.panel = { ...panel };
    this.scanLine = { ...scanLine };
    this.results = [];
    this.reset();
  }

  reset() {
    this.results.length = 0;
    this.activeMeasurement = null;
    this.progress = 0;
    this.status = "IDLE";
    this.feedback = "";
  }

  calculateElevation(pointId) {
    const point = this.elevations.get(pointId);
    if (!point) {
      throw new RangeError(`Unknown elevation point: ${pointId}`);
    }
    return this.calculateElevationAtWorldY(point.worldY);
  }

  calculateElevationAtWorldY(worldY) {
    if (!Number.isFinite(worldY)) {
      throw new TypeError("Hypsometer world elevation must be finite.");
    }
    return (this.datumY - worldY) * this.metersPerWorldUnit;
  }

  calculateDifference(sourceId, targetId) {
    return this.calculateElevation(targetId) - this.calculateElevation(sourceId);
  }

  startMeasurement(sourceId = this.sourceId, targetId = this.targetId) {
    if (this.activeMeasurement) {
      this.status = "BUSY";
      this.feedback = "A measurement is already in progress.";
      return false;
    }
    if (
      !this.elevations.has(sourceId) ||
      !this.elevations.has(targetId) ||
      sourceId === targetId
    ) {
      this.status = "INVALID";
      this.feedback = "Select two distinct, known elevation points.";
      return false;
    }
    if (!this.canMeasure()) {
      this.status = "UNSAFE MACHINE";
      this.feedback = "Wait for a safe machine window before measuring.";
      return false;
    }
    if (!this.coil.consume(this.energyCost)) {
      this.status = "INSUFFICIENT ENERGY";
      this.feedback = "Charge the coil before measuring.";
      return false;
    }

    this.activeMeasurement = {
      sourceId,
      targetId,
      sourceElevation: this.calculateElevation(sourceId),
      targetElevation: this.calculateElevation(targetId),
      difference: this.calculateDifference(sourceId, targetId),
    };
    this.progress = 0;
    this.status = "SCANNING";
    this.feedback = "";
    return true;
  }

  interruptMeasurement() {
    if (!this.activeMeasurement) {
      return false;
    }
    this.activeMeasurement = null;
    this.progress = 0;
    this.status = "INTERRUPTED";
    this.feedback = "Torque interrupted the scan. Retry during a safe window.";
    return true;
  }

  update(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Hypsometer deltaTime must be a non-negative finite number.");
    }
    if (!this.activeMeasurement) {
      return;
    }

    this.progress = Math.min(1, this.progress + deltaTime / this.scanDuration);
    if (this.progress < 1) {
      return;
    }

    const measurement = this.activeMeasurement;
    const result = Object.freeze({
      sourceId: measurement.sourceId,
      targetId: measurement.targetId,
      sourceElevationMeters: measurement.sourceElevation,
      targetElevationMeters: measurement.targetElevation,
      differenceMeters: measurement.difference,
    });
    this.results.push(result);
    this.activeMeasurement = null;
    this.status = "COMPLETE";
    this.feedback = "Elevation difference recorded.";
  }

  hasSuccessfulMeasurement(sourceId, targetId) {
    return this.getSuccessfulMeasurement(sourceId, targetId) !== null;
  }

  getSuccessfulMeasurement(sourceId, targetId) {
    return this.results.find(
      (result) => result.sourceId === sourceId && result.targetId === targetId,
    ) ?? null;
  }

  render(draw) {
    const source = this.elevations.get(this.sourceId);
    const target = this.elevations.get(this.targetId);
    const sourceElevation = this.calculateElevation(this.sourceId);
    const targetElevation = this.calculateElevation(this.targetId);
    const difference =
      this.activeMeasurement?.difference ??
      this.results.at(-1)?.differenceMeters ??
      this.calculateDifference(this.sourceId, this.targetId);
    const { panel } = this;
    const compact = panel.width < 300;

    draw.rectangle(panel.x, panel.y, panel.width, panel.height, {
      fill: palette.deepCharcoal,
      stroke: this.status === "SCANNING" ? palette.electricBlue : palette.steel,
      lineWidth: 2,
    });
    draw.text("HYPSOMETER / ELEVATION SCAN", panel.x + 14, panel.y + 18, {
      color: palette.steelLight,
      font: compact ? "7px monospace" : "10px monospace",
    });
    draw.text(
      `${source.label}: ${formatElevation(sourceElevation)}   >   ${target.label}: ${formatElevation(targetElevation)}`,
      panel.x + panel.width / 2,
      panel.y + 38,
      {
        color: palette.steelLight,
        font: compact ? "6px monospace" : "9px monospace",
        align: "center",
      },
    );
    draw.rectangle(panel.x + 14, panel.y + 50, panel.width - 28, 5, {
      fill: palette.steelDark,
    });
    draw.rectangle(
      panel.x + 14,
      panel.y + 50,
      (panel.width - 28) * this.progress,
      5,
      { fill: palette.electricBlue },
    );
    const status =
      this.status === "SCANNING"
        ? `SCANNING ${Math.floor(this.progress * 100)}%`
        : this.status === "INSUFFICIENT ENERGY" ||
            this.status === "INVALID" ||
            this.status === "BUSY" ||
            this.status === "UNSAFE MACHINE" ||
            this.status === "INTERRUPTED"
          ? this.status
          : `ΔH ${formatElevation(difference)}`;
    draw.text(status, panel.x + panel.width / 2, panel.y + 74, {
      color:
        this.status === "INSUFFICIENT ENERGY" ||
        this.status === "INVALID" ||
        this.status === "UNSAFE MACHINE" ||
        this.status === "INTERRUPTED"
          ? palette.warningRed
          : this.status === "SCANNING"
            ? palette.electricBlue
            : palette.energyOrange,
      font: compact ? "7px monospace" : "10px monospace",
      align: "center",
    });

    if (this.activeMeasurement) {
      const scanX =
        this.scanLine.xStart +
        (this.scanLine.xEnd - this.scanLine.xStart) * this.progress;
      const pulse = 0.55 + (Math.sin(this.progress * Math.PI * 12) + 1) * 0.2;
      draw.line(scanX, this.scanLine.yStart, scanX, this.scanLine.yEnd, {
        color: `rgba(39, 185, 232, ${pulse * 0.4})`,
        lineWidth: 8,
      });
      draw.line(scanX, this.scanLine.yStart, scanX, this.scanLine.yEnd, {
        color: palette.electricBlue,
        lineWidth: 2,
      });
      draw.line(scanX - 5, this.scanLine.yStart, scanX + 5, this.scanLine.yStart, {
        color: palette.steelLight,
        lineWidth: 2,
      });
      draw.line(scanX - 5, this.scanLine.yEnd, scanX + 5, this.scanLine.yEnd, {
        color: palette.steelLight,
        lineWidth: 2,
      });
    }
  }
}
