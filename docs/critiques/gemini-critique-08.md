Gemini critique 08: story-in-play (docs/specs/phase-4.6-story.md + storyEvents). The first run returned empty; this is the second run.

1. Contradictory stealth condition silences the first enemy reaction. The first-husk line is delayed until no husk sees Chip. Fix: exempt detection-triggered thoughts.
2. Voice logs starve the monologue queue across chapters (Foundry/Towers checkpoints are all logs). Fix: chain memories after logs, or detach logs onto props.
3. Endgame fragment pickups defer victory reflections into the next level. Fix: fire the all-fragments memory at completion or with the transition card.
4. Premature save-flagging erases interrupted beats (seen marked at queue time). Fix: mark seen when shown or dismissed.
5. Ambushing traversal with modal pauses breaks momentum. Fix: make checkpoint memories and logs prompt-activated.
6. Death thoughts get swallowed by respawn resets. Fix: render death lines during the respawn fade.
