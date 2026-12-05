import assert from "node:assert/strict";
import test from "node:test";
import { AudioManager } from "../src/core/audio-manager.js";

class MockAudioParam {
  constructor(value = 0) {
    this.value = value;
  }

  setValueAtTime(value) {
    this.value = value;
  }

  linearRampToValueAtTime(value) {
    this.value = value;
  }

  exponentialRampToValueAtTime(value) {
    this.value = value;
  }

  setTargetAtTime(value) {
    this.value = value;
  }
}

class MockNode {
  connect() {}
  disconnect() {}
}

class MockOscillator extends MockNode {
  constructor() {
    super();
    this.frequency = new MockAudioParam();
  }

  start() {
    this.started = true;
  }

  stop() {
    this.stopped = true;
  }
}

class MockGain extends MockNode {
  constructor() {
    super();
    this.gain = new MockAudioParam();
  }
}

class MockAudioContext {
  constructor() {
    this.state = "suspended";
    this.currentTime = 0;
    this.destination = {};
    this.oscillators = [];
    this.gains = [];
  }

  createGain() {
    const gain = new MockGain();
    this.gains.push(gain);
    return gain;
  }

  createOscillator() {
    const oscillator = new MockOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  async resume() {
    this.state = "running";
  }

  async close() {
    this.state = "closed";
  }
}

test("AudioManager unlocks on demand, synthesizes cues, and applies mute/volume", async () => {
  const context = new MockAudioContext();
  const settings = { muted: false, volume: 0.6 };
  const statuses = [];
  const manager = new AudioManager({
    settings,
    contextFactory: () => context,
    onStatus: (status) => statuses.push(status),
  });

  assert.equal(manager.play("measurement"), false);
  assert.equal(await manager.unlock(), true);
  assert.equal(context.oscillators.length, 2);
  assert.equal(manager.play("measurement"), true);
  assert.equal(context.oscillators.length, 4);
  assert.equal(statuses.at(-1), "AUDIO ONLINE");

  settings.volume = 0.35;
  manager.applySettings();
  assert.equal(manager.masterGain.gain.value, 0.35);
  settings.muted = true;
  manager.applySettings();
  assert.equal(manager.masterGain.gain.value, 0);
  assert.equal(manager.play("blockSelection"), false);
  assert.equal(statuses.at(-1), "AUDIO MUTED");
  assert.throws(() => manager.play("missing"), /Unknown audio cue/);

  manager.dispose();
});

test("AudioManager keeps charging sound synchronized with pause and mute state", async () => {
  const context = new MockAudioContext();
  const settings = { muted: false, volume: 0.7 };
  const manager = new AudioManager({ settings, contextFactory: () => context });
  await manager.unlock();

  manager.setCharging(true);
  assert.ok(manager.chargingNodes);
  manager.pauseGameplay();
  assert.equal(manager.chargingNodes, null);
  manager.resumeGameplay();
  assert.ok(manager.chargingNodes);

  settings.muted = true;
  manager.applySettings();
  assert.equal(manager.chargingNodes, null);
  settings.muted = false;
  manager.applySettings();
  assert.ok(manager.chargingNodes);
  manager.setCharging(false);
  assert.equal(manager.chargingNodes, null);
  manager.dispose();
});

test("AudioManager reports unsupported browser audio without breaking the game", async () => {
  const statuses = [];
  const manager = new AudioManager({
    settings: { muted: false, volume: 0.5 },
    contextFactory: () => null,
    onStatus: (status) => statuses.push(status),
  });

  assert.equal(await manager.unlock(), false);
  assert.equal(statuses.at(-1), "AUDIO UNSUPPORTED");
  manager.dispose();
});
