# Phase 4.5 — Menu system (D22)

80s/90s console feel: a framed panel over the title art or the frozen game, an amber blinking ▶ cursor, a blip on every move, a chime on select and a low buzz on back. Every screen has a BACK row, so touch works without hardware buttons.

**Done when:** every menu can be reached and left with keyboard alone and with touch alone; settings survive a reload; New Game never wipes a save without a YES; the tests cover the menu logic.

## Layout (560×300)
```
            ECHO CHIP (title art)
        ┌──────────────────────────┐
        │  ▶ CONTINUE   L2 · ◆4/9  │   amber = selected, pale = item,
        │    NEW GAME              │   slate = disabled / locked
        │    LEVEL SELECT          │
        │    OPTIONS               │
        │    CONTROLS              │
        │    CREDITS               │
        └──────────────────────────┘
   ↑↓ MOVE  SPACE/ENTER OK  ESC BACK      © 2026 GIBLETS — INSERT COIN blink
```

## Tree
| Screen | Rows |
|---|---|
| TITLE | CONTINUE (only with a save; shows level, checkpoint, fragments) · NEW GAME · LEVEL SELECT · OPTIONS · CONTROLS · CREDITS |
| NEW GAME confirm (only with a save) | "ERASE SAVE?" NO (default) / YES |
| LEVEL SELECT | 1 THE SCAR · 2 FOUNDRY GRAVES · 3 ASCENT TOWERS · 4 SKY LAB — levels not reached show `????` and can't be picked; BACK |
| OPTIONS | MUSIC ◀ 0–10 ▶ · SFX 0–10 · AMBIENCE 0–10 · SCANLINES ON/OFF · QUALITY AUTO/LOW · BACK |
| CONTROLS | Key list plus the touch layout picture; BACK |
| CREDITS | Scrolling credits (James — design, art; Claude — code; Gemini — critic); BACK |
| PAUSE (in game) | RESUME · RESTART CHECKPOINT · OPTIONS · CONTROLS · QUIT TO TITLE (confirm NO/YES) |
| ATTRACT | After 30 s idle on the title, the opening plays as a demo; any input returns to the title |

## Input
| Action | Keys | Touch |
|---|---|---|
| Move | ↑↓ / W S / D-pad | tap a row (moves there and selects) |
| Change value | ←→ / A D | tap the left or right half of a value row |
| OK | Space / Enter / Z / JUMP | tap |
| Back | Esc / P / X / pause button | BACK row |

## Data
- `EC.SETTINGS_KEY = 'echochip.settings.v1'`: `{ music, sfx, amb, scan, q }`, clamped by `parseSettings`; corrupt data falls back to defaults.
- The save gains `reached` (highest level index reached), which unlocks LEVEL SELECT.

## Pure (engine.js) — tested
`menuRows(id, ctx)`, `createMenu(id, ctx)`, `stepMenu(m, input, ctx)` → `{ act, value? }`. The cursor wraps and skips disabled rows; ←→ change a value row within its range; Back returns `'back'`; confirm rows default to NO. `parseSettings`, `defaultSettings`.

## Not in scope
Key rebinding, languages, high-score entry.
