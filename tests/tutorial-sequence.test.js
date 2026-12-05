import assert from "node:assert/strict";
import test from "node:test";
import { createGuidedStarterTutorial } from "../src/levels/guided-starter-tutorial.js";
import { TutorialSequence } from "../src/levels/tutorial-sequence.js";

test("TutorialSequence advances one completed step at a time and resets", () => {
  const tutorial = new TutorialSequence([
    {
      id: "move",
      objective: "Move",
      instructions: "Move left or right.",
      isComplete: ({ moved }) => moved,
    },
    {
      id: "jump",
      objective: "Jump",
      instructions: "Press jump.",
      isComplete: ({ jumped }) => jumped,
    },
  ]);

  assert.equal(tutorial.currentStep.id, "move");
  assert.equal(tutorial.update({ moved: false, jumped: true }), false);
  assert.equal(tutorial.currentStep.id, "move");
  assert.equal(tutorial.update({ moved: true, jumped: true }), false);
  assert.equal(tutorial.currentStep.id, "jump");
  assert.equal(tutorial.update({ moved: true, jumped: true }), true);
  assert.equal(tutorial.isComplete, true);

  tutorial.reset();
  assert.equal(tutorial.completedCount, 0);
  assert.equal(tutorial.currentStep.id, "move");
});

test("Guided starter tutorial gates exit behind the bridge and all preceding steps", () => {
  const tutorial = createGuidedStarterTutorial(120, 30);
  const progress = {
    player: { x: 120, width: 38, height: 58, jumpCount: 0, y: 466 },
    flywheel: { active: false, canPlayerInteract: () => false },
    coil: { active: false, energy: 0, canPlayerInteract: () => false },
    hypsometer: {
      sourceId: "west-deck",
      targetId: "upper-east-shelf",
      hasSuccessfulMeasurement: () => false,
    },
    bridge: null,
    atExit: true,
    exitUnlocked: false,
  };
  const completeStep = (update) => {
    Object.assign(progress, update);
    assert.equal(tutorial.update(progress), false);
  };

  completeStep({ player: { ...progress.player, x: 190 } });
  completeStep({ player: { ...progress.player, jumpCount: 1 } });
  completeStep({ flywheel: { active: false, canPlayerInteract: () => true } });
  completeStep({ flywheel: { active: true, canPlayerInteract: () => true } });
  completeStep({ coil: { active: true, energy: 0, canPlayerInteract: () => true } });
  completeStep({ coil: { active: true, energy: 30, canPlayerInteract: () => true } });
  completeStep({
    hypsometer: {
      ...progress.hypsometer,
      hasSuccessfulMeasurement: () => true,
    },
  });
  completeStep({ bridge: { isStable: true, target: { x: 780, y: 426 } } });
  completeStep({
    player: { ...progress.player, x: 780, y: 368 },
    bridge: { isStable: true, target: { x: 780, y: 426 } },
  });

  assert.equal(tutorial.currentStep.id, "reach-exit");
  assert.equal(tutorial.update({ ...progress, atExit: true, exitUnlocked: false }), false);
  assert.equal(tutorial.update({ ...progress, atExit: true, exitUnlocked: true }), true);
});
