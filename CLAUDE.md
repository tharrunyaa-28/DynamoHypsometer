# Project Instructions

## Project

Dynamo Hypsometer (G1487) is a browser-based arcade puzzle game. Phase 01
establishes the title screen; Phase 02 adds modular core architecture; Phase 03
adds Canvas drawing, layered rendering, and fixed-camera coordinate mapping;
Phase 04 adds the hydroelectric turbine-pit environment; Phase 05 adds a player
character with basic movement and jumping. Do not introduce additional gameplay
or player mechanics beyond the current phase's scope. Phase 06 adds player
physics and collision; Phase 07 adds an interactive flywheel; Phase 08 adds a
connected energy coil; Phase 09 adds energy-gated hypsometer measurements;
Phase 10 adds polarity blocks and measurement-gated bridge validation. Phase 11
adds validated bridge formation, stability states, and walkable slope collision.
Phase 12 adds configurable torque warnings, backspin hazards, and safe measurement
windows with automatic recovery. Phase 13 adds a DOM-based, real-time industrial
HUD that remains separate from world rendering. Phase 14 adds a guided starter
level with sequential tutorial objectives, calm machinery, bridge traversal,
and a gated exit while preserving turbine-pit free play.
Phase 15 adds the split-lane dual-target challenge. Phase 16 adds centralized
main-menu, level-select, playing, pause, level-complete, and Game Over states,
with persistent level unlock progress. Game Over remains available without an
automatic failure trigger.
Phase 17 adds user-gesture-gated Web Audio and Canvas-based gameplay effects.
Phase 18 adds keyboard/mouse UX polish, dedicated instructions and controls
screens, restart and flywheel reversal shortcuts, menu-return confirmation, and
safe focus-loss handling.
Implement later phase mechanics only when explicitly requested.

## Constraints

- Keep the logical Canvas resolution at 1280 × 720 and scale it responsively.
- Do not add gameplay mechanics or player physics until a later phase explicitly requests them.
- Preserve accessible HTML controls and keep menu actions usable by keyboard.
- Prefer dependency-free browser APIs and keep changes focused on the request.
- Keep `README.md` and `PHASE_PROGRESS.md` accurate when project scope changes.

## Structure

- `src/config.js` holds centralized game configuration.
- `src/core/` owns the game controller, loop, input, assets, audio, state,
  progress, camera, Canvas drawing utilities, and layered renderer.
- `src/ui/` owns title/menu, level selection, navigation screens, and HUD controls.
- `src/entities/` holds reusable scene components; `src/systems/` holds environment
  rendering; `src/levels/` holds level states; `src/utils/` holds shared helpers.
- `src/main.js` initializes the app and connects lifecycle cleanup.
- `assets/images/` and `assets/audio/` hold game media.
- `tests/` is reserved for automated tests.

## Validation

Run `node --test` for core tests. Run the app in a modern browser and verify
initialization, animation loop operation, module imports, title-screen controls,
responsive 16:9 Canvas scaling, pointer coordinates, debug rendering, cleanup,
environment geometry and visibility, player movement and state changes, and
player rendering, responsive layout, and browser console before completing a phase.
For player physics, also verify acceleration, friction, landing, platform side
and underside collisions, double-jump prevention, fall detection, and respawn.
For the flywheel, verify rotation, interaction distance, activation, direction
changes, and displayed speed.
For the coil, verify flywheel-linked generation, the minimum operating speed,
capacity limits, energy consumption, and insufficient-energy feedback.
For measurements, verify meter-based elevation calculations, scan progress,
energy gating and consumption, result storage, and invalid input rejection.
For polarity blocks, verify pointer selection and dragging, terminal snapping,
collision rejection, opposite-polarity validation, and the measurement gate.
For bridges, verify measurement/elevation compatibility, animated formation,
stable-only collision, unstable recovery, and player traversal.
For torque hazards, verify warning/hazard/recovery timing, flywheel backspin,
measurement blocking/interruption, bridge instability, and reset safety.
For the gameplay HUD, verify all live state fields, DOM/world separation,
readability, and compatibility with each level state.
For the guided starter level, verify sequential tutorial progression,
measurement and bridge completion, locked-exit gating, full player traversal,
the level-complete screen, restart/title navigation, and free-play compatibility.
For state navigation, verify level locks and persistent unlocks, pause/resume
without gameplay updates, restart behavior, completion navigation, and that
Game Over has no automatic trigger.
For audio and effects, verify user-gesture activation, mute/volume controls,
gameplay cues, pause/resume behavior, and graceful operation without Web Audio.
For controls and UX, verify the instructions and controls screens and keyboard
focus, R restart, Shift+E flywheel reversal, menu-return confirmation, scaled
pointer hover/drag, browser focus-loss pause, and cleared input state.
