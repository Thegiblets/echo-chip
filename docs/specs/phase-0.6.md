# Phase 0.6 — Front end: boot, title, opening (D18)

Flow: **power** (press any key / tap — unlocks audio) → **boot** (Voss-Dyne ROM check, ~5.5 s) → **load** (stripe screen + bar, 2.5 s) → **title** (rain, logo, PRESS START, chiptune) → **opening** (STORY_ARC opening lines, typewriter, alarm, IMPACT) → **game**.

- Boot/load/opening skippable by press after 10 steps (boot/load skip to title; opening skips to game).
- Boot ends with `MEMORY LATTICE ... FRAGMENTED` in alarm red.
- Opening lines are verbatim from STORY_ARC.md.
- Music/SFX procedural Web Audio (D3): title theme in A minor, low drone under opening, blips on boot lines, OK/bad tones, coin on power-on, alarm, impact.
- Art: `assets/*.png` listed in `assets/assets.js`; missing files fall back to code drawing (D17).
- Logic (director, timings, typewriter, noteHz) in `engine.js`, tested in `tests/run.js`.

**Done when:** tests pass; full sequence plays from `index.html` on disk and on GitHub Pages, with sound, on desktop and phone; every scene skippable.
