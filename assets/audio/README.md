# Custom Audio Assets

By default, **Dynamo Hypsometer** synthesizes all sound effects procedurally via the Web Audio API in `src/core/AudioSystem.js`, so no external audio files are required and the game loads instantaneously.

If you want to add custom recordings later, drop `.mp3` / `.ogg` / `.wav` files into this folder (for example `steam_pulse.ogg`, `bell_chime.ogg`, `wind_loop.ogg`) and hook them into `AudioSystem.js`.
