# Changelog

## [Unreleased]

### 2026-12-21 — One long take per voice
- Record all of a voice's lines in one file (`assets/voice/chip.mp3` etc.): the voice script has a paste-ready block per voice with 2.5 s gaps; `tools/voice_cues.py <voice>` finds the gaps and writes each line's start/end to `assets/voice/cues.js`; the game plays just that stretch. Single-line files still win, then the long take, then browser speech.

### 2026-12-21 — Recorded prologue narration
- One 70 s narrator track for the whole prologue: `assets/voice/prologue.wav`. The prologue beats are timed to it (cues 0 / 50.8 / 55.5 / 63.2 s, end 71.5 s); skipping a beat seeks the track to that beat's line. Without the file, each beat falls back to a per-line voice as before.
- Crawl: text starts on screen, drifts up with the narration, stops with "…awareness." mid-screen. Voice files may be .mp3 / .wav / .ogg / .m4a (manifest maps id → file). The earlier 45 s crawl take moved to the raw folder.
- Voice script: paste-ready lines with `<break>` pauses and emotion tags (`tools/voice_script.js`). Tests: 198.

### 2026-12-21 — Echo's theme + stronger SFX (D31)
- Title now plays Echo's theme (motif + bass + beat). Each level plays an ambient version in its own key (Scar A minor 84 bpm, Foundry D minor 92 with heavier kick, Towers E minor 100); the melody comes and goes over a 16-bar cycle. Boss fights switch to a 138 bpm driving version and back.
- The theme grows with memories: fragments over the whole game add bass, drums (3), arpeggios (5), counter-melody (7), harmony (9). Collecting a fragment plays the 4-note motif.
- LSDJ-style pulse channels (25% / 12.5% duty). New/stronger SFX: jump, double jump, landing thud, stun, CLANG, boss hit, hurt.
- Tests: 197.

### 2026-12-21 — Playtest fixes (Ethan)
- Crane Mech: waves now check the whole visible mech (`bossTarget`, 76×72) with 8 px tolerance, not just the 40 px body; hits no longer need you by the hammer. Blocked waves show CLANG + sparks; while stuck it pulses a cyan outline and "HIT IT!".
- Tablets: OPTIONS → ABILITY BUTTONS gets AUTO (bottom right on tablets, top right on phones) plus all four corners; 68 px buttons on tablets. Crane guide tip reworded for touch.
- Tests: 193.

### 2026-12-20 — Voice (D30)
- Narrator speaks the prologue and the opening's "you" lines; Chip speaks thoughts, memories, chapter cards and boss moments; Dr. Voss speaks her logs. Speech stops when a panel closes, holds on pause.
- Browser speech now: picks neural "Natural"/Google voices first (Edge: Ryan for the narrator, Sonia for Voss), human voices at normal pitch, one sentence per utterance for natural pauses; Chip keeps a low synthetic pitch on a different voice than the narrator; recorded files in `assets/voice/<id>.mp3` take over line by line (`tools/voice_manifest.py`).
- `tools/voice_script.js` → `docs/VOICE_SCRIPT.md`: all 60 lines with ids, voice and where they play. OPTIONS → VOICE. Tests: 191.

### 2026-12-20 — Scar props fix
- Street props removed (car, dumpster, cones, barrier on the floor floated over the moving background). Cones and barriers reused as decor on ledges (`TOWER.decor`, drawn on each platform's surface, not solid). Test: each piece fits on its platform. Tests: 189.

### 2026-12-20 — Prologue (D29)
- NEW GAME → PROLOGUE → ejection opening → game. Crawl ("The sky never clears…" to "…awareness.") over the city, then cut scenes: the lab, the termination order, the sky lab. Verbatim README story lines; a test checks every sentence against `lore/README_STORY.md`.
- Ken Burns zoom/pan, typed captions with clicks, thunder on each beat, fades through black, rain. A press skips one beat.
- Art prompts for the 4 stills in `docs/ART_PROMPTS.md`. James's stills added: raw in `../echo-chip-raw/src/prologue-*.jpg`, `tools/slice_prologue.py` → `assets/prologue/pro_*.png` (640×360). Tests: 188.

### 2026-12-20 — Crane Mech is the Scar boss (D28)
- James's boss sheet sliced by `tools/slice_boss.py` (24 frames: idle, slam, sweep, defeat) into `assets/boss/crane.png` + `assets/boss.js`.
- Boss system now per type (`T.loop`, `T.harm`, `T.jams`, extra hitboxes `bossHz`). Crane Mech: SLAM shockwaves both ways, low SWEEP, stuck hammers = open, PUSH jams a wind-up, 3 HP, defeat animation.
- Chip has 3 HP against bosses: a hit knocks him back with 1 s of invulnerability (blinks); HP pips under the energy bar. Husks still one-touch.
- Less predictable: random attack order (never 3 the same), random pauses, new HOOK DROP (red mark tracks Chip, locks, hook falls), 30% faster on its last HP.
- Arena lock: red barriers at the roof edges while the boss is awake, so a knockback can't throw Chip off the tower.
- Crane Mech sheet 2 (roar, hook, stuck, hurt, stomp, rage) from the new art prompt: `slice_boss.py` scales and aligns both sheets into one 10-row sheet. Roar on wake, hook swing, stuck hammers while open, hurt on hit, rage loop on the last HP. Stomp is sliced but unused (the mech doesn't walk yet).
- Field guide `crane` with the idle loop. BIBLE R11 records the retcon; Sky Lab big boss is open. Tests: 185 (bot wins with no deaths).

### 2026-12-20 — Touch controls v2 (D27)
- Phone pad removed. Drag on the left half to move (and climb), tap the right half to jump; tap again in the air to double jump.
- WAVE, PULL, PUSH as small corner buttons (PULL/PUSH appear with the Servo Arm). OPTIONS → ABILITY BUTTONS picks top right or top left; pause sits in the other corner.
- Touch wording updated in the field guide, wall hints and CONTROLS. First wall hint moved in so it isn't clipped.
- Engine: `swipeDirs`, `swipeLeash`, `isTap` (tested). Tests: 173.

### 2026-12-20 — Phase 5.5: shared boss system + Husk Prime
- `BOSS_TYPES` / `makeBoss` / `stepBosses` / `bossKills` / `bossesDown` in `engine.js`; the next boss is a new entry.
- Husk Prime on the Scar's top roof (CP4): sleep → roar → walk → tell (flash) → charge → open. Wave only hurts while open; 3 HP. PUSH jams the charge into open. The Scar goal is locked until it's down.
- Field guide entry `prime`; canon thoughts on wake and defeat (DCR-003). HP pips; husk art at 2× until real art exists.
- Gemini critique 10: accepted magnet jam, direction-aware edge stop, harmful roar, 15-step grace after open, wave re-hit on open; rejected corner inset, energy refund, explicit arena bounds.
- Debug key B warps to the boss roof. Tests: 169.

### 2026-12-20 — Story bible + continuity fixes (STET)
- `lore/BIBLE.md` canon ledger, DCR-001/002, rulings R1–R10; D25/D26 (story spine, bosses, ending rules).
- Boot screen adds `BUFFER CYCLE ..... 99.4% // OVERFLOW IMMINENT` (R3), why Chip was ejected.
- The Scar gets a code-drawn rusted sign near CP1: WELCOME TO AETHELBURG / THE SKY LIES (N9).

### 2026-12-20 — Field guide (D24)
- First-encounter window with art (animated Chip, husk frames, part and beacon art), a kicker ("OH NO — THIS IS A HUSK", "PART RECOVERED"…), what it is, and a SURVIVE/TIP line. Once per save, stored with the story beats.
- Entries: MOVEMENT (first level start), HUSK (first sighting), SHARD SENSE and SERVO ARM (pickup), BEACON (first checkpoint, teaches stand-still recall and the ghost). Keyboard or touch wording.
- Closing needs a fresh press after ½ s so a held jump doesn't skip it. Pause → FIELD GUIDE re-reads any entry already met.
- Tests: 155 passing; headless smoke clean.

### 2026-12-20 — Pause silences the world
- Pausing fades the ambience bus out (rain, furnace, wind, thunder, drips) in ~0.1 s and back in on resume; menu blips still play.

### 2026-12-20 — Options: ANIMATED BG (AUTO / ON / OFF)
- AUTO: video background when the browser plays it, still image otherwise. ON: every tap or key press retries `play()` (phones only allow video after a gesture). OFF: still image only, video paused (saves battery). Saved in settings (`vid`). Tests: 151 passing.

### 2026-12-20 — Fix: Scar background missing on phones
- Phones could load `scar-bg.mp4` but refuse to play it; the game drew the not-playing video (a blank frame) instead of the still. Now the still `building.png` is always drawn underneath, and the video is drawn on top only once it is actually playing (`!paused`, `readyState >= 3`, `currentTime > 0`). Any tap in game retries `play()`.
- New raw art parked in `../echo-chip-raw/src/`: `enemies-sheet-1.jpg` (Crane Crawler, Bell Diver, Coil Stalker) and `boss-crane-mech.jpg` (idle, slam, sweep, defeat). Not integrated yet.

### 2026-12-20 — Phase 5: Level 1, The Scar
- Spec `docs/specs/phase-5.md`. **Servo gate**: the girder at y 450 is gone and the node has moved to (430, 330), so the only way onto the roof is to pull from the y 490 ledge (in range from a standstill). Tested three ways: scripted pull succeeds, the same moves without the Servo Arm fail, and the jump-only reachability graph fails (the graph now has magnet edges).
- **All Chapter 1 lines**: intro 1–2 on first steps, intro 3–4 as height thoughts (feet < 1250, < 700), "At Game Start" memory offered at the wake-up spot (stand still), fragments 1–3, Log 03, THE SCAR card. Tested against `lore/LORE_SNIPPETS.md`.
- **Wall hints** (`L.hints`, keyboard or touch wording): move/jump, wave stuns husks, double jump, and HOLD C PULL TO THE NODE (shown once the Servo Arm is owned).
- Fix: unlit beacons drew a stray grey fallback post over the lamp art (the Phase 4 light pool had captured the `else`). Critique 06 point 10 was right; my rejection there was wrong.
- Gemini critique 09: accepted node in range from a standstill, double-jump hint moved before the first high ledge, roof husk moved to the y 579 ledge (no landing on it after the pull), new checkpoint on the gate ledge (Log 03 is now on CP 4); rejected lowering the awning (double jump is baseline, D20) and "pull drops you back down" (the scripted test lands on the roof).
- Tests: 150 passing; headless smoke clean. Gate pending: fresh tester under 10 min (James).

### 2026-12-20 — Phase 4.6: Story in play (D23)
- Spec `docs/specs/phase-4.6-story.md`. All text verbatim from `lore/LORE_SNIPPETS.md` (a test checks every line).
- **Thoughts** (one typed line at the bottom, play continues): 2 chapter-intro lines on first steps, each fragment's memory line (cyan), first husk sighting (immediately), every 2nd death a rotating death line.
- **Memories** (framed cyan teletype) and **Voss voice logs** (full-screen static, amber): a lit beacon offers "◆ RECALL" or "◉ VOICE LOG"; stand still by it for ¾ s to play. Logs: Scar CP3 Log 03, Foundry Log 09/14, Towers Log 17/19; memories: checkpoint, first fragment, enemy encounter, wave burst, all fragments (at level end if not recalled).
- **Chapter cards**: THE SCAR / THE FOUNDRY / THE TOWERS transition text typed on level complete.
- Once per save (`story` in the save); `frag` events carry their index; new `spot` event. Debug: L previews panels.
- Gemini critique 08: accepted husk line at once, offers instead of pop-ups, seen-on-play, all-fragments at level end, beacon chains next memory after a log; rejected death lines in the respawn fade.
- Tests: 144 passing; headless Edge smoke: no errors.

### 2026-12-20 — Phase 4.5: Menu system (D22)
- Spec `docs/specs/phase-4.5-menus.md`; Gemini critique 07 on the plan: accepted tap-to-focus then tap-to-select, restart confirm, menu stack, visible ◀ ▶ value targets, solid cursor after a move, fragments in level select; rejected autoplay/audio-lock worries (power-on gesture already unlocks).
- Title: PRESS START opens CONTINUE (L/CP info) · NEW GAME (ERASE SAVE? NO/YES) · LEVEL SELECT (reached levels, ◆ counts, `????` locked, SKY LAB "SOON") · OPTIONS · CONTROLS · CREDITS (scroll). 30 s idle plays the opening as an attract demo.
- Pause (Esc/P/pause button): RESUME · RESTART CHECKPOINT · OPTIONS · CONTROLS · QUIT TO TITLE (confirms default NO).
- Options: MUSIC / SFX / AMBIENCE 0–10 (separate audio buses), SCANLINES (now in game too), QUALITY AUTO/LOW; saved to `echochip.settings.v1`. Save gains `reached`. Enter = OK. Old "N = new game" key removed.
- Pure logic `EC.menuRows / createMenu / stepMenu / tapMenu / parseSettings`. Smoke-driven in headless Edge (title → controls → credits → new game → pause → quit): no errors. Tests: 132 passing.

### 2026-12-20 — Retro touch buttons
- James's button sheet (`../echo-chip-raw/src/pad-buttons.jpg`) → `tools/slice_pad.py` → `assets/pad/*.png` (up + pressed states; magnet has push-pressed and pull-pressed).
- Phone pad uses the art: one round D-pad (direction from touch angle via `EC.dpadDirs`, dead centre, diagonals, slide without lifting), amber JUMP, cyan WAVE, split PUSH/PULL, small pause. Pressed art + 2 px sink while held. Falls back to plain buttons if the art doesn't load. Tests: 120 passing.

### 2026-12-20 — Phase 4: Atmosphere
- Spec `docs/specs/phase-4.md`. Palette moved to `EC.PAL`; `EC.contrast` (WCAG) with per-level `bgAvg` — fragments, beacon amber, HUD text, LOST counter and hazard colour all ≥ 3:1 on every level (tested).
- Weather per level (Scar rain, Foundry rising embers, Towers wind streaks), seeded and stepped at 60 Hz; Scar lightning with delayed thunder; unlit beacons flicker, lit ones cast a warm light pool; lava glow / cloud band at the death line; wet reflection on the Scar street.
- Procedural ambience per level (rain hiss + drips, furnace drone + crackle, LFO wind). Audio nodes disconnect when done.
- Quality governor (`EC.governor`): drops weather density / reflection when frames run > 20 ms, recovers under 18 ms; `?q=low` forces low. Debug line shows `q0–q2`.
- Gemini critique 06: accepted 8 (governor recovery under vsync, node disconnects, ambience stop at end, no per-frame `cx.filter`, weather + thunder in fixed step, hazard culling, LOST contrast, reflection only on the street); rejected 2 (fallback lamp vanishing — it doesn't; GC leak framing — fixed anyway via disconnect).
- Tests: 119 passing. Gate pending: 60 fps on a mid-range phone with weather on (James).

### 2026-12-20 — Chip sheet 3: walk, air, landing, pulse shot, guard, shutdown
- James's 3rd sheets (`../echo-chip-raw/src/chip-sheet-3a.jpg`, `3b.jpg`) → `tools/slice_chip3.py` → `assets/chip3.png` (47 frames); later sheets override same-named anims.
- New walk cycle; rise/fall air frames by vy; landing one-shot (skipped when running); wave = pulse shot; magnet = guard glow loop; death = shutdown collapse. Unused rows: jump launch, wall slide, ledge hang, crouch attack, dive kick, hurt. Tests: 107 passing.

### 2026-12-20 — Chip sheet 2: climb, fight, crouch, power-up
- James's 2nd sheet (`../echo-chip-raw/src/chip-sheet-2.jpg`) → `tools/slice_chip2.py` → `assets/chip2.png` (30 frames, same scale as sheet 1).
- Ladders use the climb cycle; hold ↓ on solid ground to crouch; the wave plays the fight punch; part pickups play the power-up burst; death plays sheet 1's down frames (replaces the blink). One-shots via `b.act`. Tests: 103 passing.

### 2026-12-20 — Object art: anchor, wave, beacon, parts, crate, block
- 8 stills from James → `tools/slice_fx.py` → `assets/fx/*.png` (black backgrounds become soft glow alpha; magenta keyed). Anchor, wave ring (scaled to radius), checkpoint lamp (grey until lit), Servo Arm + Shard Sense pickups, crate, cracked block replace the code-drawn placeholders (kept as fallbacks). Hex crystal (`fragment2.png`) sliced but unused — the Designer shard stays the fragment.

### 2026-12-20 — Animated Scar background + shard art
- James's 10 s Scar animation aligned to the existing level art by image correlation (scale 1.33, crop 421×1263 @ 72,14), re-encoded 560×1680 with a 1 s crossfade seamless loop → `assets/scar-bg.mp4` (0.9 MB). All 20 platform traces still line up; static art stays as fallback. Played off-screen and drawn into the level each frame.
- Memory fragment now uses James's shard (`assets/fragment.png`, 24×24, additive blend + pulse). Sources in `../echo-chip-raw/src/`.

### 2026-12-20 — Phase 3: husks, wave, checkpoints, ghost, save (spec: `docs/specs/phase-3.md`)
- Husks: platform patrol + charge on sight, 18×14 inset hitbox (D5), one-hit kill; Servo push shoves them.
- Wave (Z): 34 energy, 1.2 s cooldown, weak 60 px / full 105 px (Capacitor Lattice); stuns 1.5 s, breaks cracked blocks, refunds 12 per fresh hit capped at 34 (D6).
- Death loop: freeze + flash, respawn at last checkpoint, husks/crates reset, LOST counter; checkpoints light up and point toward fragments (D8); ghost of the last failed run (D9).
- Save (D15): localStorage `echochip.save.v1`; title CONTINUE / N new game; R retries from the checkpoint keeping progress.
- `EC.createRun` / `EC.stepRun` now own the play loop; page handles events only. Husks + checkpoints placed in all levels; test room gets a husk, checkpoint and a cracked block hiding a fragment. F3 toggles the full wave.
- Gemini critique 05: accepted 6 (nearest push target, ghost restarts at checkpoint, null save fields, R keeps progress, beacon-height trigger, no refund for re-stun); rejected pushing stunned husks (spec: stunned = frozen) and 4 px sight band (40 px lets husks notice a jumping Chip).
- Tests: 97 passing. Pending: manual reload-resume check.

### 2026-12-20 — Phase 2: Servo Arm, energy, crates, pickups, Shard Sense (spec: `docs/specs/phase-2.md`)
- Servo Arm: C pull / X push to the nearest anchor (170 px) or crate; momentum carries; beam drawn cyan/amber. Tuning from the old build's `P`.
- Energy (D6): 100 max, 26/s drain, 13/s regen after 0.6 s; HUD bar flashes when empty.
- Crates: magnetic, solid, standable; reset on respawn. Part pickups grant abilities with a system line + bark; fragments refill energy; Shard Sense arrow at the screen edge.
- Scar: Shard Sense + Servo Arm pickups, 3 fragments, 1 anchor. Test room (key 0): goal 180 px up — scripted run wins with the Servo Arm, fails without; reachability graph agrees.
- Gemini critique 04: accepted 6 (jump cut after magnet, crate damping/cap, ladder clears magnet, edge arrow, crate reset, ground friction); rejected crate elevator (pull ≤ 1260 px/s² < gravity 1400 — test added) and deferred "Scar bypasses the Servo Arm" to Phase 5 level design.
- Debug: F1/F2 toggle abilities. Tests: 78 passing. Pending: manual feel check (keyboard + touch).

### 2026-12-20 — Slimmer download
- Opening GIFs → MP4 (10.8 MB → 0.65 MB); all four opening clips now play as `<video>` panels (`EC_VIDEOS`). GIF code removed.
- Source art moved out of the published repo to `../echo-chip-raw/src` (plus original GIFs/videos in `../echo-chip-raw/`); `tools/slice_props.py` reads from there (or `$EC_RAW`).

### 2026-12-20 — Levels 2 + 3, ladders, level flow
- Foundry Graves (`assets/src/foundry-2.jpg`) and Ascent Towers (`assets/src/towers-3.jpg`) added as 560×1680 levels with hand-traced catwalks/gantries. Their ledges are ~130 px apart, so ladders from the art + a few code-drawn beams (rust / steel) bridge them. Scar got 3 beams where gaps were too wide sideways.
- Ladders: ↑/W or ↓/S to grab and climb, Space to let go, ↑ still jumps away from ladders; ▲▼ touch buttons. ↑/W is now its own 'up' action.
- Level flow: title card per level; reaching the goal ledge loads the next; after level 3 "SKY LAB — TO BE CONTINUED". Lava/clouds send Chip back to the level start (until Phase 3). Keys 1–3 warp (debug).
- Tests: 63 passing, incl. a start→goal reachability check (height + sideways distance + ladders) for every level.

### 2026-12-20 — D21: 3 climbing levels + Sky Lab
- v1 structure: Scar → Foundry Graves → Ascent Towers → Sky Lab (short level + Voss + endings). Ladder and ROADMAP Phases 5–7.5 updated.

### 2026-12-20 — New Ch1 tower art
- James's tall tower (`assets/src/tower-1.jpg`, 1152×3456) is now the level: 560×1680 (~5.6 screens), flooded street → overgrown floors → exposed girders → Sky Lab above. 20 platforms hand-traced to awning, scaffold, fire escape, balconies and girders; old building art kept in `assets/src/`. Tests: 54 passing.

### 2026-12-20 — Phase 1 (in progress): tower level, double jump, camera
- Background is now one tall image (`building.png`, 560×840, ~3 screens) — no more tiling. 14 one-way platforms traced from the orange balconies + 2 added scaffold beams; ▲ SKY LAB marker on the top ledge.
- Movement: double jump, variable jump height, coyote + buffer (6 steps), fall-speed cap, drop-through with ↓/S. Vertical camera with deadzone, clamped to the level. `H` toggles platform/hitbox overlay; HUD shows height in m.
- D20 logged. Tests: 54 passing (incl. no-tunnelling sweep, camera deadzone, every platform reachable).

### 2026-12-20 — Solid props (early Phase 1 slice)
- Car, cones, barrier, dumpster are solid: Chip is blocked from the sides, can land/stand on top, bumps head from below. Building stays background; husk stays walk-through until Phase 3.
- `EC.STREET` layout + `EC.buildSolids` (insets per prop) in engine; `stepBox(b, input, solids)` resolves X then Y. Chip hitbox now 14×30 to match the sprite. Tests: 44 passing.

### 2026-12-20 — Opening video: fall → impact → wake
- Gemini made one 30 s clip (fall 0–11 s, impact flash 11.17 s, crater, close-up wake). Re-encoded to `assets/opening-4-fall-impact-wake.mp4` (640×360, no audio, 1.3 MB); raw files moved to `../echo-chip-raw/`.
- Played in a `<video>` behind the canvas; the 7 lines from "Altitude loss critical" to "Directive unknown" are pinned to the clip (IMPACT on step 310, total 1440 after trimming 6 s of fall). Code flash/shake skipped over video; alarm tint limited to 3 s. Tests: 37 passing.

### 2026-12-20 — Title screen art
- James's generated title (`assets/src/title.jpg`) scaled to `assets/title.png` (560×300). Logo + PRESS START are baked in, so code-drawn logo/prompt only show as fallback; PRESS START pulses via a letter mask (`assets/title-press.png`); light rain overlay kept.

### 2026-12-20 — Gemini critique 03 fixes
- Music no longer floods notes after a hidden tab; IMPACT flash now uses line-local time (was invisible); GIF panel retries until loaded; husk moves in the fixed step; fractional scale on screens under 560×300; touch pad hidden until gameplay, pause button added; noise buffer reused; missing-asset entries commented out (no 404s). Tests: 35 passing.

### 2026-12-20 — D19 vertical climb
- Game is now an ascent to Voss: main path up, optional side shafts down for fragments; 560×300 kept with vertical camera. v1 chapters: Scar → Ascent Towers → Sky Lab. ROADMAP Phases 1, 5, 6 updated.

### 2026-12-20 — Street props + husk
- New art moved to `assets/src/` with readable names; `tools/slice_props.py` keys out magenta and writes `assets/props/*.png` + `assets/props.js`: dumpster, car, cones ×3, barrier, husk walk ×4, building background (200×300).
- Game screen is now a placeholder demo street: parallax building, props, walking husk, noir grade + rain. No collision yet (Phase 1/3).

### 2026-12-20 — Chip sprite
- James's character sheet (`sprite/1000108220.png`) sliced by `tools/slice_sprites.py` into `assets/chip.png` + `assets/chip.js`: 25 frames, 37×34 cells, ~32 px tall. Anims: idle 4, run 4, jump 3, magnet 4, wave 3, hurt 3, down 4.
- `EC.chipFrame` picks anim from state/input; sprite drawn feet-anchored on the box, flipped by facing. Tests: 34 passing.

### 2026-12-20 — Phase 0.6 Front end (spec: `docs/specs/phase-0.6.md`)
- Power-on prompt → Voss-Dyne ROM-check boot (memory lattice FRAGMENTED) → stripe loading screen → title (rain, skyline, PRESS START) → opening scene (STORY_ARC lines, typewriter, alarm, IMPACT flash + shake) → game.
- Procedural chiptune title theme + drone + SFX (D3). Scanlines.
- `assets/assets.js` manifest; PNGs optional with code fallback (D17). `.nojekyll` for GitHub Pages.
- Opening uses three animated GIF panels (Sky Lab → NON-COMPLIANT → kick) shown behind the canvas, captions in a bottom band.
- Tests: 28 passing (13 new). Pending: manual check, Gemini critique.

### 2026-12-20 — Rebuild kickoff + Phase 0
**Project**
- Archived old build to `../echo-chip_retired` (full copy incl. git history, verified identical). New repo started with README, STORY_ARC, LORE_SNIPPETS carried over.
- Gemini CLI adopted as critic. Critique 01 (design docs) and 02 (roadmap) saved as `gemini-critique-0N.md`.
- Added `DECISIONS.md` (D1–D16), `ROADMAP.md` (Phases 0–8, measurable gates), `ART_PROMPTS.md` (concept-art prompts + palette).
- D11 refined: logic lives in classic script `engine.js` (still works from file://, testable in Node).

**Phase 0 — Skeleton** (spec: `docs/specs/phase-0.md`)
- `engine.js`: fixed 60 Hz step with 5-step cap, keymap, input with per-source holds and one-step press edges, split-magnet helper, placeholder box physics.
- `index.html`: integer-scaled pixelated 560×300 canvas, keyboard + touch pad (split PUSH/PULL button), pause, restart, steps/s readout, release-all on blur.
- `tests/run.js`: 15 tests, all passing (`node tests/run.js`).
- Pending for Phase 0 gate: manual check on desktop and phone (~60 steps/s, box moves/jumps).
