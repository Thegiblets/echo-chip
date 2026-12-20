# Phase 2 — Ladder + magnetism

Goal: Chip earns abilities from part pickups; the Servo Arm pulls/pushes against magnetic anchors and crates, costing energy; Shard Sense points to memory fragments.

## Abilities (D1, D13)
- Stored on Chip: `abil = { shard: false, servo: false }` (save comes in Phase 3, D15).
- **Part pickup** in a level grants one ability, shows a bark for 3 s and a system line (`SERVO ARM ONLINE`).
  - Servo Arm bark (README): "This hand. I remember it."
  - Shard Sense: system line only (`SHARD SENSE ONLINE`) — no lore line exists; don't invent one.
- Debug: `F1` toggles Servo Arm, `F2` toggles Shard Sense.

## Servo Arm (pull C / push X; touch: split button, D4)
Tuning from the old build's `P`:

| Constant | Value |
|---|---|
| range | 170 px (centre to target) |
| strength | 4200 px/s² × (0.55 + 0.45·d/range); push × 0.85 |
| damping while magnetised | ×0.985 per step |
| max speed while magnetised | 430 px/s |
| gravity while magnetised | ×0.35 |

- Target = nearest anchor within range; a crate is chosen instead if it is nearer.
- **Anchor**: Chip is pulled toward it / pushed away. Momentum carries after release (decays ×0.985/step in air, ×0.8 on ground).
- **Crate** (24×24, solid, standable, gravity, friction): pulled toward / pushed away from Chip (horizontal full, vertical ×0.6, strength ×0.5).
- Without the Servo Arm, C/X do nothing.

## Energy (D6)
| | |
|---|---|
| max | 100 |
| drain while magnetised | 26 / s |
| regen | 13 / s, after 0.6 s without use |
| empty | magnet stops; HUD bar flashes |

Wave cost (34) and refunds arrive with the wave in Phase 3.

## Fragments + Shard Sense
- Fragments are pickups (`frags`), counted per level. HUD shows `◆ n/total`.
- With Shard Sense, an amber arrow at the screen edge points to the nearest uncollected fragment.

## Test room (debug key `0`)
One screen: start on the floor, goal ledge 180 px up (above double-jump reach of 118), anchor above it.

## Done when
- `node tests/run.js` passes, including:
  - energy: 1 s magnetised = 74 ± 0.5; regen waits 0.6 s, then 13/s; empty energy stops the magnet;
  - pull moves Chip toward an anchor, push away; out of range does nothing; no Servo Arm does nothing;
  - crate is pulled toward Chip and can be stood on;
  - **test room: a scripted run with the Servo Arm reaches the goal; without it the goal is unreachable** (reachability graph + the same script fails);
  - pickups grant abilities once; Shard Sense points at the nearest uncollected fragment.
- Manual: Servo Arm and Shard Sense pickups placed in The Scar with 3 fragments; magnet feels controllable on keyboard and touch.
