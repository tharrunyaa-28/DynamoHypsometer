# Dynamo Hypsometer

**G1487 — Arcade Puzzle**

Phase 01 establishes the responsive HTML5 Canvas title screen. Phase 02 adds a
modular game architecture while keeping the title screen as the active state.
Phase 03 adds reusable rendering and camera tools. Phase 04 adds an original
hydroelectric turbine-pit environment, shown from **Start Game** as a static
preview. The project uses a logical 1280 × 720 canvas and does not include
gameplay or player physics.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static
HTTP server. The project has no package or runtime dependencies.

## Project layout

- `index.html`, `style.css` — accessible title screen and responsive layout
- `src/config.js` — centralized display and loop configuration
- `src/core/` — game controller, loop, input, assets, state, camera, and Canvas
  rendering utilities
- `src/entities/` — reusable industrial machine, pipe, platform, and turbine drawings
- `src/systems/` — reusable industrial environment rendering functions
- `src/levels/` — static turbine-pit level state
- `src/ui/` — title-screen state and menu interactions
- `src/utils/` — reserved for shared utilities
- `src/main.js` — application initialization and lifecycle cleanup
- `assets/` — image and audio assets
- `tests/` — core architecture tests (`node --test`)

**Start Game** opens the static turbine-pit environment preview; movement and
other gameplay mechanics are not implemented. **Instructions** opens a note
explaining that controls will be introduced later.
The renderer preserves a 16:9 display ratio, maps pointer coordinates to its
logical canvas space, and exposes an opt-in debug grid via `renderer.setDebugGrid(true)`.
The environment preview uses original Canvas shapes without external runtime
image dependencies; **Back to Title** returns to the title screen.
