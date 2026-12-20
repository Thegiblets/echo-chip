# Phase 5.5 — Shared boss system + Scar boss (D26, D28)

> **D28 update:** the Scar boss is now the **Crane Mech** (James's sheet, `tools/slice_boss.py` → `assets/boss/crane.png`). Loop: idle (70) → SLAM tell (45) → two floor shockwaves (150 px/s, jump them) → open (70); next cycle SWEEP tell (40) → sweep (24, low box 100 px in front) → open. PUSH during a tell jams it open. 3 HP. Husk Prime below stays in the code as the system's second boss type.

## Goal
One boss system in `engine.js` that every level's mini boss and the Sky Lab Crane Mech can reuse. First user: **Husk Prime**, the Scar's mini boss.

## Mechanic first (no new verbs)
Husk Prime is beaten with moves Chip already has:
- **Dodge:** it telegraphs (flashes, stops), then charges along the ledge. Chip double-jumps over it.
- **Strike:** after a charge it slumps, open, for 1 s. A wave hit then costs it 1 HP. A wave at any other time clangs off (no damage, no refund).
- 3 HP. Contact kills Chip during walk, tell and charge.

## States
`sleep → roar (60) → walk (90, 30 px/s toward Chip) → tell (40) → charge (180 px/s to the ledge end) → open (60) → walk …`
A hit in `open` → `hurt` (30, harmless) → walk. HP 0 → `down` (stays down).

## Arena
Scar top roof (y 238, x 107–299), between CP4 and the goal. Home x 270. Wakes when Chip stands on that roof.
- The goal is locked while any boss in the level is not down (`atGoal` checks `bossesDown`).
- Death resets a live boss to `sleep` at full HP. A downed boss stays down for the run. Not saved yet: reloading at CP4 brings it back (accepted for now).

## Data
Level gets `bosses: [{ type: 'prime', x, y }]` (x = centre, y = surface). `BOSS_TYPES[type]` holds size, HP, speeds and timings, so new bosses are new entries plus, when needed, their own step function.

## Events
`boss_wake`, `boss_block`, `boss_hit`, `boss_down`; death cause `'boss'`.

## Story (STET)
No new lines. Staged with canon lines only:
- wake → field guide `prime` + thought `mono.enemy[0]`;
- down → thoughts "I won't end like them." / "I can't." (from `mono.enemy`).
Any new boss lines go to DCR-003 as PROPOSED.

## Art
None supplied yet: the husk sprite drawn at 2×, red-tinted; flashes during `tell`, grey while `open`/`down`. HP pips over its head while awake.

## Done when
- Tests: state machine, wave only hurts when open, 3 hits → down, goal locked until down, death resets, simulated dodge-and-strike fight wins.
- Manual: James beats it in a few tries; it reads as fair.
