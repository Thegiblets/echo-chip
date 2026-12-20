# Echo Chip — Roadmap (v1: 3 climbing levels + Sky Lab — D19, D21)

Each phase runs the loop: spec → tests → code → test → validate (incl. Gemini critique) → changelog.
Tests live in `tests.html` (opens from file://, runs the game's pure functions headless and prints PASS/FAIL).

## Phase 0 — Skeleton
Canvas 560×300, pixelated scaling, fixed 60 Hz step, input layer (keyboard + touch per D4), pause.
**Done when:** tests pass for fixed-step accumulator and input mapping; a box moves/jumps by keyboard and on a phone; sim steps = 60 ± 1 per real second.

## Phase 0.5 — Debug overlay (D16)
Toggle with backtick: hitboxes, FPS/step counter, noclip, ability toggles, checkpoint warp.
**Done when:** every toggle works in-game; overlay is stripped by a single `DEBUG=false` flag.

## Phase 0.6 — Front end (D18)
Power-on → 80s arcade boot → load → title + chiptune → opening scene → game. Spec: `docs/specs/phase-0.6.md`.
**Done when:** tests pass; whole sequence plays with sound from disk and GitHub Pages, desktop + phone; every scene skippable.

## Phase 1 — Core movement
Run, jump, air control, coyote time, jump buffer, variable jump, tile collision, weak pulse, one-way platforms, vertical camera (look-ahead up, deadzone, no scrolling below the lowest safe ledge).
**Done when:** headless tests confirm: full jump apex ≈ 66 px, jump + double ≈ 118 px (D20); every tower platform reachable; coyote window = 6 frames; buffer window = 6 frames; no tunnelling at max fall speed; jump up through a one-way platform and land on it; camera keeps Chip inside its deadzone.

## Phase 2 — Ladder + magnetism
Ability flags, part pickups, Shard Sense, Servo Arm pull/push on anchors + crates, energy (D6).
**Done when:** test room passes with Servo Arm and is provably unwinnable without it (scripted check); energy tests match spec numbers.

## Phase 3 — Hazards, death loop, save
Husks (D5), stun, breakables, wave, checkpoints (D8), last-run ghost (D9), death tally, localStorage save (D15).
**Done when:** tests for husk hitbox inset, stun duration, refund, save/load round-trip; reload mid-level resumes at checkpoint.

## Phase 4 — Atmosphere (D14)
Locked palette, rain particles, flicker lights, wet reflections, procedural audio (D3).
**Done when:** hazards/fragments pass a contrast check against backgrounds; 60 fps held on a mid-range phone with rain on.

## Phase 4.5 — Menus (D22)
Title, pause, options, level select, controls, credits, attract mode.
**Done when:** every menu reachable and leavable by keyboard alone and touch alone; settings survive reload; New Game never wipes a save without YES.

## Phase 4.6 — Story in play (D23)
Lore at organic moments: thoughts, beacon memories, Voss logs, chapter cards.
**Done when:** a fresh run through all 3 levels shows each beat exactly once, never mid-jump or mid-fight; reloading doesn't repeat any.

## Phase 5 — Level 1: The Scar
Climb out of the crater up the ruined building. Intro ejection, level around Core → Shard Sense → Servo Arm, 3 fragments, gate, transition card, text layer (D7).
**Done when:** a fresh tester finishes in under 10 min without help; all Ch1 lines appear.
**Status:** built (041c411); manual tester gate pending. Husk Prime: Phase 5.5.

## Phase 5.5 — Shared boss system + Husk Prime (D26, R6)
Spec: `docs/specs/phase-5.5-bosses.md`.
**Done when:** tests pass (state machine, wave only when open, goal lock, bot wins); James beats it in a few tries and it feels fair.

## Phase 6 — Level 2: Foundry Graves
Burning factory where A-17 was built; climb furnaces, conveyor lifts and the smokestack. Gyro Spine (wall grip) for the stack shafts. Foundry fragments from STORY_ARC.
**Done when:** same tester criteria; wall grip required at least once; Crane Crawler enemy + mini boss beaten (R6).

## Phase 7 — Level 3: Ascent Towers
Cables, girders and wind above the clouds. Capacitor Lattice (full wave). Deeps side shaft with Fragment 1 "The Order".
**Done when:** same tester criteria; every ability so far required at least once; Coil Stalker mini boss beaten (R6).

## Phase 7.5 — Level 4: Sky Lab + endings
Short interior climb, Crown Antenna picked up at the threshold (R5), Crane Mech big boss (R1), Voss confrontation, enacted choice (D10) with ~1 s hold to commit (R7), three endings (canon images, R2; no gating, R8), stingers, final stats. All 9 fragments unlock the post-credits PROJECT ECHO — PHASE 2 (R8).
**Done when:** each ending reachable and verified via debug warp; credits show time + deaths.

## Phase 8 — Release
Mobile pass, remappable keys, reduced flash/shake toggle, LICENSE, playtest.
**Done when:** touch targets ≥ 44 CSS px; full run on Chrome, Firefox, Safari/iOS with no console errors.

## Later
Fabricator Node, Aegis Shell, more Deeps, Bell Diver (deferred, R6).
