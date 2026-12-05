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
bridge, hazard, and objective status. Phase 14 adds a calm, guided first level
with progressive objectives, a measurement-gated bridge, a locked exit, and a
completion screen; the original turbine pit remains available as free play.
Phase 15 adds a faster split-lane challenge with two independent elevation
scans, polarity pairs, measured bridges, and an exit gated on both routes.
Phase 16 adds centralized main-menu, level-select, playing, pause, level-complete,
and Game Over navigation. Level 2 unlocks after Level 1 completion and that
progress is saved locally; Game Over has no automatic trigger yet.
Phase 17 adds synthesized Web Audio ambience and gameplay cues, accessible mute
and volume controls, plus Canvas effects for machine operation, scanning,
polarity, torque warnings, bridge formation, and victory.
Phase 18 adds dedicated instructions and controls screens, keyboard restart and
flywheel reversal bindings, confirmation before leaving a run, and focus-loss
input cleanup.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static
HTTP server. The project has no package or runtime dependencies.

## Project layout

- `index.html`, `style.css` — accessible title screen and responsive layout
- `src/config.js` — centralized display and loop configuration
- `src/core/` — game controller, loop, input, assets, audio, state, progress,
  camera, and Canvas rendering utilities
- `src/entities/` — reusable player, machinery, polarity blocks, and bridge
- `src/systems/` — reusable industrial environment rendering functions
- `src/levels/` — free-play, guided, and dual-target level states, tutorials, and platform layouts
- `src/ui/` — menu, level selection, navigation screens, and gameplay HUD
- `src/utils/` — shared collision and geometry helpers
- `src/main.js` — application initialization and lifecycle cleanup
- `assets/` — image and audio assets
- `tests/` — architecture, environment, rendering, and player tests (`node --test`)

Choose **Start Game** for the guided starter or **Level Select** for the guided
starter, turbine-pit free play, or the unlocked Level 2 dual-target challenge.
Level 2 unlocks after completing Level 1 and remains unlocked across visits.
Both modes use **A/D** or **Left/Right Arrow** to move and **W**, **Up Arrow**,
or **Space** to jump. Press **E** near the flywheel to start or stop it,
**Shift+E** nearby to reverse its direction, and **F** near the coil to enable
or disable charging. Press **R** to restart the current level. Energy
accumulates only while the connected flywheel exceeds the coil's minimum
operating speed. Press **M** to measure the configured west-deck
to upper-east-shelf elevation difference after charging the coil. Drag
opposite-polarity blocks to the west/east terminals; the measurement must match
both terminal elevations. Wait for bridge formation to finish before crossing.
Incomplete or unstable bridges do not provide player collision. The separate
HUD reports player, flywheel, coil, measurement, bridge, hazard, and objective
status.

The guided starter walks through movement, jumping, flywheel activation, coil
charging, measurement, bridge formation, and traversal. Torque hazards are
disabled for training. The exit unlocks only after the required objectives are
complete; reach it to finish the level. Turbine-pit free play retains the
standard torque warnings and recovery behavior.
In Level 2, measure the lower and upper targets separately, snap each target's
own opposite-polarity blocks, and complete both bridges before heading to the
exit. Its shorter safe windows require each scan to finish before the next
torque warning.
Press **Escape** to pause or resume; pause also offers restart and return to the
main menu. Returning to the menu during a run asks for confirmation. Losing
browser focus clears held input and pauses active gameplay. A completed level
offers restart, next-level navigation when available, and main-menu navigation.
Game Over is registered for future use but does not currently trigger
automatically. **Instructions** opens the gameplay guide, **Controls** opens the
full keyboard and mouse map, and **Audio Settings** controls mute and master
volume.
Audio is synthesized with Web Audio
after a user gesture and does not require external audio files.
Movement uses acceleration and friction; the explorer lands on platforms,
collides with their sides and undersides, and respawns after falling out of the
level.
The renderer preserves a 16:9 display ratio, maps pointer coordinates to its
logical canvas space, and exposes an opt-in debug grid via `renderer.setDebugGrid(true)`.
The turbine pit and explorer are original Canvas artwork without external
runtime image dependencies.
