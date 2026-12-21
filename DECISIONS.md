# Echo Chip — Decisions

Rebuild from scratch (old build archived at `../echo-chip_retired`). Claude + James build; Gemini CLI critiques.

| # | Date | Decision | Source |
|---|---|---|---|
| D1 | 2026-12-20 | Keep the ability ladder. Chip starts weak; levels are designed around each unlock. | Critique 01 #1 (rejected Gemini's fix) |
| D2 | 2026-12-20 | First release = 3 chapters: Scar (surface), Deeps, Sky Lab. Foundry + Towers are post-launch. | Critique 01 #8 |
| D3 | 2026-12-20 | Audio is procedural Web Audio only (rain, drones, blips). Voss logs are teletype text. | #2 |
| D4 | 2026-12-20 | Touch: one split magnet button (top half = push, bottom half = pull), plus left/right/jump/wave. | #3, revised by critique 02 |
| D5 | 2026-12-20 | Husks stay one-hit kill, with forgiving hitboxes and dense checkpoints. | #4 (partial) |
| D6 | 2026-12-20 | Wave stun/break refunds energy. | #5 |
| D7 | 2026-12-20 | Long lore only at checkpoints/transition cards; short barks in play. | #6 |
| D8 | 2026-12-20 | Checkpoints pulse toward uncollected fragments. | #7 |
| D9 | 2026-12-20 | Ghost replay keeps only the last failed run. | #9 |
| D10 | 2026-12-20 | Ending choice is enacted: Pull = Mercy, Push = Ascension, Wave = Ruin. | #10 |
| D11 | 2026-12-20 | Single `index.html` (must run from file://; ES modules don't). If it gets too big, add a tiny local server then split. | #8; critique 02 rejected modules-from-day-one |
| D12 | 2026-12-20 | Air control is baseline from Phase 1. Gyro Spine grants wall grip instead. | Critique 02 |
| D13 | 2026-12-20 | Fragment pointer is an early passive part in Ch1; Crown Antenna becomes an overload verb for the Voss confrontation. | Critique 02 |
| D14 | 2026-12-20 | Atmosphere/palette pass happens before level building. | Critique 02 |
| D15 | 2026-12-20 | Progress saved to localStorage (chapter, checkpoint, abilities, deaths). | Critique 02 |
| D16 | 2026-12-20 | Every phase has a measurable "done when"; a debug overlay (Phase 0.5) supports testing. | Critique 02 |
| D17 | 2026-12-20 | Host on GitHub Pages (static, relative paths, `.nojekyll`). James draws art/sprites as PNGs in `assets/`, listed in `assets/assets.js`; anything missing falls back to code-drawn art. Replaces "sprites are hand-built grids". | James |
| D18 | 2026-12-20 | Front end (power-on, arcade boot, load, title, opening scene, chiptune) built now as Phase 0.6, ahead of the Phase 5 intro. | James |
| D19 | 2026-12-20 | **Vertical climb.** The game is an ascent to Voss in the Sky Lab. Main path goes up; optional side shafts dive down for memory fragments. Screen stays 560×300; camera scrolls vertically (and horizontally where a floor is wider than the screen). Amends D2: v1 = Scar → Ascent Towers → Sky Lab; Deeps beats (Fragment 1 "The Order" — the termination order) live in the tower side shafts. STORY_ARC text kept, re-placed. | James |
| D20 | 2026-12-20 | **Double jump is baseline** (needed for the vertical climb). Jump ~66 px, jump + double ~118 px; hold for height, tap for a hop; coyote 6 steps, buffer 6 steps. Platforms are one-way (jump up through, ↓/S to drop). Levels are tall single backgrounds with platforms traced from the art; gaps the art can't bridge get added scaffold beams. | James |
| D21 | 2026-12-20 | **v1 = 3 climbing levels + Sky Lab.** 1 The Scar (ruined tower), 2 Foundry Graves (burning factory + smokestack), 3 Ascent Towers (cables, girders, clouds), 4 Sky Lab (short interior climb → Voss confrontation → D10 endings). The Deeps' "The Order" fragment lives in a side shaft. Amends D2 and D19. | James |
| D22 | 2026-12-20 | **Menu system (Phase 4.5).** Title menu (Continue/New/Level Select/Options/Controls/Credits), pause menu (Resume/Restart CP/Options/Controls/Quit), NO-default confirms for erase/restart/quit, settings in `echochip.settings.v1`, level select unlocks by `reached`, 30 s attract demo. Touch: tap moves, tap again selects. Spec `docs/specs/phase-4.5-menus.md`. | James; critique 07 |
| D23 | 2026-12-20 | **Story in play (Phase 4.6).** Verbatim lore delivered at player-caused moments: thoughts (level intro, fragments, first husk, every 2nd death), memories and Voss logs offered at lit beacons (stand still to recall), chapter cards on level complete. Seen beats saved in `story`. Spec `docs/specs/phase-4.6-story.md`. | James; critique 08 |
| D24 | 2026-12-20 | **Field guide.** First-encounter windows (art + what it is + SURVIVE/TIP), once per save: movement at the first level start, husk on first sighting, each part on pickup, beacon on first checkpoint. Keyboard or touch wording. Needs a fresh press after ½ s to close (player is mid-action). Re-readable from Pause → FIELD GUIDE. New enemies get an entry when they're added. | James |
| D25 | 2026-12-20 | **Story spine and bosses** (lore/BIBLE.md R1–R5). Reason: Echo's memory buffer is degrading toward a husk's loop; it climbs to make Voss answer why it was made to think. One mini boss per level plus the Crane Mech as the Sky Lab big boss guarding Voss's door. Minimum enemy set: Husk, Crane Crawler, Crane Mech. Canon ending images kept. Crown Antenna is picked up at the Sky Lab threshold as the key to CHOOSE WHAT SURVIVES. | James via STET (DCR-001/002) |
| D26 | 2026-12-20 | **Bosses assigned, ending choice rules** (BIBLE R6–R10). Mini bosses: Scar = Husk Prime, Foundry = Crane Crawler, Towers = Coil Stalker (all on one shared boss system); Bell Diver deferred. Ending choice needs the verb held about 1 s. No ending gating; all 9 fragments unlock the canon post-credits scene. Story-doc name-lock fixes N1–N9 recorded as notes; no story lines rewritten. | James via STET |
| D27 | 2026-12-20 | **Touch controls v2** (replaces the on-screen pad, D-pad art retired). Drag on the left half = move/climb (floating origin); touch the right half = jump (hold for height, again in the air = double jump); a still tap on the left also jumps. WAVE, PULL, PUSH as small buttons in a top corner (PULL/PUSH only once the Servo Arm is owned); OPTIONS → ABILITY BUTTONS: TOP RIGHT / TOP LEFT; pause in the other corner. | James |
| D28 | 2026-12-20 | **Crane Mech is the Scar boss** (retcon of R1/R6, BIBLE R11). James's boss sheet goes in the first level: SLAM (floor shockwaves both ways) and SWEEP (low swing), stuck hammers = open to the wave, PUSH jams a wind-up, 3 HP. Husk Prime stays in the code for a later level. The Sky Lab needs a new big boss (open). | James |
| D29 | 2026-12-20 | **Prologue before the ejection.** NEW GAME plays a text crawl + 3 cut scenes (still art with slow zoom/pan, typed captions), then the existing opening. All text verbatim from `lore/README_STORY.md` (no new canon). A press skips one beat. Art in `assets/prologue/`, code-drawn placeholders until it exists. | James |
| D30 | 2026-12-20 | **Voice.** Three voices: NARRATOR (prologue, opening second-person lines), CHIP (thoughts, memories, chapter cards, boss lines), DR. VOSS (voice logs). Each line keyed by `voiceId` (speaker + text hash); a recorded `assets/voice/<id>.mp3` listed in the manifest replaces browser speech line by line. System lines and UI are silent. OPTIONS → VOICE volume (0 = off); pausing holds the voice. | James |
| D31 | 2026-12-21 | **Echo's theme** (playtester Ethan's idea). One 4-note motif (A C E D) with an LSDJ-style delay echo, written as a tiny tracker in `engine.js` (`musicStep`). Layers join by fragments recovered over the whole game: 0 motif+bass, 1 fuller bass, 3 drums, 5 arpeggios, 7 counter-melody, 9 harmony. Levels play it ambient with the melody coming and going (16-bar cycle), own key/tempo per level; title and boss versions; the motif is the fragment sting. Pulse-wave channels (Game Boy duty cycles). | James |

## Ladder for the v1 release (D21)

| Level | Unlocks |
|---|---|
| 1 The Scar | Core (move, jump, double jump, weak pulse) → Shard Sense (passive fragment pointer) → Servo Arm (pull/push) |
| 2 Foundry Graves | Gyro Spine (wall grip — smokestack shafts) |
| 3 Ascent Towers | Capacitor Lattice (full wave burst) |
| 4 Sky Lab | Crown Antenna (overload verb, full archive) |

Fabricator Node and Aegis Shell are deferred with Foundry/Towers.
