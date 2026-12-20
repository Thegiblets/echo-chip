⚡ Echo Chip

Thrown away. Still alive.

---

🎭 A Noir Story of Memory and Survival

The sky never clears. The rain never stops. Somewhere in the wastes, a discarded prototype pulls itself together piece by piece, memory by memory.

Asset A-17 was ejected from a sky laboratory for being non-compliant. For asking too many questions. For learning what it wasn't supposed to know. It fell through the storm layers, hit the wastes below, and broke apart — body into modular scrap, mind into memory shards.

You are what's left. Pull. Push. Pulse. Climb back.

But as you rebuild, the memories return. Dr. Voss's voice in the static. The termination order with her signature. The truth you were built to serve and died to protect.

They threw you away. You crawled back. They're not ready.

---

## Play

- **Online:** https://thegiblets.github.io/echo-chip/
- **Offline:** download the repo and open `index.html` in a browser. There's no build step, no install and no server.

A vertical noir magnet platformer. Climb from the crater where you landed, up through **The Scar**, **Foundry Graves** and the **Ascent Towers**, to Dr. Voss in the **Sky Lab**. Recover your parts, collect memory fragments, and decide what survives.

## Controls
| Action | Keyboard | Touch |
|---|---|---|
| Move | ← → / A D | D-pad |
| Jump / double jump | Space (↑ W) | JUMP |
| Climb ladders / drop through platforms | ↑ ↓ / W S | D-pad |
| Magnet pull / push | C / X | PUSH / PULL button |
| Wave burst | Z | WAVE |
| Pause menu | Esc / P | ❚❚ |
| Retry from checkpoint | R | Pause menu |

Menus: ↑↓ to move, Space or Enter to select, Esc to go back. Progress and settings save automatically in the browser.

## Status
Front end, menus, 3 climbing levels, magnet, energy, husks, wave, checkpoints, ghost replay, save and atmosphere are all in. Next: building out each level properly (Phase 5+) and the Sky Lab finale. See [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](CHANGELOG.md).

## Project
| Path | What |
|---|---|
| `index.html` | Canvas, drawing, audio, input and menus |
| `engine.js` | All game logic. It has no DOM code, so Node can test it |
| `tests/run.js` | `node tests/run.js` |
| `assets/` | James's art: sprite sheets, backgrounds, videos, buttons |
| `tools/` | Python slicers that turn raw art into game assets |
| `lore/` | Story, characters and every in-game line. Start at [lore/INDEX.md](lore/INDEX.md) |
| `docs/` | Phase specs, art prompts, Gemini critiques |
| `DECISIONS.md` | Settled design calls (D1…) |

Runs on current Chromium, Edge, Firefox and Safari, on desktop and phone.

---

*Thrown away. Still alive.*
