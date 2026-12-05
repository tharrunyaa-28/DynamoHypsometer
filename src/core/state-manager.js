export class StateManager {
  constructor() {
    this.states = new Map();
    this.currentName = null;
    this.currentState = null;
    this.disposed = false;
  }

  register(name, state) {
    this.ensureActive();
    if (!name || !state || typeof state !== "object") {
      throw new TypeError("A state name and state object are required.");
    }
    if (this.states.has(name)) {
      throw new Error(`A state named "${name}" is already registered.`);
    }
    this.states.set(name, state);
  }

  changeTo(name) {
    this.ensureActive();
    const nextState = this.states.get(name);
    if (!nextState) {
      throw new Error(`No state named "${name}" is registered.`);
    }
    if (nextState === this.currentState) {
      return;
    }

    this.currentState?.exit?.();
    this.currentName = name;
    this.currentState = nextState;
    this.currentState.enter?.();
  }

  update(deltaTime, elapsedTime) {
    this.currentState?.update?.(deltaTime, elapsedTime);
  }

  render(renderer) {
    this.currentState?.render?.(renderer);
  }

  ensureActive() {
    if (this.disposed) {
      throw new Error("A disposed state manager cannot be used.");
    }
  }

  dispose() {
    if (this.disposed) {
      return;
    }

    this.currentState?.exit?.();
    this.currentName = null;
    this.currentState = null;
    this.states.clear();
    this.disposed = true;
  }
}
