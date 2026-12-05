# Dynamo Hypsometer

**G1487 — Arcade Puzzle**

## Overview

Dynamo Hypsometer is a dependency-free browser arcade puzzle game. Operate
industrial machinery, generate coil energy, measure elevation differences, and
build stable bridges from opposite-polarity blocks to reach each level exit.
The game renders an original industrial setting and explorer with Canvas at a
logical resolution of 1280 × 720, scaled responsively at a 16:9 ratio.

## Objective

Complete each story level to unlock the next one, progressing from the guided
starter through the five-span turbine core. In every challenge, power the
hypsometer, measure the required elevations, form the matching bridges, and
reach the unlocked exit. Existing Level 1 and Level 2 completion data remains
valid.

## Technology

- HTML5, CSS, and native JavaScript ES modules
- Canvas 2D for the game world and effects
- Web Audio API for user-gesture-gated synthesized sound
- Node.js built-in test runner for automated tests
- No package dependencies, external runtime image/audio assets, or configured
  production build tool

## Project structure

- `index.html`, `style.css` — accessible application shell and responsive layout
- `src/main.js` — application initialization and browser lifecycle cleanup
- `src/config.js` — centralized canvas, loop, and gameplay configuration
- `src/core/` — game controller, loop, input, assets, audio, state, progress,
  camera, and Canvas rendering utilities
- `src/entities/` — player, machinery, polarity blocks, and bridges
- `src/systems/` — environment rendering, measurements, bridge validation, and
  torque hazards
- `src/levels/` — turbine-pit free play, five sequential story levels, and their
  layouts/tutorials
- `src/ui/` — title/menu, level selection, navigation screens, and gameplay HUD
- `src/utils/` — shared collision helpers
- `assets/images/`, `assets/audio/` — reserved for optional game media; currently
  no external runtime assets are required
- `tests/` — automated Node.js tests
- `README.md`, `CLAUDE.md`, `PHASE_PROGRESS.md` — project and phase documentation

## Installation and running

No dependency installation is required. Use a modern browser and either open
`index.html` directly or serve the project directory with a static HTTP server.
For example, with Python installed:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/`. There is no production build command; the
browser runs the JavaScript modules directly.

## Publish on GitHub Pages

The repository includes a GitHub Actions workflow that publishes the static
site from `main`. To enable it once, open the repository's **Settings →
Pages**, set **Build and deployment → Source** to **GitHub Actions**, and save.
The deployment workflow then runs on each push to `main`; it can also be run
manually from the repository's **Actions** tab.

The expected site address is
`https://tharrunyaa-28.github.io/DynamoHypsometer/`. The first deployment
completes after GitHub Pages is enabled and the workflow succeeds.

## Controls

### Keyboard

- **A / Left Arrow**, **D / Right Arrow** — move
- **W / Up Arrow / Space** — jump
- **E** — activate or stop the flywheel nearby
- **Shift+E** — reverse the flywheel nearby
- **F** — activate or stop the coil nearby
- **M** — start an elevation measurement
- **Escape** — pause or resume
- **R** — restart the current level

### Mouse

Move the pointer over a polarity block to highlight it, then drag it to a
matching bridge terminal. The pointer is mapped to the logical canvas
coordinates at every responsive size.

## Levels and gameplay

**Level 1 — Guided Starter:** Follow the sequential movement, jumping,
flywheel, coil, measurement, polarity, and bridge objectives. This calm training
level disables torque hazards. The exit stays locked until the route objectives
are complete.

**Level 2 — Dual-Target Challenge:** After completing Level 1, measure each of
the two elevation targets independently. Match each target with its own
opposite-polarity block pair and stable bridge. Complete both routes before
reaching the exit. Faster torque cycles create shorter safe measurement windows.

**Level 3 — Triple Cascade:** Build three independently measured bridges across
the alternating cascade decks. Ascending spans are higher than a normal jump,
and torque windows tighten.

**Level 4 — Pressure Maze:** Complete four separate measurement and bridge
objectives. The decks alternate elevation, energy must be managed between scans,
and pressure cycles arrive faster.

**Level 5 — Core Ascent:** Form all five independently validated spans through
the deep turbine core. Its higher bridge count, longer energy budget, and
shortest torque safe windows make it the most demanding stage.

**Turbine Pit — Free Play:** Select this mode from Level Select to practice the
measurement and bridge mechanics with torque warnings and recovery.

The flywheel drives the coil; the coil generates energy while the flywheel
exceeds its minimum operating speed. Measurements consume energy and can only
start in a safe machine window. A bridge requires a completed matching
measurement, valid opposite-polarity blocks, and compatible terminal elevations.
Only a fully formed, stable bridge provides collision. Falling below the level
respawns the explorer. The HUD displays machinery, energy, scan, bridge, hazard,
and objective status. Audio and synthesized effects are enabled after a user
gesture; mute and volume are available from Audio Settings.

## Testing

Run the complete automated suite from the project root:

```powershell
node --test
```

The suite covers elevation and energy calculations, player physics and
collisions, polarity and bridge validation, torque transitions, objectives,
navigation/progress (including migration of existing saved completions),
multi-bridge progression and reset behavior, audio, and Canvas rendering.

## Known limitations

- Game Over navigation and Retry are implemented, but no automatic failure
  trigger is configured.
- Full manual playthroughs of both levels were not part of the final release
  verification; see the Phase 19 test report and progress checklist.
- Levels 3–5 have automated progression, measurement, bridge, reset, and route
  checks; full manual browser playthroughs remain to be verified.
- No production bundler/build or external asset pipeline is configured.
- The game uses procedural Canvas artwork and synthesized Web Audio rather than
  external image/audio files.
