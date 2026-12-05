# Project Instructions

## Project

Dynamo Hypsometer (G1487) is a browser-based arcade puzzle game. Phase 01 is
limited to initializing the project and implementing its title screen.

## Constraints

- Keep the logical Canvas resolution at 1280 × 720 and scale it responsively.
- Do not add gameplay mechanics until a later phase explicitly requests them.
- Preserve accessible HTML controls and keep menu actions usable by keyboard.
- Prefer dependency-free browser APIs and keep changes focused on the request.
- Keep `README.md` and `PHASE_PROGRESS.md` accurate when project scope changes.

## Structure

- `src/config.js` holds shared display configuration.
- `src/game.js` owns Canvas sizing and rendering.
- `src/main.js` initializes the app and connects title-screen controls.
- `assets/images/` and `assets/audio/` hold game media.
- `tests/` is reserved for automated tests.

## Validation

Run the app in a modern browser and verify the title screen, menu controls,
responsive Canvas scaling, and browser console before completing a phase.
