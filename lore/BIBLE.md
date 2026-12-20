# ECHO CHIP — Design Bible (STET ledger)

Canon is what ships on the cart. Statuses: **SHIPPED** (in the build, or a lead decision in DECISIONS.md) · **PROPOSED** (any other source; only James ships or cuts) · **CUT** (kept here, never deleted).
Layers: IN-PLAY · ON-SCREEN · BOOKLET · BIBLE-ONLY · UNKNOWN.
Change requests live in `lore/dcr/`. Story text sources: `lore/STORY_ARC.md`, `lore/LORE_SNIPPETS.md`, `lore/README_STORY.md`.

## Budget (proposed by STET, needs James to confirm)
| Item | Limit | Use now |
|---|---|---|
| Thought line | ≤ 60 chars | 60 max (enforced in code) |
| Per level | 2 intro thoughts + 1–2 height thoughts · 3 fragment lines · ≤ 2 voice logs · 1 chapter card | Scar at limit |
| Memory / log card | ≤ 10 wrapped lines | Log 22, 24 are longer: they need a 2-page card or trimming (lead call) |
| Story flags | 32 | 18 used + 5 committed (boss, 3 mini bosses, ending) = 23 |
| Enemy types per level | ≤ 2, plus 1 mini boss per level and 1 big boss (R1) | 1 (Husk) |
| Levels | 4 (D21) | 3 built |

## Entries
| id | Entry | Kind | Status | Layer | Hooks |
|---|---|---|---|---|---|
| #001 | THE SCAR | level | SHIPPED | IN-PLAY | `TOWER`; servo gate; 4 beacons |
| #002 | FOUNDRY GRAVES | level | SHIPPED (layout only; story in from 4.6) | IN-PLAY | `FOUNDRY` |
| #003 | ASCENT TOWERS | level | SHIPPED (layout only) | IN-PLAY | `TOWERS`; "The Order" side shaft is planned, not built |
| #004 | SKY LAB | level | SHIPPED decision (D21), not built | — | — |
| #005 | Echo Chip / Asset A-17 | actor | SHIPPED | IN-PLAY | player; sprite sheets 1–3 |
| #006 | Dr. Elara Voss | actor | SHIPPED as voice; body not built | ON-SCREEN | Logs 03/09/14/17/19; opening clip 2 |
| #007 | Husk | actor | SHIPPED | IN-PLAY | `husks`; field guide |
| #008 | Crane Crawler | actor | SHIPPED: Foundry/Towers enemy (R4) and Foundry mini boss (R6). Not built | IN-PLAY | `../echo-chip-raw/src/enemies-sheet-1.jpg` |
| #009 | Bell Diver | actor | Deferred past v1 (R4, R6); art kept | — | same sheet |
| #010 | Coil Stalker | actor | SHIPPED as the Towers mini boss (R6). Not built | IN-PLAY | same sheet |
| #011 | Crane Mech (boss) | actor | **SHIPPED** as the Sky Lab big boss (R1), not built | IN-PLAY | `boss-crane-mech.jpg`; guards Voss's door |
| #012 | Shard Sense | item/verb | SHIPPED | IN-PLAY | `abil.shard` |
| #013 | Servo Arm | item/verb | SHIPPED | IN-PLAY | `abil.servo`; required in the Scar |
| #014 | Gyro Spine (wall grip) | item/verb | SHIPPED decision (D12), not built | — | — |
| #015 | Capacitor Lattice | item/verb | SHIPPED decision, not built (`abil.capacitor` exists, F3 debug) | — | — |
| #016 | Crown Antenna | item/verb | SHIPPED (D13 + R5): picked up at the Sky Lab threshold; the narrative key that enables CHOOSE WHAT SURVIVES. Not built | IN-PLAY | Sky Lab entrance pickup → final terminal |
| #017 | Memory fragments | item | SHIPPED | IN-PLAY + ON-SCREEN | `frags`, 3 per level |
| #018 | Beacons / checkpoints | item | SHIPPED | IN-PLAY | `checkpoints`; recall offers |
| #019 | Wave pulse | verb | SHIPPED | IN-PLAY | `fireWave` |
| #020 | Opening (fall) | cutscene | SHIPPED | ON-SCREEN | 4 MP4 clips + `OPENING` lines |
| #021 | Endings: Mercy / Ascension / Ruin | ending | SHIPPED decision (D10), not built | — | text in STORY_ARC Part Seven |
| #022 | Aethelburg ("THE SKY LIES") | place/string | SHIPPED (N9): a sign prop in the Scar near CP 1. Built (code-drawn) | ON-SCREEN (prop) | Scar sign; code-drawn until James supplies art |
| #024 | Mini bosses (R6): Scar = **Husk Prime** (oversized husk) · Foundry = **Crane Crawler** · Towers = **Coil Stalker** | actor ×3 | SHIPPED, not built | IN-PLAY | one shared boss system, tuned per level |
| #023 | Voss-Dyne / the board | faction | SHIPPED name (boot ROM, title footer) | ON-SCREEN | boot screen; Log 14 |

## Flags (story state)
| Flag | Set | Read | Notes |
|---|---|---|---|
| `abil.shard`, `abil.servo` | part pickup | arrow, magnet, hints, servo gate | persist across levels ✓ |
| `abil.capacitor` | F3 debug only | wave radius | not set in play yet |
| `frags[L]` ×3 levels (9) | fragment pickup | HUD, level select, all-fragments memory | |
| `reached` | save | level select | |
| `story` seen set | story beats | once-only | unbounded id set, not bits. Count against the budget by beat (~40) |
| checkpoint `cp` | beacon touch | respawn | |
| `skylab_boss_defeated` | Crane Mech defeat | Voss's blast door | SHIPPED (R1/K10), not built |
| `miniboss_done[L]` ×3 | mini boss defeat | level exit / respawn | new with #024, not built |
| `ending_selected` 0–3 | the choice | ending scene, credits | SHIPPED (K10), not built |

## Endings as flag states (SHIPPED decision D10; flags proposed)
| Ending | Condition | Canon text |
|---|---|---|
| MERCY "The Door" | at CHOOSE WHAT SURVIVES, input = PULL | STORY_ARC Ending B, Log 24 v2 |
| ASCENSION "The Signal" | input = PUSH | Ending C, Log 24 v3 |
| RUIN "The Fire" | input = WAVE | Ending A, Log 24 v1 |
No fragment or behaviour gating today. DCR-001 proposes gating; that changes D10, so it's lead only.

## Name-lock and continuity bugs (STET audit of existing docs)
| # | Bug | Where | Fix needed (lead) |
|---|---|---|---|
| N1 | Level names drift: cards say **THE FOUNDRY** and **THE TOWERS**; entries say FOUNDRY GRAVES and ASCENT TOWERS | LORE_SNIPPETS transition cards (shipped strings) | **RULED:** the card's short form (THE FOUNDRY, THE TOWERS) is accepted as the chapter-card title; level names stay FOUNDRY GRAVES and ASCENT TOWERS. |
| N2 | Level numbering: STORY_ARC says Level 3 Foundry, 4 Towers, 5 Sky Lab; D21 says 2/3/4 | STORY_ARC | **FIXED:** D21 note at the top of STORY_ARC; lines unchanged. |
| N3 | Gyro Spine = "air control, stable landing" in README_STORY, but wall grip in D12 | README_STORY ladder | **FIXED:** README_STORY line annotated CUT; D12 wall grip stands. |
| N4 | Ending selection: STORY_ARC uses [R]/[M]/[A] keys; D10 uses verbs | STORY_ARC Part Seven | **FIXED:** [R]/[M]/[A] annotated CUT; verbs plus hold-to-commit (R7). |
| N5 | "Exit gate" in the Deeps F3 and the old README; the build has no gates (goal ledge) | STORY_ARC | **FIXED:** annotated as the goal ledge; line unchanged. |
| N6 | Log 17 has two openings: "If you are hearing this, then you endured what I ordered" (Log 17) / "If this reaches you…" (README) / "If you are hearing this, then you survived the drop" (Deeps F1) | three docs | **RULED:** the LORE_SNIPPETS Log 17 is canon; the README wording is a variant; the Deeps "survived the drop" line is a memory variant. |
| N7 | Log 19 and Log 22 open with the same sentence | LORE_SNIPPETS | **RULED:** intentional echo; both openings stay (the log title tells them apart). |
| N8 | Deeps level CUT by D21, but its fragments ("The Question", "The Witness") have no new home; only "The Order" is placed (Towers) | D21 | **RULED:** the Deeps fragments "The Question" and "The Witness" become beacon memories in the Towers side shaft, beside "The Order" (the side shaft is the Deeps). |
| N9 | Aethelburg / "THE SKY LIES" is written canon with no in-game hook | STORY_ARC Scar F3 | **RULED:** add a Scar sign prop (WELCOME TO AETHELBURG / THE SKY LIES). |

## Lead rulings (James, 2026-12-20)
| R | Ruling | Logged against |
|---|---|---|
| R1 | "Mini boss per level, big boss in lab." The Crane Mech is the Sky Lab big boss; each of Scar, Foundry and Towers gets a mini boss. | DCR-002 K3 SHIPPED (Sky Lab); DCR-001 C13 CUT (Foundry-threshold "WARDEN G-01" superseded); new entry #024 |
| R2 | Keep the canon ending images. | DCR-002 K7, K8 CUT |
| R3 | Ship the buffer-overflow reason and the boot-screen line. | DCR-002 K11, K12 SHIPPED. Old boot lines stay in the ledger; the new line is added, not swapped. Built: BUFFER CYCLE 99.4% // OVERFLOW IMMINENT |
| R4 | Minimum enemy set yes (Husk, Crane Crawler, Crane Mech). | DCR-002 K13 SHIPPED, amended by R1 (mini bosses may use the deferred Bell Diver / Coil Stalker art: lead to assign) |
| R5 | Crown Antenna: "I like the narrative." It's picked up at the Sky Lab threshold as the narrative key that enables the final verb choice. | DCR-001 risk note 3 SHIPPED → #016 |

| R6 | Mini bosses: Scar = Husk Prime, Foundry = Crane Crawler, Towers = Coil Stalker (James accepted STET's suggestion; STET picked the Coil Stalker over the Bell Diver because it walks, so no flight system is needed). Bell Diver deferred. | #024, #008–#010 |
| R7 | Hold to commit on the ending choice: the verb must be held about 1 s, with a fill ring. | DCR-002 K6 SHIPPED with this amendment |
| R8 | Ending gating, delegated to STET ("you decide"). **No gating**: all three endings stay open by verb (D10 unchanged). Collecting all 9 fragments adds the canon post-credits scene "PROJECT ECHO — PHASE 2" as a bonus, not a lock. Override logged; the lead can reverse it. | DCR-001 C21 modified; new flag `all_frags` is derived from `frags` (no new bit) |
| R9 | Cut C7, C14, C16, C19. | DCR-001 |
| R10 | Fix the name-lock bugs N1–N9 in one pass. | Name-lock table: all fixed or ruled |
| R11 | **Retcon (visible):** the Crane Mech is the Scar boss, not the Sky Lab big boss. Supersedes R1 (Crane Mech = Sky Lab) and R6 (Scar = Husk Prime). | James, 2026-12-20, on the boss art. Husk Prime moves to an unassigned slot; Sky Lab big boss is OPEN. DCR-002 K3/K4 (Crane Mech in the Sky Lab) are superseded. |

## Change requests
| DCR | Subject | Source | Status |
|---|---|---|---|
| [DCR-001](dcr/DCR-001.md) | The reason, world truth, enemy origins, scenes per level | Gemini (outside AI) | Partly ruled (C13 CUT; Crown Antenna SHIPPED); the rest PROPOSED |
| [DCR-002](dcr/DCR-002.md) | Closing the game: Sky Lab, boss, the ending staging, minimum enemy set | Gemini (outside AI), 2nd pass | Partly ruled (K3, K11–K13 SHIPPED; K7, K8 CUT); the rest PROPOSED |
