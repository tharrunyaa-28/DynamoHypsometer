const CUE_RECIPES = Object.freeze({
  flywheelActivation: [
    { frequency: 92, endFrequency: 260, duration: 0.28, type: "sawtooth", level: 0.1 },
  ],
  measurement: [
    { frequency: 520, endFrequency: 680, duration: 0.14, type: "sine", level: 0.08 },
    { frequency: 760, duration: 0.12, delay: 0.13, type: "sine", level: 0.06 },
  ],
  blockSelection: [
    { frequency: 840, endFrequency: 620, duration: 0.09, type: "triangle", level: 0.06 },
  ],
  bridgeFormation: [
    { frequency: 196, endFrequency: 262, duration: 0.42, type: "triangle", level: 0.07 },
    { frequency: 294, endFrequency: 392, duration: 0.36, delay: 0.08, type: "sine", level: 0.045 },
  ],
  torqueWarning: [
    { frequency: 180, duration: 0.16, type: "square", level: 0.055 },
    { frequency: 180, duration: 0.16, delay: 0.22, type: "square", level: 0.055 },
  ],
  playerStep: [
    { frequency: 105, endFrequency: 74, duration: 0.07, type: "triangle", level: 0.035 },
  ],
  levelComplete: [
    { frequency: 392, duration: 0.24, type: "sine", level: 0.07 },
    { frequency: 494, duration: 0.24, delay: 0.12, type: "sine", level: 0.07 },
    { frequency: 587, duration: 0.42, delay: 0.24, type: "sine", level: 0.08 },
  ],
});

function createBrowserAudioContext() {
  const AudioContextConstructor =
    globalThis.AudioContext ?? globalThis.webkitAudioContext;
  return AudioContextConstructor ? new AudioContextConstructor() : null;
}

export class AudioManager {
  constructor({
    settings,
    contextFactory = createBrowserAudioContext,
    onStatus = () => {},
    onError = (error) => console.error("Audio initialization failed.", error),
  }) {
    if (
      !settings ||
      typeof settings.muted !== "boolean" ||
      !Number.isFinite(settings.volume) ||
      settings.volume < 0 ||
      settings.volume > 1
    ) {
      throw new TypeError("AudioManager requires valid mute and volume settings.");
    }
    if (typeof contextFactory !== "function" || typeof onStatus !== "function" ||
        typeof onError !== "function") {
      throw new TypeError("AudioManager callbacks and context factory must be functions.");
    }

    this.settings = settings;
    this.contextFactory = contextFactory;
    this.onStatus = onStatus;
    this.onError = onError;
    this.context = null;
    this.masterGain = null;
    this.ambientNodes = null;
    this.chargingNodes = null;
    this.chargingRequested = false;
    this.gameplayPaused = false;
    this.stepTimer = 0;
    this.gestureTarget = null;
    this.disposed = false;
    this.onUserGesture = () => {
      if (!this.context || this.context.state !== "running") {
        this.unlock();
      }
    };
  }

  attachTo(target) {
    this.ensureActive();
    if (!target || typeof target.addEventListener !== "function") {
      throw new TypeError("AudioManager requires an event target for audio activation.");
    }
    if (this.gestureTarget) {
      return;
    }
    this.gestureTarget = target;
    target.addEventListener("pointerdown", this.onUserGesture);
    target.addEventListener("keydown", this.onUserGesture);
  }

  async unlock() {
    this.ensureActive();
    if (!this.context) {
      try {
        this.context = this.contextFactory();
        if (!this.context) {
          this.onStatus("AUDIO UNSUPPORTED");
          this.removeGestureListeners();
          return false;
        }
        this.masterGain = this.context.createGain();
        this.masterGain.connect(this.context.destination);
      } catch (error) {
        this.context = null;
        this.masterGain = null;
        this.onError(error);
        this.onStatus("AUDIO UNAVAILABLE");
        return false;
      }
    }

    if (this.context.state !== "running") {
      try {
        await this.context.resume();
      } catch (error) {
        this.onStatus("INTERACT TO ENABLE AUDIO");
        return false;
      }
    }

    this.applySettings();
    if (!this.settings.muted) {
      this.startAmbience();
      if (this.chargingRequested && !this.gameplayPaused) {
        this.startChargingLoop();
      }
    }
    this.onStatus(this.settings.muted ? "AUDIO MUTED" : "AUDIO ONLINE");
    return true;
  }

  applySettings() {
    this.ensureActive();
    if (
      typeof this.settings.muted !== "boolean" ||
      !Number.isFinite(this.settings.volume) ||
      this.settings.volume < 0 ||
      this.settings.volume > 1
    ) {
      throw new RangeError("Audio settings must use a mute flag and volume from zero to one.");
    }
    if (this.masterGain && this.context) {
      const targetVolume = this.settings.muted ? 0 : this.settings.volume;
      this.masterGain.gain.setTargetAtTime(
        targetVolume,
        this.context.currentTime,
        0.025,
      );
    }
    if (this.settings.muted) {
      this.stopAmbience();
      this.stopChargingLoop();
      this.onStatus("AUDIO MUTED");
    } else if (this.context?.state === "running") {
      this.startAmbience();
      if (this.chargingRequested && !this.gameplayPaused) {
        this.startChargingLoop();
      }
      this.onStatus("AUDIO ONLINE");
    }
  }

  play(cueName) {
    const recipe = CUE_RECIPES[cueName];
    if (!recipe) {
      throw new RangeError(`Unknown audio cue "${cueName}".`);
    }
    if (
      !this.context ||
      this.context.state !== "running" ||
      this.settings.muted
    ) {
      return false;
    }

    for (const note of recipe) {
      this.playTone(note);
    }
    return true;
  }

  playTone({ frequency, endFrequency = frequency, duration, delay = 0, type, level }) {
    const startTime = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        endFrequency,
        startTime + duration,
      );
    }
    envelope.gain.setValueAtTime(0, startTime);
    envelope.gain.linearRampToValueAtTime(level, startTime + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(envelope);
    envelope.connect(this.masterGain);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.01);
  }

  startAmbience() {
    if (!this.context || this.ambientNodes || this.settings.muted) {
      return;
    }

    const nodes = [];
    for (const [frequency, level] of [[48, 0.009], [73, 0.004]]) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = level;
      oscillator.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start();
      nodes.push({ oscillator, gain });
    }
    this.ambientNodes = nodes;
  }

  stopAmbience() {
    if (!this.ambientNodes || !this.context) {
      return;
    }
    for (const { oscillator, gain } of this.ambientNodes) {
      gain.gain.setTargetAtTime(0, this.context.currentTime, 0.04);
      oscillator.stop(this.context.currentTime + 0.15);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    }
    this.ambientNodes = null;
  }

  setCharging(enabled) {
    if (typeof enabled !== "boolean") {
      throw new TypeError("Audio charging state must be boolean.");
    }
    this.chargingRequested = enabled;
    if (enabled && !this.gameplayPaused && !this.settings.muted) {
      this.startChargingLoop();
    } else {
      this.stopChargingLoop();
    }
  }

  startChargingLoop() {
    if (
      !this.context ||
      this.context.state !== "running" ||
      this.chargingNodes ||
      this.settings.muted ||
      this.gameplayPaused
    ) {
      return;
    }
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = 92;
    gain.gain.value = 0.012;
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    oscillator.start();
    this.chargingNodes = { oscillator, gain };
  }

  stopChargingLoop() {
    if (!this.chargingNodes || !this.context) {
      return;
    }
    const { oscillator, gain } = this.chargingNodes;
    gain.gain.setTargetAtTime(0, this.context.currentTime, 0.035);
    oscillator.stop(this.context.currentTime + 0.12);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    this.chargingNodes = null;
  }

  pauseGameplay() {
    this.gameplayPaused = true;
    this.stepTimer = 0;
    this.stopChargingLoop();
  }

  resumeGameplay() {
    this.gameplayPaused = false;
    if (this.chargingRequested && !this.settings.muted) {
      this.startChargingLoop();
    }
  }

  updateMovement(player, deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new RangeError("Audio movement deltaTime must be non-negative and finite.");
    }
    if (
      !player ||
      player.state !== "walking" ||
      this.gameplayPaused ||
      this.settings.muted
    ) {
      this.stepTimer = 0;
      return;
    }

    this.stepTimer += deltaTime;
    if (this.stepTimer >= 0.34) {
      this.stepTimer %= 0.34;
      this.play("playerStep");
    }
  }

  resetMovement() {
    this.stepTimer = 0;
  }

  removeGestureListeners() {
    if (!this.gestureTarget) {
      return;
    }
    this.gestureTarget.removeEventListener("pointerdown", this.onUserGesture);
    this.gestureTarget.removeEventListener("keydown", this.onUserGesture);
    this.gestureTarget = null;
  }

  ensureActive() {
    if (this.disposed) {
      throw new Error("A disposed AudioManager cannot be used.");
    }
  }

  dispose() {
    if (this.disposed) {
      return;
    }
    this.removeGestureListeners();
    this.stopAmbience();
    this.stopChargingLoop();
    if (this.context && this.context.state !== "closed") {
      void this.context.close().catch(this.onError);
    }
    this.context = null;
    this.masterGain = null;
    this.disposed = true;
  }
}
