# Phase 4.6 — Story in play (D23, builds on D7)

Echo Chip's story arrives at moments the player causes, not in cutscenes. All text is verbatim from `lore/LORE_SNIPPETS.md`. Each beat plays once per save; seen beats are stored in the save as `story`.

**Done when:** a fresh run through all 3 levels shows each beat below exactly once, never during a jump or a fight, and reloading doesn't repeat any of them (tested).

## Three ways story is shown (D7)
| Form | Looks like | Play | Used for |
|---|---|---|---|
| **Thought** | One italic pale line at the bottom, typed out over about 3 s | Keeps running | Short lines: level intros, fragment memories, first husk, deaths |
| **Memory** | Framed panel, cyan teletype, ▼ to continue, Esc skips | Pauses | Long monologues. A lit beacon offers "◆ RECALL"; standing still beside it for ¾ s plays it (no extra key, so it works on touch) |
| **Voice log** | Full-screen static, "VOICE LOG 03 — E. VOSS", amber teletype | Pauses | Dr. Voss logs on certain checkpoints, offered as "◉ VOICE LOG" the same way. Rare. |
| **Card** | The transition card between levels, typed line by line | Between levels | Chapter-close cards |

## Beats
| Moment | Beat | Form |
|---|---|---|
| First steps in a level (after the title card) | 2 of that chapter's intro lines, about 4 s apart | Thought |
| Fragment pickup | That fragment's line (Scar = Ch1 lines; Foundry = Ch3; Towers = the Deeps "termination order" line, then Ch4 lines 2 and 3, per D21) | Thought |
| First husk that spots Chip | "They were like me once. Before they stopped asking." | Thought |
| Death | Every 2nd death, the next line from the Death Lines list (it rotates and never repeats back to back) | Thought |
| A checkpoint (offered) | The oldest queued monologue: At Checkpoint (first checkpoint ever) · First Fragment (after the first fragment) · Enemy Encounter (after the first husk) · Wave Burst (after the first wave) · Collecting All Fragments (after a level's 3rd fragment; plays at level end, before the card, if not recalled sooner) | Memory |
| Specific checkpoints | Scar CP 3: Log 03 · Foundry CP 1: Log 09 · Foundry CP 2: Log 14 · Towers CP 1: Log 17 · Towers CP 2: Log 19 | Voice log (offered first; once it has played, the same beacon offers the next queued memory) |
| Level complete | The transition card for that level (THE SCAR / THE FOUNDRY / THE TOWERS) | Card |

Thoughts wait until Chip is grounded and no husk can see him (except the first-husk line, which shows at once); there's a queue and at most one thought on screen. Part pickups keep their existing system line and bark.

## Pure (engine.js), tested
`STORY` data · `createStory(seen)` · `storyEvents(st, ctx, events)` → beats to show (checkpoint beats come back as `offer`) · `storyTake(st, beat)` marks one seen once it actually plays · `storyQueue` rules · the save gains `story: [ids]`.

Critique 08 (Gemini): accepted husk line at once, offers instead of forced pop-ups, seen-on-play for panels, all-fragments at level end; rejected death lines during the respawn fade (they already wait and type out after respawn).
