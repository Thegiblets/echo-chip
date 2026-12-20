Error executing tool run_shell_command: Tool "run_shell_command" not found. Did you mean one of: "update_topic", "grep_search", "invoke_agent"?
1. **Audio Node Leak in Procedural Ambiance and SFX (Audio Leak / Crash)**
   - **Problem:** `tone()` and `noise()` connect newly instantiated `GainNode`s directly to `master` without disconnecting them on completion, leaking thousands of permanently active Web Audio nodes over a few minutes of rain drips and furnace crackles.
   - **Fix:** Register an `onended` callback on every `OscillatorNode` and `AudioBufferSourceNode` to call `g.disconnect()` and remove nodes from the audio graph.

2. **Quality Governor Recovery Mathematically Impossible on 60Hz Displays (Logic Bug)**
   - **Problem:** `governor()` requires frame interval `g.ema < 14ms` to climb back from low quality, but standard 60Hz mobile displays clamp `requestAnimationFrame` deltas to ~16.6ms via VSync, permanently locking quality to 0 after any single lag spike.
   - **Fix:** Measure and pass render execution time (`performance.now() - frameStart`) to `governor()` instead of inter-frame VSync delta (`now - last`), or raise the recovery threshold to `< 17.5ms`.

3. **Ambience Survives Scene Transitions and Completion (Audio Leak / Spec Mismatch)**
   - **Problem:** `ambStop()` is never invoked when leaving the game scene or completing the final level, and its implementation stops sources without disconnecting the active `BiquadFilterNode`, LFO, or `GainNode` from `master`.
   - **Fix:** Invoke `ambStop()` inside `enter(scene)` for all non-game scenes and when `ended = true`, and explicitly call `.disconnect()` on all filter and gain nodes inside `ambStop()`.

4. **`cx.filter` Pipeline Stalls Tank Mobile Framerate (Perf on Phones)**
   - **Problem:** Calling `cx.filter = 'grayscale(1)...'` every frame for unlit beacons and stunned husks forces CPU readbacks and GPU pipeline flushes on mobile WebKit/Blink, preventing mid-range phones from holding 60 fps.
   - **Fix:** Drop `cx.filter` entirely; dim unlit beacons with `cx.globalAlpha` and draw stunned husks using an explicit desaturated sprite frame or an additive tint rect.

5. **Weather Physics Stepped Inside Render Callback (Timing / VSync Desync)**
   - **Problem:** `EC.stepWeather` is called inside `drawWeather()`, causing weather particles to move at double speed on 120Hz mobile screens, crawl during frame drops, and continue simulating while the game is paused.
   - **Fix:** Move `EC.stepWeather(wx, gameT)` out of `drawWeather()` and into the fixed 60Hz `step()` loop guarded by `if (!paused)`.

6. **Unculled Off-Screen Hazard Floor Rendering (Perf on Phones)**
   - **Problem:** `drawHazardSurface()` executes 280 `fillRect` calls, math operations, and linear gradient allocations every frame even when the player is hundreds of pixels up the tower and the hazard floor is completely off-screen.
   - **Fix:** Add an early return if `LV.floor - camY > EC.H + 40 || LV.floor - camY < -40` before allocating gradients or looping columns.

7. **HUD "LOST" Text Fails 3:1 Contrast Mandate (Visual Readability / Spec Mismatch)**
   - **Problem:** `drawHud` hardcodes `#b03030` (`PAL.red`) for death count text, producing a muddy 2.23:1 contrast against Ascent Towers (`#253142`) and failing the spec's >= 3:1 WCAG requirement.
   - **Fix:** Use `PAL.alarm` (`#ff5a4a`, ~3.8:1) or `PAL.pale` for HUD death text, and expand `tests/run.js` to assert contrast on all actual HUD text colors rather than just `PAL.rain`.

8. **Lightning Thunder Dropped on Frame Hitches (Audio Bug)**
   - **Problem:** `drawLightning()` triggers `thunder()` only when `f === 1` inside `draw()`, which is bypassed entirely if a multi-step frame or mobile hitch skips `gameT` past the 4-tick peak window.
   - **Fix:** Track lightning strike trigger steps and dispatch `thunder()` inside `step()` instead of polling render values inside `draw()`.

9. **Wet Reflection Floats in Mid-Air on Elevated Scaffolding (Visual Readability)**
   - **Problem:** `drawChip` renders the squashed reflection whenever `box.onGround` is true in rain, projecting an inverted phantom sprite dangling in empty space beneath 4px-thick girders high up The Scar.
   - **Fix:** Restrict the wet reflection condition to the actual street pavement (`Math.abs(box.y + box.h - LV.floor) < 2`).

10. **Fallback Checkpoint Lamp Vanishes When Lit (Visual Bug)**
    - **Problem:** In `drawHazards`, the fallback beacon post drawing is nested inside the `else` branch of `if (on)`, causing the entire lamp post to disappear when lit if `IMG.fx_beacon` has not loaded.
    - **Fix:** Draw the fallback post unconditionally before checking `if (on)`, and select the lamp color using `on ? P.amber : P.char`.
