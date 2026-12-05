# Dynamo Hypsometer

**G1487 — Arcade Puzzle**

Phase 01 establishes the responsive HTML5 Canvas title screen. Phase 02 adds a
modular game architecture while keeping the title screen as the active state.
The project uses a logical 1280 × 720 canvas and does not include gameplay or
player physics.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static
HTTP server. The project has no package or runtime dependencies.

## Project layout

- `index.html`, `style.css` — accessible title screen and responsive layout
- `src/config.js` — centralized display and loop configuration
- `src/core/` — game controller, loop, input, assets, state, camera, and Canvas
  rendering utilities
- `src/ui/` — title-screen state and menu interactions
- `src/entities/`, `src/systems/`, `src/levels/`, `src/utils/` — reserved module areas
- `src/main.js` — application initialization and lifecycle cleanup
- `assets/` — image and audio assets
- `tests/` — core architecture tests (`node --test`)

The **Start Game** button reports that gameplay is not yet available.
**Instructions** opens a note explaining that controls will be introduced later.
The renderer preserves a 16:9 display ratio, maps pointer coordinates to its
logical canvas space, and exposes an opt-in debug grid via `renderer.setDebugGrid(true)`.
