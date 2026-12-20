# Phase 3 — Hazards, death loop, save

Goal: the climb can be lost and retried fairly. Husks kill, the wave stuns them and breaks cracked blocks, checkpoints catch Chip, the last failed run replays as a ghost, and progress survives a reload.

## Husks (D5: one-hit kill, forgiving hitbox)
- Ground crawlers (art: `husk` 26×21, 4-frame walk). Each patrols the platform (or floor) it spawns on, turning at the edges.
- **Sight:** Chip within 140 px horizontally and 40 px vertically on the same level → charge toward Chip (still never leaves its platform).
- Speeds: patrol 40 px/s, charge 64 px/s (old build max 58).
- **Hitbox:** 18×14, inset from the art (4 px each side, 7 px off the top). Touching it while not stunned kills Chip.
- **Stunned** (wave): 1.5 s, harmless, frozen, drawn greyed.
- Servo Arm **push** shoves a husk away (horizontal only, stays on its platform).

## Wave (Z; touch WAVE)
| | Weak pulse (Core) | Full burst (Capacitor Lattice, Phase 7) |
|---|---|---|
| radius | 60 px | 105 px |
| cost | 34 energy | 34 |
| expands at | 400 px/s | 400 px/s |
| cooldown | 1.2 s | 1.2 s |
| air kick | −130 px/s vy if airborne | same |
- Not enough energy → no wave, energy bar flashes.
- **Refund (D6):** each husk stunned or block broken refunds 12 energy, at most 34 per wave (a wave can pay for itself, never profit).

## Breakables
Cracked blocks (solid rects with `breakable`). A wave that reaches one destroys it (refund applies). They return on death? **No** — broken stays broken for the level attempt (they're doors, not traps).

## Death + respawn
- Causes: touching an unstunned husk; landing on a hazard floor (lava, clouds).
- 0.6 s death freeze with flash, death tally +1, then respawn at the **last activated checkpoint** (or level start), energy full, husks and crates back home, waves cleared. Pickups and fragments already collected stay collected.

## Checkpoints (D8)
- Level objects `{x, y}` (y = surface they stand on). Touching one activates it (sound + light on); only forward progress counts (higher index).
- An active-or-nearby checkpoint shows a faint beam pulsing toward the nearest uncollected fragment.

## Ghost (D9)
- Chip's position and frame are recorded every step since the last respawn.
- On death that recording becomes the ghost and plays back translucent from the next respawn. Only the last failed run is kept.

## Save (D15)
- `localStorage['echochip.save.v1']` = `{ v: 1, level, checkpoint, abil, deaths, frags: { [level]: [indexes] } }`.
- Written on checkpoint activation, pickup, fragment, and level change.
- Title: with a save → `CONTINUE` (press start goes straight to the saved checkpoint, skipping the opening); `N` = new game (clears the save).
- Corrupt or wrong-version data is ignored (fresh game).

## Done when
- `node tests/run.js` passes, including: husk hitbox inset (touching the art's corner does not kill; overlapping the body does); husk patrols and turns at edges, never leaves its platform; stun lasts 1.5 s (90 steps) and a stunned husk is harmless; wave cost/cooldown/no-energy; refund 12 per hit capped at 34; breakable removed by a wave; death → respawn at last checkpoint with husks reset and deaths +1; ghost = last failed run only; save → load round-trip equal; corrupt save → null.
- Manual: reload mid-level resumes at the checkpoint with abilities, fragments and deaths intact.
