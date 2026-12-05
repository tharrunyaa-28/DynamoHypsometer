import { TutorialSequence } from "./tutorial-sequence.js";

export function createGuidedStarterTutorial(startX, energyCost) {
  if (!Number.isFinite(startX) || !Number.isFinite(energyCost) || energyCost <= 0) {
    throw new RangeError("Guided starter tutorial requires a valid spawn and energy cost.");
  }

  return new TutorialSequence([
    {
      id: "move",
      objective: "MOVE ACROSS THE START DECK",
      instructions: "A/D or the arrow keys move. Travel 70 units from your spawn.",
      isComplete: ({ player }) => Math.abs(player.x - startX) >= 70,
    },
    {
      id: "jump",
      objective: "PRACTICE JUMPING",
      instructions: "Press W, Up Arrow, or Space to jump.",
      isComplete: ({ player }) => player.jumpCount > 0,
    },
    {
      id: "approach-flywheel",
      objective: "APPROACH THE FLYWHEEL",
      instructions: "Move close to the flywheel on the west deck.",
      isComplete: ({ player, flywheel }) => flywheel.canPlayerInteract(player),
    },
    {
      id: "activate-flywheel",
      objective: "START THE FLYWHEEL",
      instructions: "Press E near the flywheel to start it.",
      isComplete: ({ flywheel }) => flywheel.active,
    },
    {
      id: "activate-coil",
      objective: "ACTIVATE THE COIL",
      instructions: "Move to the coil and press F to connect it.",
      isComplete: ({ player, coil }) => coil.active && coil.canPlayerInteract(player),
    },
    {
      id: "charge-coil",
      objective: "GENERATE COIL ENERGY",
      instructions: `Keep the flywheel running until the coil stores ${energyCost} E.`,
      isComplete: ({ coil }) => coil.energy >= energyCost,
    },
    {
      id: "measure-elevations",
      objective: "MEASURE THE ELEVATION DIFFERENCE",
      instructions: "Press M to scan from the west deck to the upper-east shelf.",
      isComplete: ({ hypsometer }) =>
        hypsometer.hasSuccessfulMeasurement(
          hypsometer.sourceId,
          hypsometer.targetId,
        ),
    },
    {
      id: "form-bridge",
      objective: "FORM A STABLE POLARITY BRIDGE",
      instructions: "Drag + and − blocks to opposite terminals; wait for stable formation.",
      isComplete: ({ bridge }) => bridge?.isStable === true,
    },
    {
      id: "cross-bridge",
      objective: "CROSS THE STABLE BRIDGE",
      instructions: "Walk right across the blue bridge to the upper-east shelf.",
      isComplete: ({ player, bridge }) =>
        bridge?.isStable === true &&
        player.x + player.width / 2 >= bridge.target.x + 16 &&
        player.y + player.height <= bridge.target.y + 2,
    },
    {
      id: "reach-exit",
      objective: "REACH THE UNLOCKED EXIT",
      instructions: "Follow the east deck to the unlocked level exit.",
      isComplete: ({ atExit, exitUnlocked }) => atExit && exitUnlocked,
    },
  ]);
}
