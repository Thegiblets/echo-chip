# Phase 5 — Level 1: The Scar

**Done when:** a fresh tester finishes The Scar in under 10 minutes without help (James runs this), and every Chapter 1 line appears (tested).

## Level flow (bottom → top)
| Height | Beat | What teaches it |
|---|---|---|
| Street | Wake, move, jump, first husk | Hints painted on the walls; "At Game Start" memory offered where Chip woke |
| Fire escape | Double jump → **Shard Sense** | Double-jump hint (on the street, before the first high ledge); shard pickup; fragment 1 |
| Mid floors | Fragment pickups, CP 1, height thought "No uplink. No command chain." | Shard Sense arrow |
| Servo floor | **Servo Arm**, CP 2, "Alone is still online." | Pickup bark |
| **Servo gate** | The girder at y 450 is gone. The only way up is to pull to a node at (430, 330) from the ledge at y 490 (in range from a standstill); CP on that ledge | "HOLD C: PULL" hint by the ledge (touch: "HOLD PULL") |
| Roof | CP 4 (Log 03), fragment 3, goal ▲ SKY LAB → chapter card | — |

## Text layer (D7, D23): all Chapter 1 lines
- Intro lines 1–2 on first steps (already in). Lines 3–4 come as height thoughts at feet < 1250 and < 700.
- "At Game Start" memory: offered at the wake-up spot ("◆ RECALL"; stand still).
- Fragments 1–3, Log 03, the THE SCAR card: already in from Phase 4.6.

## Hints (new)
`L.hints: [{ x, y, key, touch, need? }]` are faint world-space text drawn on the background. The keyboard or touch wording is chosen by whether the pad is showing. `need: 'servo'` hides a hint until the part is owned.

## Tests
- The Scar needs the Servo Arm: a scripted pull from the y 490 ledge reaches y 322; the same script without the Servo Arm fails; the jump-only reachability graph fails without the anchor.
- Every Chapter 1 line from `lore/LORE_SNIPPETS.md` (intro ×4, fragments ×3, the card) appears in the story data.
- The hints and the start memory exist.

Critique 09 (Gemini): accepted node in range from a standstill, double-jump hint before the first high ledge, roof husk moved to the y 579 ledge, CP on the gate ledge; rejected lowering the awning (double jump is baseline, D20) and "pull drops you back down" (the scripted test lands on the roof).
