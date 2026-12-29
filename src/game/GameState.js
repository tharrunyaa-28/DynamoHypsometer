/**
 * @fileoverview Centralized run state metrics for Dynamo Hypsometer.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class GameState {
    constructor() {
      this.mode = NS.States.TITLE;
      this.resetRun();
    }

    resetRun() {
      this.altitudeM = 0;
      this.score = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.calibrations = 0;
      this.zoneIndex = 0;
      this.climbSpeed = NS.Config.BASE_CLIMB_SPEED;
      this.windForce = 0;
      this.windPhase = 0;
      this.shakeMag = 0;
      this.hitStopTimer = 0;
      this.timeSec = 0;
      this.isNewRecord = false;
      this.overReason = "";
      this.levelNumber = 1;
      this.levelTimer = 0;
      this.flywheelActivated = false;
      this.polarityMatched = false;
      this.staticObstaclesCleared = false;
      this.successfulPairs = 0;
      this.bridgeMoves = 0;
      this.measurementsCompleted = 0;
    }

    addScore(basePoints, applyCombo) {
      const mult = applyCombo ? this.combo : 1;
      const gained = Math.round(basePoints * mult);
      this.score += gained;
      return gained;
    }

    bumpCombo() {
      this.combo = Math.min(NS.Config.MAX_COMBO, this.combo + 1);
      this.comboTimer = NS.Config.COMBO_TIMEOUT;
    }

    resetCombo() {
      this.combo = 1;
      this.comboTimer = 0;
    }
  }

  NS.GameState = GameState;
})(window);
