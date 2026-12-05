import { GAME_CONFIG } from "../config.js";
import { createGuidedStarterTutorial } from "./guided-starter-tutorial.js";
import { IndustrialTurbinePitState } from "./industrial-turbine-pit.js";
import { TURBINE_PIT_LAYOUT } from "./turbine-pit-layout.js";

const spawn = Object.freeze({ ...TURBINE_PIT_LAYOUT.spawn, x: 120 });

export class GuidedStarterLevelState extends IndustrialTurbinePitState {
  constructor(controls) {
    super({
      ...controls,
      levelName: "LEVEL 1 / GUIDED STARTER",
      subtitle: "CALM TUTORIAL ENVIRONMENT",
      warning: "TRAINING MODE / TORQUE HAZARDS DISABLED",
      instructions: "A / D MOVE · W / SPACE JUMP · E DRIVE · SHIFT + E REVERSE · F COIL · M SCAN · R RESTART · DRAG BLOCKS",
      spawn,
      tutorial: createGuidedStarterTutorial(
        spawn.x,
        TURBINE_PIT_LAYOUT.elevation.energyCost,
      ),
      torqueHazardConfig: {
        ...GAME_CONFIG.environment.torqueHazard,
        enabled: false,
      },
    });
  }
}
