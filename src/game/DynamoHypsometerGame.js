/**
 * @fileoverview Main game orchestrator connecting viewport, fixed-timestep loop,
 * input, procedural audio, hypsometer physics, entities, particles, and DOM HUD.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class DynamoHypsometerGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.bus = new NS.EventBus();
      this.storage = new NS.Storage();
      this.viewport = new NS.CanvasViewport(
        this.canvas,
        NS.Config.WORLD_WIDTH,
        NS.Config.WORLD_HEIGHT
      );
      this.input = new NS.InputManager(this.canvas, this.bus);
      this.audio = new NS.AudioSystem(this.storage.data.muted);

      this.state = new NS.GameState();
      this.player = new NS.PlayerRig();
      this.flywheel = new NS.FlywheelMechanism();
      this.coils = new NS.CoilSystem(this.flywheel);
      this.polarityBlocks = new NS.PolarityBlocks(this.bus);
      this.barometricTubes = new NS.BarometricTubeSystem();
      this.elevationTracker = new NS.ElevationTracker();
      this.world = new NS.WorldRenderer();
      this.particles = new NS.ParticleSystem();
      this.spawner = new NS.Spawner();
      this.entities = [];

      // Cache DOM references to avoid querying inside loop
      this.dom = {
        hudBar: document.getElementById("hud-bar"),
        hudLevel: document.getElementById("hud-level"),
        hudAltitude: document.getElementById("hud-altitude"),
        hudScore: document.getElementById("hud-score"),
        hudCombo: document.getElementById("hud-combo"),
        hudZone: document.getElementById("hud-zone"),
        hudHull: document.getElementById("hud-hull"),
        arcadeObjective: document.getElementById("arcade-objective"),
        objectiveTitle: document.getElementById("hud-objective-title"),
        measurement: document.getElementById("hud-measurement"),
        progressFill: document.getElementById("hud-progress-fill"),
        objectives: document.getElementById("hud-objectives"),
        polarity: document.getElementById("hud-polarity"),
        hint: document.getElementById("hud-hint"),
        touchControls: document.getElementById("touch-controls"),
        overlayTitle: document.getElementById("overlay-title"),
        overlayPause: document.getElementById("overlay-pause"),
        overlayGameOver: document.getElementById("overlay-gameover"),
        overlayVictory: document.getElementById("overlay-victory"),
        overlayInstructions: document.getElementById("overlay-instructions"),
        bestScoreTitle: document.getElementById("best-score-title"),
        bestAltTitle: document.getElementById("best-alt-title"),
        btnPlay: document.getElementById("btn-play"),
        btnLevel1: document.getElementById("btn-level-1"),
        btnLevel2: document.getElementById("btn-level-2"),
        level2Status: document.getElementById("level-2-status"),
        btnInstructions: document.getElementById("btn-instructions"),
        btnInstructionsClose: document.getElementById("btn-instructions-close"),
        btnResume: document.getElementById("btn-resume"),
        btnRestartPause: document.getElementById("btn-restart-pause"),
        btnRetry: document.getElementById("btn-retry"),
        btnMenuOver: document.getElementById("btn-menu-over"),
        btnPause: document.getElementById("btn-pause"),
        btnMute: document.getElementById("btn-mute"),
        iconSoundOn: document.getElementById("icon-sound-on"),
        iconSoundOff: document.getElementById("icon-sound-off"),
        overRecord: document.getElementById("over-record"),
        overReason: document.getElementById("over-reason"),
        gameoverHeading: document.getElementById("gameover-heading"),
        gameoverSummary: document.getElementById("gameover-summary"),
        statScore: document.getElementById("stat-score"),
        statAltitude: document.getElementById("stat-altitude"),
        statCalibrations: document.getElementById("stat-calibrations"),
        statBest: document.getElementById("stat-best"),
        victoryScore: document.getElementById("victory-score"),
        victoryElevation: document.getElementById("victory-elevation"),
        victoryPairs: document.getElementById("victory-pairs"),
        victoryBridges: document.getElementById("victory-bridges"),
        victoryMeasurements: document.getElementById("victory-measurements"),
        victoryTime: document.getElementById("victory-time"),
        victoryUnlock: document.getElementById("victory-unlock"),
        btnVictoryNext: document.getElementById("btn-victory-next"),
        btnVictoryTitle: document.getElementById("btn-victory-title"),
        victoryLabel: document.querySelector("#overlay-victory .record-badge"),
        victoryHeading: document.getElementById("victory-heading"),
        victorySubtitle: document.querySelector("#overlay-victory .panel__subtitle")
      };

      // Last rendered HUD integers (dirty check avoids unnecessary DOM writes)
      this._hudCache = {
        alt: -1,
        score: -1,
        combo: -1,
        hull: -1,
        zone: -1,
        level: -1,
        bridgeCount: -1,
        tubeReadings: -1,
        polarity: "",
        measurement: "",
        hint: ""
      };
      this._steamAccum = 0;
      this.level2HazardTimer = 9;
      this.level2WarningTimer = 0;
      this.level2WarningText = "";
      this.level2PlatformPhase = 0;

      this._bindUI();
      this._bindEvents();
      this._syncMuteIcon();
      this._syncBestStrip();
      this._setOverlayState(NS.States.TITLE);

      this.loop = new NS.GameLoop(
        (dt) => this.update(dt),
        (alpha, frameDt) => this.render(alpha, frameDt)
      );
      this.loop.start();
    }

    _bindEvents() {
      this.bus.on("input:gesture", () => this.audio.unlock());
      this.bus.on("input:pauseToggle", () => this.togglePause());
      this.bus.on("input:muteToggle", () => this.toggleMute());
      this.bus.on("input:flywheelToggle", () => this._toggleFlywheel());
      this.bus.on("input:flywheelReverse", () => this._reverseFlywheel());
      this.bus.on("input:coilToggle", (id) => this._toggleCoil(id));
      this.bus.on("input:coilFlipAll", () => this._flipAllCoils());
      this.bus.on("input:blockCycle", () => this.polarityBlocks.cycleSelection());
      this.bus.on("input:blockNudge", ({ dx, dy }) => this.polarityBlocks.nudgeSelected(dx, dy));
      this.bus.on("input:blockPolarity", () => this.polarityBlocks.switchSelectedPolarity());
      this.bus.on("input:tubeActivate", () => this._activateBarometricTube());
      this.bus.on("blocks:matched", ({ x, y }) => {
        this.state.polarityMatched = true;
        this.state.successfulPairs += 1;
        this.audio.playCollect("beacon");
        this.player.dynamoCharge = Math.min(1, this.player.dynamoCharge + 0.25);
        const pts = this.state.addScore(150 + Math.max(0, 75 - this.state.bridgeMoves * 5), true);
        this.particles.spawnSparks(x, y, 16, "#5eead4", 210);
        this.particles.spawnRing(x, y, 78, "#5eead4");
        this.audio.playMechanical("bridge");
        this.particles.spawnCallout(x, y - 24, `POLARITY MATCH +${pts}`, "#5eead4", 1.08);
      });
      this.bus.on("input:confirm", () => {
        if (this.state.mode === NS.States.TITLE || this.state.mode === NS.States.GAME_OVER || this.state.mode === NS.States.VICTORY) {
          this.startRun();
        } else if (this.state.mode === NS.States.PAUSED) {
          this.togglePause();
        }
      });

      // Mouse interaction directly on the main flywheel (click: toggle, shift/right-click: reverse)
      if (this.canvas) {
        this.canvas.addEventListener("pointerdown", (e) => {
          const rect = this.canvas.getBoundingClientRect();
          const wx = (e.clientX - rect.left - this.viewport.offsetX) / this.viewport.scale;
          const wy = (e.clientY - rect.top - this.viewport.offsetY) / this.viewport.scale;
          const tubeIndex = this.barometricTubes.hitTest(wx, wy);
          if (tubeIndex >= 0) {
            this.audio.unlock();
            this.input.cancelPointerSteering();
            this._activateBarometricTube(tubeIndex);
            return;
          }
          if (this.flywheel.containsPoint(wx, wy)) {
            this.audio.unlock();
            this.input.cancelPointerSteering();
            if (e.button === 2 || e.shiftKey) {
              this._reverseFlywheel();
            } else {
              this._toggleFlywheel();
            }
            return;
          }
          const hitCoil = this.coils.hitTest(wx, wy);
          if (hitCoil) {
            this.audio.unlock();
            this.input.cancelPointerSteering();
            if (e.button === 2 || e.shiftKey) {
              this._flipCoil(hitCoil.id);
            } else {
              this._toggleCoil(hitCoil.id);
            }
            return;
          }
          if (this.polarityBlocks.startDrag(wx, wy)) {
            this.audio.unlock();
            this.input.cancelPointerSteering();
            this.polarityBlocks.hoverIndex = this.polarityBlocks.selectedIndex;
          }
        });
        global.addEventListener("pointermove", (e) => {
          const rect = this.canvas.getBoundingClientRect();
          const wx = (e.clientX - rect.left - this.viewport.offsetX) / this.viewport.scale;
          const wy = (e.clientY - rect.top - this.viewport.offsetY) / this.viewport.scale;
          this.polarityBlocks.hoverAt(wx, wy);
          if (!this.polarityBlocks.draggingBlock) return;
          this.polarityBlocks.moveDrag(wx, wy);
        });
        global.addEventListener("pointerup", () => this.polarityBlocks.endDrag());
        global.addEventListener("pointercancel", () => this.polarityBlocks.endDrag());
        this.canvas.addEventListener("contextmenu", (e) => {
          const rect = this.canvas.getBoundingClientRect();
          const wx = (e.clientX - rect.left - this.viewport.offsetX) / this.viewport.scale;
          const wy = (e.clientY - rect.top - this.viewport.offsetY) / this.viewport.scale;
          if (this.flywheel.containsPoint(wx, wy) || this.coils.hitTest(wx, wy)) {
            e.preventDefault();
          }
        });
      }

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && this.state.mode === NS.States.PLAYING) {
          this.togglePause();
        }
      });
    }

    _bindUI() {
      this.dom.btnPlay.addEventListener("click", () => this.startRun());
      this.dom.btnLevel1.addEventListener("click", () => this.startRun(1));
      this.dom.btnLevel2.addEventListener("click", () => this.startRun(2));
      this.dom.btnInstructions.addEventListener("click", () => this._showInstructions());
      this.dom.btnInstructionsClose.addEventListener("click", () => this._hideInstructions());
      this.dom.btnRetry.addEventListener("click", () => this.startRun(this.state.levelNumber));
      this.dom.btnRestartPause.addEventListener("click", () => this.startRun(this.state.levelNumber));
      this.dom.btnResume.addEventListener("click", () => this.togglePause());
      this.dom.btnPause.addEventListener("click", () => this.togglePause());
      this.dom.btnMute.addEventListener("click", () => this.toggleMute());
      this.dom.btnMenuOver.addEventListener("click", () => this.returnToTitle());
      this.dom.btnVictoryNext.addEventListener("click", () => this.startRun(
        this.state.levelNumber === 1 ? 2 : 1
      ));
      this.dom.btnVictoryTitle.addEventListener("click", () => this.returnToTitle());

      // Touch button bindings (pointer events work seamlessly on mobile & mouse testing)
      const bindTouchBtn = (id, controlName) => {
        const el = document.getElementById(id);
        if (!el) return;
        const down = (e) => {
          e.preventDefault();
          el.classList.add("touch-btn--active");
          this.input.setTouchControl(controlName, true);
        };
        const up = (e) => {
          e.preventDefault();
          el.classList.remove("touch-btn--active");
          this.input.setTouchControl(controlName, false);
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointerleave", up);
        el.addEventListener("pointercancel", up);
      };

      bindTouchBtn("touch-left", "left");
      bindTouchBtn("touch-right", "right");
      bindTouchBtn("touch-burner", "burner");
      bindTouchBtn("touch-pulse", "pulse");
      bindTouchBtn("touch-tube", "tube");
    }

    _showInstructions() {
      this.dom.overlayInstructions.classList.remove("hidden");
    }

    _hideInstructions() {
      this.dom.overlayInstructions.classList.add("hidden");
    }

    _activateBarometricTube(index) {
      const selected = index === undefined ? (this.barometricTubes.activeIndex + 1) % this.barometricTubes.tubes.length : index;
      const result = this.barometricTubes.activate(selected, this.player, this.state.altitudeM);
      if (!result.activated) return;

      if (result.calibrated) {
        const reading = this.elevationTracker.recordTubeReading(result.pressureKpa, result.boilingC);
        const points = this.state.addScore(reading.pathCompleted ? 500 : 200, true);
        this.state.calibrations += 1;
        this.audio.playCollect("beacon");
        this.particles.spawnSparks(
          this.barometricTubes.tubes[selected].x,
          this.barometricTubes.tubes[selected].y + 70,
          18,
          "#5eead4",
          220
        );
        this.particles.spawnCallout(
          this.barometricTubes.tubes[selected].x,
          this.barometricTubes.tubes[selected].y - 36,
          `PRESSURE LOCKED +${points}`,
          "#5eead4",
          1.15
        );
      } else if (!result.duplicate) {
        this.audio.playCollect("coolant");
        this.particles.spawnCallout(
          this.barometricTubes.tubes[selected].x,
          this.barometricTubes.tubes[selected].y - 36,
          "WAIT FOR BOILING POINT",
          "#fb923c",
          1.0
        );
      }
    }

    _toggleFlywheel() {
      this.state.flywheelActivated = true;
      this.flywheel.toggle();
      this.audio.playSteamPulse(this.flywheel.engaged);
      this.audio.playMechanical("flywheel");
      this.particles.spawnSparks(
        this.flywheel.x,
        this.flywheel.y,
        this.flywheel.engaged ? 14 : 8,
        this.flywheel.engaged ? "#2dd4bf" : "#fb923c",
        180
      );
    }

    _reverseFlywheel() {
      this.flywheel.reverse();
      this.audio.playCollect("gear");
      this.particles.spawnSparks(this.flywheel.x, this.flywheel.y, 16, "#38bdf8", 210);
    }

    _toggleCoil(id) {
      const c = this.coils.toggleCoil(id);
      if (!c) return;
      this.audio.playCollect(c.active ? "gear" : "coolant");
      this.particles.spawnSparks(c.x, c.y, 10, c.polarity > 0 ? "#fde047" : "#38bdf8", 160);
    }

    _flipCoil(id) {
      const c = this.coils.flipCoilPolarity(id);
      if (!c) return;
      this.audio.playCollect("gear");
      this.particles.spawnSparks(c.x, c.y, 14, c.polarity > 0 ? "#fde047" : "#38bdf8", 190);
    }

    _flipAllCoils() {
      this.coils.flipAllActive();
      this.audio.playCollect("beacon");
      for (const c of this.coils.coils) {
        if (c.active) {
          this.particles.spawnSparks(c.x, c.y, 10, c.polarity > 0 ? "#fde047" : "#38bdf8", 165);
        }
      }
    }

    startRun(levelNumber = 1) {
      if (!this.storage.isLevelUnlocked(levelNumber)) {
        this.particles.spawnCallout(
          NS.Config.WORLD_WIDTH * 0.5,
          NS.Config.WORLD_HEIGHT * 0.32,
          "COMPLETE LEVEL 1 TO UNLOCK LEVEL 2",
          "#fb7185",
          1.8
        );
        return;
      }
      this.audio.unlock();
      this.state.resetRun();
      this.state.levelNumber = levelNumber;
      this.state.levelTimer = levelNumber === 2 ? 75 : 0;
      this.state.mode = NS.States.PLAYING;
      this.player.reset();
      this.flywheel.reset();
      this.coils.reset();
      this.polarityBlocks.reset(levelNumber);
      this.barometricTubes.reset();
      this.elevationTracker.configureLevel(levelNumber);
      this.spawner.reset();
      this.particles.clear();
      this.entities.length = 0;
      this.level2HazardTimer = 9;
      this.level2WarningTimer = 0;
      this.level2WarningText = "";
      this.level2PlatformPhase = 0;
      this._seedLevelObstacles(levelNumber);
      this._clearTransientGameplayState();
      this.input.reset();
      this._hudCache = {
        alt: -1,
        score: -1,
        combo: -1,
        hull: -1,
        zone: -1,
        level: -1,
        bridgeCount: -1,
        tubeReadings: -1,
        polarity: "",
        measurement: "",
        hint: ""
      };
      this._setOverlayState(NS.States.PLAYING);
      this._syncHUD();

      // Welcoming ignition burst
      this.particles.spawnSteam(this.player.x, this.player.y + 18, 12, 0, 55);
      this.particles.spawnCallout(this.player.x, this.player.y - 115, "ASCENT STARTED", "#fde68a", 1.05);
      this.particles.spawnCallout(
        NS.Config.WORLD_WIDTH * 0.5,
        150,
        `LEVEL ${levelNumber} · ACTIVATE THE FLYWHEEL`,
        "#5eead4",
        2.2
      );
    }

    _clearTransientGameplayState() {
      this.state.hitStopTimer = 0;
      this.state.shakeMag = 0;
      this.player.invulnTimer = 0;
      this.flywheel.reset();
      this.coils.reset();
      this.barometricTubes.reset();
      this.elevationTracker.configureLevel(this.state.levelNumber);
      this.level2HazardTimer = 9;
      this.level2WarningTimer = 0;
      this.level2WarningText = "";
      this.level2PlatformPhase = 0;
      this._steamAccum = 0;
    }

    _seedLevelObstacles(levelNumber) {
      const cfg = NS.Config;
      this.entities.push(
        { kind: "boulder", x: cfg.PLAY_MARGIN_X + 74, y: 520, vx: 0, vy: 0, radius: 24, rot: 0.35, rotSpeed: 0, static: true },
        { kind: "mine", x: cfg.WORLD_WIDTH - cfg.PLAY_MARGIN_X - 72, y: 620, vx: 0, vy: 0, radius: 20, rot: 0, rotSpeed: 0, static: true, swayPhase: 0, swayAmp: 0 }
      );
      if (levelNumber === 2) {
        this.entities.push(
          { kind: "icicle", x: 220, y: 410, vx: 0, vy: 0, radius: 18, rot: 0, rotSpeed: 0, static: true },
          { kind: "icicle", x: 540, y: 470, vx: 0, vy: 0, radius: 18, rot: 0, rotSpeed: 0, static: true },
          { kind: "mine", x: cfg.WORLD_WIDTH * 0.5, y: 580, vx: 0, vy: 0, radius: 20, rot: 0, rotSpeed: 0, static: true, swayPhase: 0, swayAmp: 0 },
          { kind: "boulder", x: 140, y: 340, vx: 0, vy: 34, radius: 21, rot: 0, rotSpeed: 0.7, static: false, movingHazard: true, baseX: 140, swayAmp: 58, swaySpeed: 1.35 },
          { kind: "mine", x: 620, y: 680, vx: 0, vy: 28, radius: 20, rot: 0, rotSpeed: 0, static: false, movingHazard: true, baseX: 620, swayAmp: 52, swaySpeed: 1.7, swayPhase: 0 }
        );
      }
    }

    returnToTitle() {
      this.audio.setBurnerLevel(false, 0);
      this.state.resetRun();
      this.state.mode = NS.States.TITLE;
      this.player.reset();
      this.particles.clear();
      this.entities.length = 0;
      this._syncBestStrip();
      this._setOverlayState(NS.States.TITLE);
    }

    togglePause() {
      if (this.state.mode === NS.States.PLAYING) {
        this.state.mode = NS.States.PAUSED;
        this.audio.setBurnerLevel(false, 0);
        this.input.reset();
        this._setOverlayState(NS.States.PAUSED);
      } else if (this.state.mode === NS.States.PAUSED) {
        this.state.mode = NS.States.PLAYING;
        this._setOverlayState(NS.States.PLAYING);
      }
    }

    toggleMute() {
      this.audio.unlock();
      const next = !this.audio.muted;
      this.audio.setMuted(next);
      this.storage.setMuted(next);
      this._syncMuteIcon();
    }

    _syncMuteIcon() {
      const muted = this.audio.muted;
      this.dom.iconSoundOn.classList.toggle("hidden", muted);
      this.dom.iconSoundOff.classList.toggle("hidden", !muted);
      this.dom.btnMute.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
    }

    _syncBestStrip() {
      this.dom.bestScoreTitle.textContent = this.storage.data.highScore.toLocaleString();
      this.dom.bestAltTitle.textContent = `${this.storage.data.bestAltitude.toLocaleString()} m`;
      const level2Unlocked = this.storage.isLevelUnlocked(2);
      this.dom.btnLevel2.disabled = !level2Unlocked;
      this.dom.btnLevel2.classList.toggle("level-card--locked", !level2Unlocked);
      this.dom.level2Status.textContent = level2Unlocked
        ? "Unlocked · dual-lane timed challenge"
        : "Locked · complete Level 1";
    }

    _setOverlayState(mode) {
      this.dom.overlayTitle.classList.toggle("hidden", mode !== NS.States.TITLE);
      this.dom.overlayPause.classList.toggle("hidden", mode !== NS.States.PAUSED);
      this.dom.overlayGameOver.classList.toggle("hidden", mode !== NS.States.GAME_OVER);
      this.dom.overlayVictory.classList.toggle("hidden", mode !== NS.States.VICTORY);
      this.dom.overlayInstructions.classList.toggle("hidden", true);
      this.dom.hudBar.classList.toggle("hidden", mode === NS.States.TITLE);
      this.dom.touchControls.classList.toggle("touch-controls--active", mode === NS.States.PLAYING);
    }

    _endRun(reason) {
      this.state.mode = NS.States.GAME_OVER;
      this.state.overReason = reason;
      this.audio.setBurnerLevel(false, 0);
      this.audio.playGameOver();

      const isRecord = this.storage.updateRecords(
        this.state.score,
        this.state.altitudeM,
        this.state.calibrations
      );
      this.state.isNewRecord = isRecord;

      this.dom.overRecord.classList.toggle("hidden", !isRecord);
      this.dom.overReason.textContent = reason;
      this.dom.overRecord.textContent = this.state.isNewRecord ? "New Expedition Record" : "Level Failed";
      this.dom.overRecord.classList.toggle("hidden", false);
      this.dom.gameoverHeading.textContent = "Level Failed";
      this.dom.gameoverSummary.textContent =
        `Level ${this.state.levelNumber} · ${this.state.successfulPairs} pairs · ` +
        `${this.elevationTracker.bridgeCount} bridges · ${this.elevationTracker.tubeReadings} measurements`;
      this.dom.statScore.textContent = Math.floor(this.state.score).toLocaleString();
      this.dom.statAltitude.textContent = `${Math.floor(this.state.altitudeM).toLocaleString()} m`;
      this.dom.statCalibrations.textContent = String(this.state.calibrations);
      this.dom.statBest.textContent = this.storage.data.highScore.toLocaleString();
      this.dom.btnRetry.textContent = `Restart Level ${this.state.levelNumber}`;

      this._setOverlayState(NS.States.GAME_OVER);
    }

    update(dt) {
      this.state.timeSec += dt;

      if (this.state.mode === NS.States.PLAYING && this.state.levelNumber === 2) {
        this.state.levelTimer = Math.max(0, this.state.levelTimer - dt);
        if (this.state.levelTimer <= 0) {
          this._endRun("Level 2 timing window expired.");
          return;
        }
      }

      if (this.state.mode === NS.States.PAUSED) {
        return;
      }

      // Live scenic bobbing backdrop on Title & Game Over screens
      if (this.state.mode !== NS.States.PLAYING) {
        this.player.update(dt, { steer: 0, moveY: 0, burner: false, pulse: false }, 0, this.state.altitudeM, true);
        this.flywheel.update(dt);
        this.coils.update(dt);
        this.polarityBlocks.update(dt);
        this.polarityBlocks.resolveSolidCollisions([
          ...this._getChangingPlatformSolids()
        ]);
        this.barometricTubes.update(dt, this.player, this.state.altitudeM);
        this.elevationTracker.update(dt);
        this.world.update(dt, 42);
        this.particles.update(dt);
        this._steamAccum += dt;
        if (this._steamAccum > 0.14) {
          this._steamAccum = 0;
          this.particles.spawnSteam(this.player.x - 17, this.player.y - 18, 1, -8, -22, "rgba(241, 245, 249, 0.55)");
        }
        return;
      }

      // Micro hit-stop freeze on heavy impact for tactile punch
      if (this.state.hitStopTimer > 0) {
        this.state.hitStopTimer = Math.max(0, this.state.hitStopTimer - dt);
        this.state.shakeMag = Math.max(0, this.state.shakeMag - dt * 28);
        return;
      }

      const input = this.input.sample();
      const cfg = NS.Config;
      const previousPlayer = { x: this.player.x, y: this.player.y };

      if (input.polaritySwitch) {
        this.polarityBlocks.switchSelectedPolarity();
      }

      // Crosswind gusts strengthen gently with altitude
      const zInfo = NS.HypsometerModel.zoneAtAltitude(this.state.altitudeM);
      this.state.windPhase += dt * (0.45 + zInfo.index * 0.1);
      this.state.windForce = Math.sin(this.state.windPhase) * zInfo.current.windStrength;

      // Compute climb speed based on burner throttle & boiler temperature
      const tempRatio = NS.HypsometerModel.normalizeTemp(this.player.tempC);
      const targetClimb = input.burner
        ? cfg.BASE_CLIMB_SPEED + cfg.BURNER_CLIMB_BONUS * (0.45 + 0.55 * tempRatio)
        : Math.max(cfg.MIN_CLIMB_SPEED, cfg.BASE_CLIMB_SPEED * (0.42 + 0.65 * tempRatio));
      this.state.climbSpeed += (targetClimb - this.state.climbSpeed) * Math.min(1, dt * 4);

      this.state.altitudeM += this.state.climbSpeed * dt * 0.58;
      this.state.score += this.state.climbSpeed * dt * 0.14 * this.state.combo;

      // Zone transition fanfare!
      if (zInfo.index > this.state.zoneIndex) {
        this.state.zoneIndex = zInfo.index;
        this.audio.playZoneUp();
        this.particles.spawnCallout(
          cfg.WORLD_WIDTH * 0.5,
          cfg.WORLD_HEIGHT * 0.28,
          `ZONE ${zInfo.current.numeral}: ${zInfo.current.name.toUpperCase()}`,
          "#f9db88",
          1.22
        );
        this.state.addScore(200, false);
      }

      // Update player physics & boiler thermodynamics
      this.player.update(dt, input, this.state.windForce, this.state.altitudeM, false);
      this._resolvePlayerSolids(previousPlayer);
      this.audio.setBurnerLevel(this.player.burnerActive, tempRatio);

      // Ambient steam puffing from left exhaust pipe
      this._steamAccum += dt;
      const puffGap = this.player.inSweetSpot ? 0.055 : 0.13;
      if (this._steamAccum >= puffGap) {
        this._steamAccum = 0;
        this.particles.spawnSteam(
          this.player.x - 17,
          this.player.y - 18,
          this.player.inSweetSpot ? 2 : 1,
          -this.state.windForce * 0.35,
          -35,
          this.player.inSweetSpot ? "rgba(153, 246, 228, 0.8)" : "rgba(241, 245, 249, 0.7)"
        );
      }

      // Combo decay timer
      if (this.state.combo > 1) {
        this.state.comboTimer -= dt;
        if (this.state.comboTimer <= 0) {
          this.state.resetCombo();
        }
      }

      // Overheat pressure stress handling
      if (this.player.overheating) {
        this.audio.playOverheatTick();
        this.player.overheatTimer += dt;
        if (this.player.overheatTimer >= 1.15) {
          this.player.overheatTimer = 0;
          this.player.tempC -= 14;
          this._damagePlayer("Boiler over-pressurized!", true);
        }
      } else {
        this.player.overheatTimer = Math.max(0, this.player.overheatTimer - dt * 1.4);
      }

      // Steam-Vent Dynamo Pulse action!
      if (input.pulse) {
        const res = this.player.triggerPulse(this.state.altitudeM);
        if (res.fired) {
          this._handlePulse(res.sweetSpot);
        }
      }

      // World scrolling, flywheel inertia, coil induction, polarity blocks & spawning
      this.flywheel.update(dt);
      this.coils.update(dt);
      this.polarityBlocks.update(dt);
      this.polarityBlocks.resolveSolidCollisions([
        ...this.polarityBlocks.getSolidBridges(),
        ...this.world.getSolidPlatforms()
      ]);
      this.barometricTubes.update(dt, this.player, this.state.altitudeM);
      const measurement = this.elevationTracker.recordBridges(this.polarityBlocks.bridges);
      if (measurement.measured) {
        this.state.measurementsCompleted += 1;
        const latest = this.polarityBlocks.bridges[this.polarityBlocks.bridges.length - 1];
        this.audio.playCollect("beacon");
        const points = this.state.addScore(measurement.completed ? 500 : 250, true);
        this.particles.spawnSparks(latest.cx, latest.y, measurement.completed ? 24 : 16, "#fde047", 230);
        this.particles.spawnRing(latest.cx, latest.y, 120, "#fde047");
        this.particles.spawnCallout(
          latest.cx,
          latest.y - 52,
          `${measurement.completed ? "PATH COMPLETE" : "ELEVATION MEASURED"} +${points}`,
          measurement.completed ? "#86efac" : "#fde047",
          1.2
        );
      }
      this.elevationTracker.update(dt);

      if (this.state.levelNumber === 2 && this.elevationTracker.completed) {
        this.state.measurementsCompleted = Math.max(
          this.state.measurementsCompleted,
          this.elevationTracker.tubeReadings
        );
      }

      if (this.elevationTracker.completed) {
        this._completeLevel1();
        return;
      }

      if (this.coils.resonance) {
        this.player.dynamoCharge = Math.min(1, this.player.dynamoCharge + 0.05 * dt);
        this.state.score += 18 * dt * this.state.combo;
      }
      this.world.update(dt, this.state.climbSpeed);
      // Level 1 is calm: static obstacles teach the controls without random pressure.
      if (this.state.levelNumber > 1) {
        this.spawner.update(dt, this.state.altitudeM, this.state.climbSpeed, this.entities);
        this._updateLevel2Hazards(dt);
      }

      // Update entities & check collisions
      this._updateEntities(dt);

      // Particles & screen shake decay
      this.particles.update(dt);
      this.state.shakeMag = Math.max(0, this.state.shakeMag - dt * 24);

      this._syncHUD();
    }

    _updateLevel2Hazards(dt) {
      this.level2WarningTimer = Math.max(0, this.level2WarningTimer - dt);
      this.level2PlatformPhase += dt;

      this.level2HazardTimer -= dt;
      if (this.level2HazardTimer <= 0) {
        this.level2HazardTimer = 11 + Math.random() * 4;
        this.level2WarningText = "WARNING · BACKSPIN TORQUE SPIKE";
        this.level2WarningTimer = 2.1;
        this.particles.spawnCallout(
          this.flywheel.x,
          this.flywheel.y - 118,
          "TORQUE SPIKE INCOMING",
          "#fb7185",
          2.1
        );
        window.setTimeout(() => {
          if (this.state.mode !== NS.States.PLAYING || this.state.levelNumber !== 2) return;
          this.flywheel.applyBackspin(2.4 + Math.random() * 1.2, 1.35);
          this.polarityBlocks.applyBridgeShock(0.34, 1.35);
          this.state.shakeMag = Math.max(this.state.shakeMag, 12);
          this.audio.playImpact();
        }, 2100);
      }

      for (const entity of this.entities) {
        if (!entity.movingHazard) continue;
        entity.x = entity.baseX + Math.sin(this.state.timeSec * entity.swaySpeed) * entity.swayAmp;
        entity.y += entity.vy * dt;
      }
    }

    _getChangingPlatformSolids() {
      const solids = [
        ...this.polarityBlocks.getSolidBridges(),
        ...this.world.getSolidPlatforms()
      ];
      if (this.state.levelNumber !== 2) return solids;
      const shift = Math.round(Math.sin(this.level2PlatformPhase * 0.78) * 18);
      return solids.map((solid) => solid.kind === "environment"
        ? { ...solid, y: solid.y + shift }
        : solid);
    }

    _resolvePlayerSolids(previous) {
      const solids = [
        ...this.polarityBlocks.getSolidBridges(),
        ...this.polarityBlocks.getSolidBlocks(),
        ...this.world.getSolidPlatforms()
      ];
      const p = this.player;
      const r = p.radius;

      p.grounded = false;
      p.onPlatform = null;

      for (const solid of solids) {
        const nearestX = Math.max(solid.x, Math.min(p.x, solid.x + solid.w));
        const nearestY = Math.max(solid.y, Math.min(p.y, solid.y + solid.h));
        const dx = p.x - nearestX;
        const dy = p.y - nearestY;
        if (dx * dx + dy * dy >= r * r) continue;

        const prevBottom = previous.y + r;
        const prevTop = previous.y - r;
        const prevRight = previous.x + r;
        const prevLeft = previous.x - r;

        if (p.vy >= 0 && prevBottom <= solid.y + 2) {
          p.y = solid.y - r;
          p.vy = 0;
          p.grounded = true;
          p.onPlatform = solid;
        } else if (p.vy < 0 && prevTop >= solid.y + solid.h - 2) {
          p.y = solid.y + solid.h + r;
          p.vy = 0;
        } else if (p.vx > 0 && prevRight <= solid.x + 2) {
          p.x = solid.x - r;
          p.vx = 0;
        } else if (p.vx < 0 && prevLeft >= solid.x + solid.w - 2) {
          p.x = solid.x + solid.w + r;
          p.vx = 0;
        } else {
          const left = Math.abs(p.x + r - solid.x);
          const right = Math.abs(solid.x + solid.w - (p.x - r));
          const top = Math.abs(p.y + r - solid.y);
          const bottom = Math.abs(solid.y + solid.h - (p.y - r));
          const minimum = Math.min(left, right, top, bottom);
          if (minimum === left) p.x = solid.x - r;
          else if (minimum === right) p.x = solid.x + solid.w + r;
          else if (minimum === top) p.y = solid.y - r;
          else p.y = solid.y + solid.h + r;
          p.vx *= minimum === left || minimum === right ? 0 : 1;
          p.vy *= minimum === top || minimum === bottom ? 0 : 1;
        }
      }

      const minX = NS.Config.PLAY_MARGIN_X + r;
      const maxX = NS.Config.WORLD_WIDTH - NS.Config.PLAY_MARGIN_X - r;
      p.x = Math.max(minX, Math.min(maxX, p.x));
      p.y = Math.max(NS.Config.PLAY_MIN_Y + r, Math.min(NS.Config.PLAY_MAX_Y - r, p.y));
    }

    _handlePulse(sweetSpot) {
      const p = this.player;
      const cfg = NS.Config;
      this.audio.playSteamPulse(sweetSpot);
      this.particles.spawnSteam(p.x, p.y, sweetSpot ? 22 : 10, 0, -20, sweetSpot ? "rgba(153, 246, 228, 0.9)" : "rgba(226, 232, 240, 0.78)");

      const radius = sweetSpot ? cfg.PULSE_RADIUS : cfg.PULSE_RADIUS * 0.62;
      this.particles.spawnRing(p.x, p.y, radius, sweetSpot ? "#5eead4" : "#bae6fd");

      if (sweetSpot) {
        this.flywheel.boost(2.8);
        this.coils.triggerSurge();
        this.state.shakeMag = Math.max(this.state.shakeMag, 8.5);
        this.state.bumpCombo();
        this.state.calibrations += 1;
        const pts = this.state.addScore(150, true);
        this.particles.spawnSparks(p.x, p.y, 18, "#5eead4", 260);
        this.particles.spawnCallout(p.x, p.y - 68, `CALIBRATED +${pts}`, "#5eead4", 1.2);
      } else {
        this.state.shakeMag = Math.max(this.state.shakeMag, 3);
        this.particles.spawnCallout(p.x, p.y - 54, "VENTED", "#cbd5e1", 0.9);
      }

      // Shockwave clears nearby hazards and grants bonus salvage points
      let cleared = 0;
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        if (e.kind !== "boulder" && e.kind !== "icicle" && e.kind !== "mine") continue;
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist <= radius + e.radius) {
          this.particles.spawnSparks(e.x, e.y, 10, "#fde68a", 200);
          this.entities.splice(i, 1);
          cleared++;
        }
      }
      if (cleared > 0) {
        const bonus = this.state.addScore(cleared * 75, true);
        this.particles.spawnCallout(p.x, p.y - 96, `CLEARED ${cleared} (+${bonus})`, "#fde68a", 1.05);
      }
    }

    _updateEntities(dt) {
      const cfg = NS.Config;
      const p = this.player;

      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        if (!e.static) {
          e.y += (e.vy + (this.state.climbSpeed - cfg.BASE_CLIMB_SPEED) * 0.48) * dt;
          e.x += (e.vx || 0) * dt;
        }
        if (e.rotSpeed) e.rot += e.rotSpeed * dt;

        if (e.kind === "mine" && !e.static) {
          e.swayPhase += dt * 1.9;
          e.x = e.baseX + Math.sin(e.swayPhase) * e.swayAmp;
        }

        // Cull off-screen
        if (e.y > cfg.WORLD_HEIGHT + 90) {
          this.entities.splice(i, 1);
          continue;
        }

        // Beacon milestone crossing check
        if (e.kind === "beacon") {
          if (!e.collected && Math.abs(e.y - p.y) < 32) {
            e.collected = true;
            this.state.calibrations += 1;
            this.state.bumpCombo();
            const bonus = this.state.addScore(p.inSweetSpot ? 350 : 180, true);
            this.audio.playCollect("beacon");
            this.particles.spawnRing(p.x, e.y, 130, "#5eead4");
            this.particles.spawnSparks(p.x, e.y, 20, "#fde68a", 240);
            this.particles.spawnCallout(
              p.x,
              e.y - 36,
              `${e.milestoneM}m SURVEY +${bonus}`,
              "#5eead4",
              1.18
            );
            // Crossing a milestone while in sweet spot repairs 1 hull pip!
            if (p.inSweetSpot && p.hull < cfg.MAX_HULL) {
              p.hull += 1;
              this.particles.spawnCallout(p.x, e.y - 68, "+1 HULL", "#86efac", 1.0);
            }
          }
          continue;
        }

        // Circle-circle collision against player gondola
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        const hitDist = e.radius + p.radius * 0.84;
        if (dist > hitDist) continue;

        if (e.kind === "gear") {
          this.audio.playCollect("gear");
          p.dynamoCharge = Math.min(1, p.dynamoCharge + 0.18);
          this.state.bumpCombo();
          const pts = this.state.addScore(100, true);
          this.particles.spawnSparks(e.x, e.y, 12, "#fde047", 170);
          this.particles.spawnCallout(e.x, e.y - 18, `+${pts}`, "#fde68a", 0.98);
          this.entities.splice(i, 1);
        } else if (e.kind === "coal") {
          this.audio.playCollect("coal");
          p.tempC = Math.min(cfg.MAX_TEMP_C, p.tempC + 8.5);
          const pts = this.state.addScore(60, true);
          this.particles.spawnSparks(e.x, e.y, 10, "#fb923c", 160);
          this.particles.spawnCallout(e.x, e.y - 18, `+8°C  +${pts}`, "#fdba74", 0.92);
          this.entities.splice(i, 1);
        } else if (e.kind === "coolant") {
          this.audio.playCollect("coolant");
          p.tempC = Math.max(cfg.MIN_TEMP_C, p.tempC - 9.5);
          const pts = this.state.addScore(60, true);
          this.particles.spawnSteam(e.x, e.y, 8, 0, -25, "rgba(165, 243, 252, 0.88)");
          this.particles.spawnCallout(e.x, e.y - 18, `-9°C  +${pts}`, "#7dd3fc", 0.92);
          this.entities.splice(i, 1);
        } else {
          // Hazard impact!
          this.particles.spawnSparks(e.x, e.y, 18, "#f87171", 230);
          this.entities.splice(i, 1);
          this._damagePlayer(
            e.kind === "mine"
              ? "Short-circuited by an arc mine."
              : e.kind === "icicle"
              ? "Struck by falling ice shard."
              : "Hull breached by falling pit debris.",
            false
          );
        }
      }
    }

    _damagePlayer(reason, isOverheat) {
      if (!isOverheat && this.player.invulnTimer > 0) return;
      this.player.hull = Math.max(0, this.player.hull - 1);
      this.player.invulnTimer = NS.Config.INVULN_DURATION;
      this.state.resetCombo();
      this.state.shakeMag = 13;
      this.state.hitStopTimer = 0.04;
      this.audio.playImpact();

      this.particles.spawnSteam(this.player.x, this.player.y, 14, 0, -10, "rgba(254, 202, 202, 0.8)");
      this.particles.spawnCallout(
        this.player.x,
        this.player.y - 68,
        isOverheat ? "OVERHEAT!" : "HULL HIT!",
        "#f87171",
        1.15
      );

      if (this.player.hull <= 0) {
        this._syncHUD();
        this._endRun(reason);
      }
    }

    _completeLevel1() {
      if (this.state.mode !== NS.States.PLAYING) return;
      this.state.mode = NS.States.VICTORY;
      this.state.isNewRecord = this.storage.updateRecords(
        this.state.score,
        this.state.altitudeM,
        this.state.calibrations
      );
      this.audio.playZoneUp();
      this.particles.spawnRing(this.player.x, this.player.y, 260, "#5eead4");
      this.dom.overRecord.classList.toggle("hidden", !this.state.isNewRecord);
      this.dom.victoryScore.textContent = Math.floor(this.state.score).toLocaleString();
      this.dom.victoryElevation.textContent = `${Math.floor(this.state.altitudeM).toLocaleString()} m`;
      const levelNumber = this.state.levelNumber;
      this.state.bridgeMoves = this.polarityBlocks.blocks.reduce(
        (total, block) => total + (block.moveCount || 0),
        0
      );
      const timeRemaining = levelNumber === 2 ? Math.max(0, Math.ceil(this.state.levelTimer)) : 0;
      const bridgeCount = this.elevationTracker.bridgeCount;
      const efficiencyBonus = Math.max(0, (levelNumber === 2 ? 75 : 45) - this.state.bridgeMoves) * 10;
      const objectiveBonus = levelNumber === 2 ? timeRemaining * 25 : 500;
      this.state.addScore(efficiencyBonus + objectiveBonus, false);
      this.dom.victoryScore.textContent = Math.floor(this.state.score).toLocaleString();
      this.dom.victoryPairs.textContent = String(this.state.successfulPairs);
      this.dom.victoryBridges.textContent = String(bridgeCount);
      this.dom.victoryMeasurements.textContent = String(this.elevationTracker.tubeReadings);
      this.dom.victoryTime.textContent = levelNumber === 2 ? `${timeRemaining}s` : "N/A";
      this.dom.victoryUnlock.textContent = levelNumber === 1
        ? "Level 2 unlocked"
        : "Level 2 complete";
      this._syncBestStrip();
      this.dom.btnVictoryNext.textContent = levelNumber === 1 ? "Continue to Level 2" : "Replay Level 2";
      this.storage.recordLevelCompletion(
        levelNumber,
        this.state.score,
        this.elevationTracker.tubeReadings,
        bridgeCount,
        timeRemaining
      );
      this.dom.victoryLabel.textContent = `Level ${levelNumber} Complete`;
      this.dom.victoryHeading.textContent = levelNumber === 2 ? "Dual-Lane Survey Complete" : "Survey Synchronized";
      this.dom.victorySubtitle.textContent = levelNumber === 2
        ? "Both elevation bases sealed · Opposite-polarity bridges stable."
        : "Flywheel activated · Polarity matched · Elevation path sealed.";
      this.dom.btnVictoryNext.textContent = levelNumber === 1 ? "Continue to Level 2" : "Replay Level 2";
      this._setOverlayState(NS.States.VICTORY);
    }

    _syncHUD() {
      const alt = Math.floor(this.state.altitudeM);
      const score = Math.floor(this.state.score);
      const combo = this.state.combo;
      const hull = this.player.hull;
      const zone = this.state.zoneIndex;
      const z = NS.Config.ZONES[zone];
      const tracker = this.elevationTracker;
      const selected = this.polarityBlocks.selectedIndex >= 0
        ? this.polarityBlocks.blocks[this.polarityBlocks.selectedIndex]
        : null;
      const polarityText = selected
        ? `Polarity: ${selected.polarity > 0 ? "+" : "−"} ${selected.polarity > 0 ? "positive" : "negative"}`
        : "Polarity: none";
      const polarityKey = selected ? (selected.polarity > 0 ? "positive" : "negative") : "none";
      const lockedBlocks = this.polarityBlocks.blocks.filter((block) => block.locked).length;
      let guidance = "Guide: click the flywheel to activate it.";
      if (this.state.flywheelActivated && !this.state.polarityMatched) {
        guidance = "Guide: drag opposite polarity blocks together.";
      } else if (this.state.polarityMatched && tracker.bridgeCount < tracker.requiredBridges) {
        guidance = "Guide: match another opposite pair to build the next bridge.";
      } else if (tracker.bridgeCount >= tracker.requiredBridges &&
                 tracker.tubeReadings < tracker.requiredTubeReadings) {
        guidance = "Guide: heat to the boiling band and activate a tube.";
      } else if (tracker.completed) {
        guidance = "Guide complete — Level 1 surveyed.";
      }
      if (this.state.levelNumber === 2) {
        guidance = `Guide: complete ${tracker.laneRequired} bridges in both lanes · ${Math.ceil(this.state.levelTimer)}s`;
      }
      const measurementText = tracker.bannerTimer > 0
        ? tracker.bannerText
        : tracker.completed
        ? "Vertical path complete"
        : "Awaiting next measurement";
      const completedSteps = tracker.bridgeCount + tracker.tubeReadings;
      const requiredSteps = tracker.requiredBridges + tracker.requiredTubeReadings;
      const progress = Math.min(1, completedSteps / requiredSteps);
      let hint = "Drag opposite blocks together to build a bridge.";
      if (this.player.inSweetSpot) {
        hint = "Boiling point reached — activate a barometric tube.";
      } else if (this.polarityBlocks.blocks.some((block) => block.locked)) {
        hint = "Build another bridge, then lock two tube readings.";
      } else if (selected) {
        hint = `Move the ${selected.polarity > 0 ? "positive" : "negative"} block toward its opposite.`;
      }

      if (alt !== this._hudCache.alt) {
        this._hudCache.alt = alt;
        this.dom.hudAltitude.textContent = `${alt.toLocaleString()} m`;
      }
      if (score !== this._hudCache.score) {
        this._hudCache.score = score;
        this.dom.hudScore.textContent = score.toLocaleString();
      }
      if (combo !== this._hudCache.combo) {
        this._hudCache.combo = combo;
        this.dom.hudCombo.textContent = `×${combo}`;
      }
      if (zone !== this._hudCache.zone) {
        this._hudCache.zone = zone;
        this.dom.hudZone.textContent = `${z.numeral} · ${z.name}`;
      }
      if (this.state.levelNumber !== this._hudCache.level) {
        this._hudCache.level = this.state.levelNumber;
        this.dom.hudLevel.textContent = String(this.state.levelNumber);
      }
      if (hull !== this._hudCache.hull) {
        this._hudCache.hull = hull;
        const pips = this.dom.hudHull.children;
        for (let i = 0; i < pips.length; i++) {
          pips[i].classList.toggle("hull-pip--empty", i >= hull);
        }
      }

      if (tracker.bridgeCount !== this._hudCache.bridgeCount ||
          tracker.tubeReadings !== this._hudCache.tubeReadings) {
        this._hudCache.bridgeCount = tracker.bridgeCount;
        this._hudCache.tubeReadings = tracker.tubeReadings;
          this.dom.objectives.textContent = this.state.levelNumber === 2
            ? `L ${tracker.laneCounts.left}/${tracker.laneRequired} · R ${tracker.laneCounts.right}/${tracker.laneRequired} bridges · ${tracker.tubeReadings}/${tracker.requiredTubeReadings} tubes`
            : `${tracker.bridgeCount}/${tracker.requiredBridges} bridges · ${tracker.tubeReadings}/${tracker.requiredTubeReadings} tubes`;
      }
      if (polarityKey !== this._hudCache.polarity) {
        this._hudCache.polarity = polarityKey;
        this.dom.polarity.textContent = polarityText;
        this.dom.polarity.dataset.polarity = polarityKey;
      }
      if (measurementText !== this._hudCache.measurement) {
        this._hudCache.measurement = measurementText;
        this.dom.measurement.textContent = measurementText;
      }
      if (guidance !== this._hudCache.hint) {
        this._hudCache.hint = guidance;
        this.dom.hint.textContent = guidance;
      }

      this.dom.progressFill.style.width = `${progress * 100}%`;
      this.dom.arcadeObjective.classList.toggle("arcade-objective--complete", tracker.completed);
      this.dom.objectiveTitle.textContent = tracker.completed
        ? "Vertical survey complete"
        : "Complete the vertical survey";
      this.dom.objectiveTitle.setAttribute(
        "aria-label",
        `${lockedBlocks} polarity blocks locked`
      );
    }

    render(_alpha, _frameDt) {
      const vp = this.viewport;
      const ctx = vp.ctx;
      const cfg = NS.Config;

      // Full-bleed responsive Alpine sky & mountain parallax backdrop
      this.world.renderBackdrop(
        ctx,
        vp.cssWidth,
        vp.cssHeight,
        this.state.altitudeM,
        this.state.timeSec
      );

      const shakeX = this.state.shakeMag > 0.2 ? (Math.random() - 0.5) * this.state.shakeMag : 0;
      const shakeY = this.state.shakeMag > 0.2 ? (Math.random() - 0.5) * this.state.shakeMag : 0;

      vp.beginWorld(shakeX, shakeY);

      this.world.renderPlayfieldGuides(
        ctx,
        cfg.WORLD_WIDTH,
        cfg.WORLD_HEIGHT,
        this.state.altitudeM,
        this.state.windForce
      );

      // Connected copper coil assemblies & power conduits behind main flywheel
      this.coils.render(ctx, this.state.timeSec);

      // Interactive positive/negative polarity blocks
      this.polarityBlocks.render(ctx, this.state.timeSec);

      // Hypsometer measurement lines and required vertical-path progress
      if (this.state.mode !== NS.States.TITLE) {
        this.barometricTubes.render(ctx, this.state.timeSec, this.state.altitudeM);
        this.elevationTracker.render(ctx, this.state.timeSec);
      }

      // Interactive main dynamo flywheel mounted in the turbine pit shaft
      this.flywheel.render(ctx, this.state.timeSec);

      // Draw entities behind player
      for (let i = 0; i < this.entities.length; i++) {
        NS.EntityRenderer.draw(ctx, this.entities[i], this.state.timeSec);
      }

      // Draw brass gondola rig & particles
      this.player.render(ctx, this.state.timeSec);
      this.particles.render(ctx);

      if (this.level2WarningTimer > 0 && this.state.levelNumber === 2) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.level2WarningTimer);
        ctx.fillStyle = "rgba(127, 29, 29, 0.84)";
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(230, 118, 300, 42, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fecaca";
        ctx.font = "800 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(this.level2WarningText, 380, 144);
        ctx.restore();
      }

      // Flanking diegetic brass instruments (Altimeter & Hypsometer Thermometer)
      if (this.state.mode !== NS.States.TITLE) {
        NS.HudRenderer.render(
          ctx,
          this.player,
          this.state.altitudeM,
          cfg.WORLD_WIDTH,
          cfg.WORLD_HEIGHT,
          this.state.timeSec
        );
      }

      vp.endWorld();
    }
  }

  NS.DynamoHypsometerGame = DynamoHypsometerGame;
})(window);
