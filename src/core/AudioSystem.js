/**
 * @fileoverview Procedural Web Audio sound engine for Dynamo Hypsometer.
 * Generates steam hiss, dynamo pulse chords, brass bell chimes, overheat ticks,
 * and impact rattles without requiring external audio files.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class AudioSystem {
    constructor(muted) {
      this.muted = Boolean(muted);
      this.ctx = null;
      this.noiseBuffer = null;
      this.masterGain = null;
      this.burnerGain = null;
      this.burnerFilter = null;
      this.burnerSource = null;
      this._unlocked = false;
      this._lastTick = 0;
      this.musicGain = null;
      this.musicTimer = null;
      this.musicStep = 0;
    }

    unlock() {
      if (this._unlocked) {
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.42;
        this.masterGain.connect(this.ctx.destination);

        // Reusable white noise buffer for steam / burner effects
        const bufferSize = this.ctx.sampleRate * 1.5;
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        // Continuous soft burner loop (muted by gain until throttle is held)
        this.burnerSource = this.ctx.createBufferSource();
        this.burnerSource.buffer = this.noiseBuffer;
        this.burnerSource.loop = true;

        this.burnerFilter = this.ctx.createBiquadFilter();
        this.burnerFilter.type = "bandpass";
        this.burnerFilter.frequency.value = 340;
        this.burnerFilter.Q.value = 1.1;

        this.burnerGain = this.ctx.createGain();
        this.burnerGain.gain.value = 0;

        this.burnerSource.connect(this.burnerFilter);
        this.burnerFilter.connect(this.burnerGain);
        this.burnerGain.connect(this.masterGain);
        this.burnerSource.start();

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.035;
        this.musicGain.connect(this.masterGain);

        this._unlocked = true;
        this.startMusic();
      } catch (_err) {
        // Web Audio blocked or unavailable
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
      }
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime, 0.08);
      }
    }

    startMusic() {
      if (!this.ctx || this.musicTimer) return;
      const melody = [110, 146.83, 164.81, 146.83, 130.81, 164.81, 196, 164.81];
      this.musicTimer = global.setInterval(() => {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        const freq = melody[this.musicStep++ % melody.length];
        this._playTone(freq, freq, 0.72, "triangle", 0.08, now, this.musicGain);
        this._playTone(freq * 2, freq * 2, 0.42, "sine", 0.025, now + 0.08, this.musicGain);
      }, 520);
    }

    playMechanical(mechanism) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (mechanism === "flywheel") {
        this._playTone(74, 118, 0.22, "sawtooth", 0.12, now);
        this._playTone(148, 222, 0.16, "triangle", 0.1, now + 0.03);
      } else if (mechanism === "bridge") {
        this._playTone(220, 440, 0.18, "square", 0.11, now);
        this._playTone(880, 660, 0.26, "triangle", 0.11, now + 0.05);
      }
    }

    setBurnerLevel(active, tempRatio) {
      if (!this.burnerGain || !this.ctx) return;
      const now = this.ctx.currentTime;
      const targetGain = active ? 0.14 + tempRatio * 0.1 : 0;
      const targetFreq = 260 + tempRatio * 560;
      this.burnerGain.gain.setTargetAtTime(targetGain, now, 0.06);
      this.burnerFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    }

    playSteamPulse(sweetSpot) {
      if (!this.ctx || this.muted || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      // Pressurized steam burst
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(sweetSpot ? 1400 : 880, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + (sweetSpot ? 0.42 : 0.24));
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(sweetSpot ? 0.45 : 0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (sweetSpot ? 0.48 : 0.26));

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.52);

      // Dynamo turbine harmonic chime when venting inside the boiling sweet spot
      if (sweetSpot) {
        this._playTone(440, 880, 0.34, "triangle", 0.22, now);
        this._playTone(659.25, 987.77, 0.38, "sine", 0.16, now + 0.03);
      } else {
        this._playTone(220, 140, 0.16, "sine", 0.12, now);
      }
    }

    playCollect(kind) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (kind === "gear") {
        this._playTone(784, 1046.5, 0.18, "triangle", 0.19, now);
        this._playTone(1174.66, 1174.66, 0.16, "sine", 0.12, now + 0.04);
      } else if (kind === "coal") {
        this._playTone(320, 520, 0.16, "sawtooth", 0.08, now);
      } else if (kind === "coolant") {
        this._playTone(987.77, 659.25, 0.22, "sine", 0.16, now);
      } else if (kind === "beacon") {
        // Brass survey bell arpeggio
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          this._playTone(n, n, 0.32, "triangle", 0.16, now + idx * 0.055);
        });
      }
    }

    playImpact() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._playTone(165, 58, 0.26, "sawtooth", 0.28, now);
      this._playTone(98, 42, 0.32, "square", 0.12, now + 0.02);

      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 520;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
        src.stop(now + 0.24);
      }
    }

    playOverheatTick() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this._lastTick < 0.26) return;
      this._lastTick = now;
      this._playTone(920, 740, 0.06, "square", 0.07, now);
    }

    playZoneUp() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const chord = [392.0, 493.88, 587.33, 783.99];
      chord.forEach((freq, i) => {
        this._playTone(freq, freq * 1.005, 0.45, "triangle", 0.13, now + i * 0.07);
      });
    }

    playGameOver() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._playTone(392, 293.66, 0.35, "triangle", 0.18, now);
      this._playTone(293.66, 220, 0.45, "triangle", 0.16, now + 0.18);
      this._playTone(196, 130.81, 0.65, "sine", 0.2, now + 0.36);
    }

    _playTone(startFreq, endFreq, duration, type, volume, startTime, destination) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, startTime);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
      }
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(destination || this.masterGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }
  }

  NS.AudioSystem = AudioSystem;
})(window);
