1. **Audio node flooding on tab backgrounding (Audio / Browser Crash):**
   *Problem:* When a browser tab is backgrounded, `requestAnimationFrame` pauses while `ac.currentTime` advances, causing `musicTick()`'s `while (nextNote < ac.currentTime + 0.12)` loop to schedule hundreds of overlapping Web Audio nodes in a single frame upon refocus.
   *Fix:* Clamp `nextNote = ac.currentTime + 0.05` whenever `nextNote < ac.currentTime` before entering the scheduling loop.

2. **Opening IMPACT white flash is dead code (Visual Bug):**
   *Problem:* `const f = Math.max(0, 1 - (t % 200)/40)` evaluates against cumulative scene steps `t` (~662 at line 4), yielding negative values that keep the impact flash completely invisible.
   *Fix:* Track line-local elapsed steps in `openingView` and calculate flash opacity strictly from the active line's local step counter.

3. **GIF panels permanently hidden on async load delays (Asset Loading Bug):**
   *Problem:* `showGif(k)` caches `gifKey = k` even when `!gifOk[k]`, so if a GIF is not fully cached before its dialogue line begins, all subsequent frames exit early and never display the element once loaded.
   *Fix:* Only set `gifKey = k` when `gifOk[k]` is true, and trigger `showGif` inside each image's `onload` callback.

4. **Entity simulation runs inside the rendering loop (Refresh Rate / Architecture Bug):**
   *Problem:* `husk.x += husk.dir * 0.4` is executed inside `drawProps()` under `requestAnimationFrame`, causing the husk to walk 2.4x faster on 144Hz monitors and moving entities on 0-step frames.
   *Fix:* Move entity position and direction updates into `step()` in `engine.js` so entity updates remain locked to the 60 Hz accumulator.

5. **Integer scaling clips screen on mobile viewports (Mobile Layout Pitfall):**
   *Problem:* `Math.max(1, Math.floor(...))` in `fit()` clamps scale `s` to 1 on viewports narrower than 560px (such as phone portrait modes), permanently clipping the left and right edges off-screen.
   *Fix:* Allow fractional scaling `Math.min(innerWidth / EC.W, innerHeight / EC.H)` whenever the window viewport is smaller than 560×300.

6. **Touch controls overlay cinematics and lack pause/restart (Mobile UI Pitfall):**
   *Problem:* `#pad` displays unconditionally via `@media (pointer:coarse)` over boot, title, and opening captions, while providing no touch buttons for `pause` or `restart`.
   *Fix:* Set `#pad.style.display` to `flex` strictly when `dir.scene === 'game'` (`none` otherwise) and add dedicated pause and restart touch buttons.

7. **Missing camera abstraction in pure engine breaks Phase 1 criteria (Phase 1 Risk):**
   *Problem:* Phase 1 exit criteria mandate headless testing that "camera keeps Chip inside its deadzone", but coordinates and rendering are hardcoded to screen space with zero camera state in `engine.js`.
   *Fix:* Implement camera state (`camY`, lookahead, deadzone bounds) purely in `engine.js` so it can be updated in `stepBox` and asserted in `tests/run.js`.

8. **Discrete Euler integration tunnels through vertical ledges (Phase 1 Physics Risk):**
   *Problem:* Direct `b.y += b.vy * STEP` without swept checks or previous-frame edge tracking will tunnel Chip straight through thin one-way platforms during high-speed vertical falls.
   *Fix:* Store `prevY` before stepping and resolve one-way platform landings when `prevY + b.h <= plat.y && b.y + b.h >= plat.y && b.vy >= 0`.

9. **AudioBuffer allocation churn on hi-hat triggers (Audio / GC Performance):**
   *Problem:* `noise()` allocates a fresh `AudioBuffer` and fills float arrays via `Math.random()` on every 16th-note hat in `musicTick()`, creating garbage collection spikes during gameplay.
   *Fix:* Pre-allocate a single 1-second white noise `AudioBuffer` once during `audioInit()` and reuse it across all noise triggers with `AudioBufferSourceNode`.

10. **Non-existent asset keys generate console 404 errors (Asset Hygiene):**
    *Problem:* `assets/assets.js` registers four files (`boot-logo.png`, `title.png`, `logo.png`, `opening-crater.png`) that do not exist on disk, producing four guaranteed console errors on startup and violating Phase 8 clean-console requirements.
    *Fix:* Remove missing keys from `EC_ASSETS` until the assets exist, allowing the fallback canvas renderer to run cleanly with zero 404s.
