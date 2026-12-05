# Dynamo Hypsometer

**G1487 — Arcade Puzzle**

Phase 01 establishes the responsive HTML5 Canvas title screen. Phase 02 adds a
modular game architecture while keeping the title screen as the active state.
Phase 03 adds reusable rendering and camera tools. Phase 04 adds an original
hydroelectric turbine-pit environment; Phase 05 adds a Canvas-rendered explorer
with basic platform movement and jumping. The project uses a logical 1280 × 720
canvas. Phase 06 adds delta-time-based player physics, platform collision, and
fall respawn. Phase 07 adds the interactive, configurable flywheel. Phase 08
connects an energy coil to flywheel speed. Phase 09 adds energy-gated elevation
scanning and records successful measurement results. Phase 10 adds draggable,
polarity-checked bridge blocks. Phase 11 forms a measured, opposite-polarity
bridge with an animated stable state and player collision surface.
Phase 12 adds configurable torque warnings, a temporary flywheel backspin, and
measurement lockouts during unsafe windows; the bridge recovers when the
machine returns to normal.
Phase 13 adds a separate, live DOM HUD for player, machinery, measurement,
bridge, hazard, and objective status.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static
HTTP server. The project has no package or runtime dependencies.

## Project layout

- `index.html`, `style.css` — accessible title screen and responsive layout
- `src/config.js` — centralized display and loop configuration
- `src/core/` — game controller, loop, input, assets, state, camera, and Canvas
  rendering utilities
- `src/entities/` — reusable player, machinery, polarity blocks, and bridge
- `src/systems/` — reusable industrial environment rendering functions
- `src/levels/` — turbine-pit state and shared platform layout
- `src/ui/` — title-screen interactions and the gameplay HUD
- `src/utils/` — shared collision and geometry helpers
- `src/main.js` — application initialization and lifecycle cleanup
- `assets/` — image and audio assets
- `tests/` — architecture, environment, rendering, and player tests (`node --test`)

**Start Game** opens the turbine pit. Use **A/D** or **Left/Right Arrow** to move
and **W**, **Up Arrow**, or **Space** to jump. Press **E** near the flywheel to
start or stop it, **R** nearby to reverse its direction, and **F** near the coil
to enable or disable charging. Energy accumulates only while the connected
flywheel exceeds the coil's minimum operating speed. Press **M** to measure the
configured west-deck to upper-east-shelf elevation difference after charging
the coil. Drag opposite-polarity blocks to the west/east terminals; the
measurement must match both terminal elevations. Wait for bridge formation to
finish before crossing. Incomplete or unstable bridges do not provide player
collision. The separate HUD reports player, flywheel, coil, measurement, bridge,
hazard, and objective status. Torque warnings precede a temporary backspin;
wait for a safe window before starting a measurement. The machine and bridge
recover automatically.
**Back to Title** returns to the title screen. **Instructions** opens the
title-screen field notes.
Movement uses acceleration and friction; the explorer lands on platforms,
collides with their sides and undersides, and respawns after falling out of the
level.
The renderer preserves a 16:9 display ratio, maps pointer coordinates to its
logical canvas space, and exposes an opt-in debug grid via `renderer.setDebugGrid(true)`.
The turbine pit and explorer are original Canvas artwork without external
runtime image dependencies.
