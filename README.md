# Dynamo Hypsometer

An atmospheric HTML5 Canvas Alpine ascent game built with pure HTML, CSS, and modular JavaScript. Pilot a brass survey gondola upward while managing boiler temperature against a **dropping boiling point**—just like a real scientific **hypsometer**—and vent steam through the **dynamo** turbine to calibrate readings, multiply your score, and clear incoming hazards.

## Features

- **Real Hypsometric Physics**: Atmospheric pressure drops with altitude (`HypsometerModel.js`), lowering the water boiling-point sweet spot on the live right-hand thermometer gauge.
- **Vertical Bridge Survey**: Lock opposite-polarity blocks into bridge platforms to build the required elevation path. Completed steps display an animated ΔH measurement, boiling-point shift, and survey progress.
- **Barometric Tube Activity**: Activate the three glass tubes while the boiler is in the boiling sweet spot to lock pressure readings. Live water levels respond to pressure and heat, and tube readings are required alongside bridges to complete the vertical path.
- **Tactile Steam-Dynamo Loop**: Heat the boiler into the glowing sweet spot band, then vent steam to trigger a radial shockwave that calibrates readings, boosts your dynamo combo (`×1`–`×8`), and clears boulders, icicles, and arc mines.
- **5 Hydroelectric Turbine Pit Sectors**: Multi-layer vertical shaft parallax with procedural brushed-steel, concrete, and hazard-chevron textures, colossal rotating hydro-turbine runner wheels, interlocking brass gears, flanged penstock pipes with aqua sight-tubes, industrial catwalk platforms, bulkhead lamp cones, cascading waterfalls, splash foam, and rising hydro mist (*Tailrace Sump*, *Runner Gallery*, *Penstock Manifold*, *Dynamo Hall*, *Spillway Crown*).
- **Responsive DPR-Aware Canvas**: Scales sharply up to 2× DPR on desktop, tablet, and mobile portrait viewports with safe-area padding and touch controls.
- **Complete Two-Level Campaign**: Professional title menu, level selection, persistent Level 2 unlock, guided instructions, win/loss summaries, and instant restart.
- **Zero-Dependency Procedural Audio**: Synthesized Web Audio steam jets, burner flame hiss, brass bell chimes, turbine chords, and overheat warnings (with persistent mute toggle).
- **Fixed-Timestep Engine & Object Pooling**: Smooth 60 Hz physics decoupled from display refresh rate, plus pooled particles for minimal garbage collection.
- **Works Immediately**: Zero build step required—runs both by double-clicking `index.html` (`file://`) and over any local HTTP server.

## Controls

| Action | Keyboard | Touch / Pointer |
| --- | --- | --- |
| Steer left / right | `A` / `D` or `◀` / `▶` | Left / Right buttons or drag |
| Burner throttle (heat & climb) | `Space` / `W` / `▲` | Hold **Burn** |
| Vent steam / Dynamo pulse | `E` / `Shift` / `F` | Tap **Vent** |
| Select / move polarity block | `B` / `I` `J` `K` `L` | Drag a block |
| Activate barometric tube | `V` | Tap **Tube** or a glass tube |
| Jump / rise from a platform | `Space` | Hold **Burn** while grounded |
| Pause / Resume | `P` / `Esc` | Pause button |
| Mute / Unmute | `M` | Sound button |

## Testing

Run the browser regression suite from the repository root:

```powershell
npm install
npx playwright install chromium
npm test
```

The suite covers title/menu startup, both level configurations, polarity matching, timer failure, and clean restart behavior.

## Project Structure

```text
DynamoHypsometer/
├── index.html                    # Main responsive shell, HUD, overlays, script loader
├── README.md                     # Documentation
├── assets/
│   ├── images/
│   │   ├── favicon.svg           # Browser tab emblem
│   │   └── badge-emblem.svg      # Title screen brass emblem
│   ├── audio/
│   │   └── README.md             # Notes for optional custom SFX overrides
│   └── data/
│       └── zones.json            # Reference altitude zone & physical constant data
├── styles/
│   ├── reset.css                 # CSS reset and brass/slate design tokens
│   ├── layout.css                # Full-viewport responsive layout & touch breakpoints
│   └── ui.css                    # Frosted HUD pills, overlays, buttons, keycaps
└── src/
    ├── config/
    │   └── constants.js          # Logical world dimensions, physics, zones, tuning
    ├── core/
    │   ├── EventBus.js           # Publish/subscribe event bus
    │   ├── Storage.js            # Safe localStorage wrapper for records & settings
    │   ├── InputManager.js       # Unified keyboard, pointer drag, and touch input
    │   ├── AudioSystem.js        # Procedural Web Audio synthesizer
    │   ├── CanvasViewport.js     # DPR-aware responsive canvas scaler
    │   ├── ObjectPool.js         # Reusable particle object pool
    │   └── GameLoop.js           # Fixed-timestep simulation + RAF renderer loop
    ├── physics/
    │   └── HypsometerModel.js    # Altitude -> pressure -> boiling-point calculations
    ├── entities/
    │   ├── PlayerRig.js          # Brass gondola, boiling sight-tube, dynamo flywheel
    │   ├── Entities.js           # Collectibles & hazard renderers
    │   └── ParticleSystem.js     # Steam, sparks, pulse rings, floating callouts
    ├── systems/
    │   ├── WorldRenderer.js      # Parallax sky, mountains, clouds, aurora, cables
    │   ├── Spawner.js            # Altitude-scaled wave & milestone gate generator
    │   └── HudRenderer.js        # Diegetic altimeter & hypsometer thermometer gauges
    └── game/
        ├── GameState.js          # Run state, scoring, combo, and zone tracking
        ├── DynamoHypsometerGame.js # Main orchestrator
        └── main.js               # Entry bootstrapper
```

## How to Run

- **Direct Open:** Double-click `index.html` in any modern browser.
- **Local HTTP Server (optional):**
  ```powershell
  python -m http.server 8000
  ```
  Then open `http://localhost:8000`.

## Browser Support

The game targets current Chrome, Edge, Firefox, and Safari releases with Canvas 2D, Web Audio, Pointer Events, and localStorage support. Reduced-motion and privacy-mode fallbacks are handled by the UI and storage layers.
