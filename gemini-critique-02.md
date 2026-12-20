* **Gating air control behind Chapter 2 breaks jump tuning (Risk / Ordering):** Unlocking `Gyro Spine` mid-game means either Chapter 1 feels like sluggish garbage or unlocking it invalidates the jump arcs and platform spacing you tuned in Phase 1.
  *Fix:* Make air control an immutable baseline mechanic in Phase 1; replace Gyro Spine with a discrete movement verb (e.g., wall grip) or an energy-drain efficiency upgrade.

* **D4’s "Hold to Pull, Flick to Push" touch gesture will fail under pressure (Risk):** Flicks require directional velocity tracking across multiple touch events, introducing input delay on pulls and causing guaranteed misinputs during high-momentum platforming around 1-hit-kill husks.
  *Fix:* Split the single touch area into two spatial halves (e.g., tap top half to push, bottom half to pull) or auto-contextualize magnetism based on target type.

* **Phase 1 "Done when" is subjective, and Phases 3–8 abandon criteria entirely (Untestable criteria):** "Jump feel matches" cannot be validated by a test runner or CI, and omitting exit criteria for the remaining six phases turns the roadmap into an unverified wishlist.
  *Fix:* Define quantitative bounds for Phase 1 (e.g., "clears a 4-tile horizontal / 3-tile vertical gap in exactly $N$ frames") and attach an objective, testable gate to every phase.

* **Missing Phase: Debug harness, telemetry, and sandbox room (Missing phase):** Tuning 3 multi-screen levels in raw JS arrays without camera scrub, god mode, hitbox wireframes, or hot-swapping ability flags will cost dozens of hours of manual play-testing.
  *Fix:* Add Phase 0.5 for an in-canvas developer debug overlay (hitbox visualization, noclip, ability bitmask toggles, and checkpoint warps).

* **Crown Antenna in Chapter 3 provides dead utility (Ordering / Design):** Granting fragment detection in the final chapter of a strictly linear 3-chapter game is completely useless unless you force backtracking across the entire game.
  *Fix:* Move fragment radar/compass pulses into Chapter 1 as an early passive unlock, and repurpose the Crown Antenna in Chapter 3 into an overload verb for the Voss confrontation.

* **Phase 6 Atmosphere is ordered after level content (Wrong phase ordering):** Building Chapter 1 and Chapter 2 before implementing the rain particle system, dynamic lighting, and dark noir palette guarantees you will have to redesign tile contrast and hazard visibility later.
  *Fix:* Move atmospheric shaders and lighting passes before Phase 4 so level geometry and hazards are designed against final visual contrast from day one.

* **D11’s 1,500-line split threshold guarantees a disruptive mid-flight refactor (Risk):** Three levels of tile arrays, a Web Audio synthesizer, teletype text, and ghost buffers will obliterate 1,500 lines before Chapter 2 is finished, freezing content velocity for architecture churn.
  *Fix:* Use native browser ES modules (`<script type="module">`) from Phase 0 with zero build step, isolating level data and audio synthesis from engine physics immediately.

* **Missing Phase/Decision: Session persistence and browser recovery (Missing phase / Risk):** Mobile browser tab switches, accidental pull-to-refreshes, or browser closures will wipe all collected fragments and chapter unlocks without a save state.
  *Fix:* Add `localStorage` state serialization (persisting chapter index, active checkpoint ID, death tally, and unlocked ability flags) to Phase 3.
