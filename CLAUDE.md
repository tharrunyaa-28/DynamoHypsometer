# Project Instructions

## Project

Dynamo Hypsometer (G1487) is a browser-based arcade puzzle game. Phase 01
establishes the title screen; Phase 02 adds modular core architecture; Phase 03
adds Canvas drawing, layered rendering, and fixed-camera coordinate mapping.
Do not introduce gameplay or player physics until a later phase requests them.

## Constraints

- Keep the logical Canvas resolution at 1280 × 720 and scale it responsively.
- Do not add gameplay mechanics or player physics until a later phase explicitly requests them.
- Preserve accessible HTML controls and keep menu actions usable by keyboard.
- Prefer dependency-free browser APIs and keep changes focused on the request.
- Keep `README.md` and `PHASE_PROGRESS.md` accurate when project scope changes.

## Structure

- `src/config.js` holds centralized game configuration.
- `src/core/` owns the game controller, loop, input, assets, state, camera, Canvas
  drawing utilities, and layered renderer.
- `src/ui/` owns title-screen state and menu controls.
- `src/entities/`, `src/systems/`, `src/levels/`, and `src/utils/` are reserved module areas.
- `src/main.js` initializes the app and connects lifecycle cleanup.
- `assets/images/` and `assets/audio/` hold game media.
- `tests/` is reserved for automated tests.

## Validation

Run `node --test` for core tests. Run the app in a modern browser and verify
initialization, animation loop operation, module imports, title-screen controls,
responsive 16:9 Canvas scaling, pointer coordinates, debug rendering, cleanup,
and browser console before completing a phase.
