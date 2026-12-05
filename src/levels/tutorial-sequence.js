export class TutorialSequence {
  constructor(steps) {
    if (!Array.isArray(steps) || steps.length === 0) {
      throw new TypeError("TutorialSequence requires at least one step.");
    }

    const stepIds = new Set();
    for (const step of steps) {
      if (
        !step ||
        typeof step.id !== "string" ||
        step.id.length === 0 ||
        stepIds.has(step.id) ||
        typeof step.objective !== "string" ||
        typeof step.instructions !== "string" ||
        typeof step.isComplete !== "function"
      ) {
        throw new TypeError("Tutorial steps require unique IDs, text, and a completion check.");
      }
      stepIds.add(step.id);
    }

    this.steps = [...steps];
    this.reset();
  }

  get currentStep() {
    return this.steps[this.index] ?? null;
  }

  get completedCount() {
    return this.index;
  }

  get isComplete() {
    return this.index >= this.steps.length;
  }

  update(progress) {
    if (!progress || typeof progress !== "object") {
      throw new TypeError("TutorialSequence requires progress data.");
    }
    const step = this.currentStep;
    if (!step) {
      return true;
    }
    const complete = step.isComplete(progress);
    if (typeof complete !== "boolean") {
      throw new TypeError(`Tutorial step "${step.id}" must return a boolean.`);
    }
    if (complete) {
      this.index += 1;
    }
    return this.isComplete;
  }

  reset() {
    this.index = 0;
  }
}
