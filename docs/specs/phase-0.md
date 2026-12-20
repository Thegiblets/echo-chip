# Phase 0 — Skeleton spec

## Files
- `index.html` — canvas, CSS, touch pad, boot code.
- `engine.js` — pure logic, classic script (works from file://). Exposes `EC` on `window`, and `module.exports` under Node for tests.
- `tests/run.js` — `node tests/run.js`, prints PASS/FAIL, exits non-zero on failure.

## Display
- Internal resolution 560×300. Canvas scaled by the largest integer factor that fits the window (min 1), centred, `image-rendering: pixelated`.

## Loop (`EC.advance(acc, dt)`)
- STEP = 1/60 s. dt clamped to [0, 0.25].
- Returns `{ steps, acc }`: steps = whole STEPs in acc+dt, capped at MAX_STEPS = 5 (excess time dropped to prevent spiral of death).

## Input (`EC.createInput()`)
- Actions: left, right, jump, pull, push, wave, pause, restart.
- Keys: ←/A left · →/D right · Space/↑/W jump · C pull · X push · Z wave · P/Esc pause · R restart. Mapped by `KeyboardEvent.code`.
- API: `press(action)`, `release(action)`, `down(action)`, `pressed(action)` (true only on the first step after press), `endStep()` clears pressed edges.
- Touch: buttons call press/release by action; split magnet button (D4) maps the top half to push, the bottom half to pull, and a finger sliding across re-maps live.
- Releasing all inputs on window blur (no stuck keys).

## Test box (placeholder for Chip)
- 12×16 box, gravity 1400 px/s², run 120 px/s, jump velocity −420 px/s, floor at y = 260. Pause freezes simulation.

## Done when
- `node tests/run.js` passes.
- Box moves/jumps on keyboard and phone; debug readout shows ~60 steps/s.
