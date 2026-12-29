/**
 * @fileoverview Altitude-scaled spawner for collectibles, survey milestone gates,
 * and alpine hazards (boulders, icicles, arc mines).
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class Spawner {
    constructor() {
      this.reset();
    }

    reset() {
      this.hazardTimer = 0.8;
      this.pickupTimer = 1.05;
      this.nextMilestoneM = NS.Config.MILESTONE_STEP_M;
    }

    update(dt, altitudeM, climbSpeed, entities) {
      const cfg = NS.Config;
      const zInfo = NS.HypsometerModel.zoneAtAltitude(altitudeM);
      const scale = zInfo.current.hazardScale;
      const minX = cfg.PLAY_MARGIN_X + 46;
      const maxX = cfg.WORLD_WIDTH - cfg.PLAY_MARGIN_X - 46;
      const spanX = maxX - minX;

      // Survey milestone gate every 250 m
      if (altitudeM >= this.nextMilestoneM - 65) {
        entities.push({
          kind: "beacon",
          x: cfg.WORLD_WIDTH * 0.5,
          y: -48,
          vx: 0,
          vy: climbSpeed * 1.95,
          width: spanX + 18,
          height: 26,
          radius: 18,
          milestoneM: this.nextMilestoneM,
          collected: false,
          rot: 0
        });
        this.nextMilestoneM += cfg.MILESTONE_STEP_M;
      }

      // Hazards
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        const interval = Math.max(0.46, 1.38 / scale) * (0.78 + Math.random() * 0.44);
        this.hazardTimer = interval;

        const r = Math.random();
        const x = minX + Math.random() * spanX;
        let kind = "boulder";
        if (altitudeM >= 3800 && r < 0.34) {
          kind = "mine";
        } else if (altitudeM >= 2000 && r < 0.62) {
          kind = "icicle";
        } else if (altitudeM >= 900 && r < 0.25) {
          kind = "icicle";
        }

        if (kind === "boulder") {
          entities.push({
            kind: "boulder",
            x,
            y: -45,
            vx: (Math.random() - 0.5) * 48,
            vy: climbSpeed * 1.7 + 90 + Math.random() * 80,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 3.4,
            radius: 22 + Math.random() * 11
          });
        } else if (kind === "icicle") {
          entities.push({
            kind: "icicle",
            x,
            y: -52,
            vx: (Math.random() - 0.5) * 26,
            vy: climbSpeed * 2.1 + 150 + Math.random() * 85,
            rot: 0,
            rotSpeed: 0,
            radius: 17 + Math.random() * 5
          });
        } else {
          // High-voltage arc mine drifts horizontally in a gentle sine wave
          entities.push({
            kind: "mine",
            x,
            y: -45,
            vx: 0,
            vy: climbSpeed * 1.2 + 52,
            baseX: x,
            swayPhase: Math.random() * Math.PI * 2,
            swayAmp: 42 + Math.random() * 44,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: 0,
            radius: 20
          });
        }
      }

      // Collectibles (Calibration Gears, Ember Coal, Coolant Crystals)
      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0) {
        this.pickupTimer = 1.1 + Math.random() * 0.95;
        const x = minX + Math.random() * spanX;
        const roll = Math.random();
        let kind = "gear";
        if (roll < 0.48) kind = "gear";
        else if (roll < 0.76) kind = "coal";
        else kind = "coolant";

        entities.push({
          kind,
          x,
          y: -36,
          vx: 0,
          vy: climbSpeed * 1.65 + 48,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: 0,
          radius: kind === "gear" ? 19 : 17
        });
      }
    }
  }

  NS.Spawner = Spawner;
})(window);
