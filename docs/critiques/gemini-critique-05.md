### 1. Stunned husks cannot be pushed (Bug / Spec Mismatch)
- **Problem:** `stepHusks` resets `h.push = 0` and executes `continue` on line 147 whenever `h.stun > 0`, making stunned husks completely immune to Servo Arm push displacement despite the spec requirement.
- **Fix:** In `stepHusks`, apply `h.x += h.push * STEP` (clamped to `[h.x0, h.x1]`) and damp `h.push` before checking `if (h.stun > 0) continue`.

### 2. Servo push prioritizes distant anchors over adjacent husks (Bug / Unfair Death)
- **Problem:** `stepMagnet` checks `if (a && ad <= cd)` before husks without comparing `ad` against `hd`, so an anchor 160 px away overrides a husk 20 px away, pushing Chip into the attacker instead of pushing the husk.
- **Fix:** In `stepMagnet`, choose the target with the minimum distance among valid entities (`min(ad, cd, push ? hd : Infinity)`).

### 3. Ghost replay desyncs to level start on checkpoint respawn (Bug / Spec Mismatch)
- **Problem:** `touchCheckpoint` never resets `run.rec`, so dying after reaching a checkpoint replays thousands of frames recorded from the bottom of the level off-screen instead of "every step since the last respawn."
- **Fix:** In `touchCheckpoint`, reset `run.rec = []` and clear `run.ghost = []` whenever a new checkpoint is activated.

### 4. `parseSave` allows `null` properties due to `typeof null === 'object'` (Save Corruption / Crash)
- **Problem:** Corrupted save strings with `"abil": null` or `"frags": null` pass validation because `typeof null === 'object'`, causing a fatal `TypeError` when reading `fragsSaved[i]` during load.
- **Fix:** In `parseSave`, explicitly check `Boolean(d.abil && d.frags && typeof d.abil === 'object' && typeof d.frags === 'object')`.

### 5. Level restart ('R') wipes checkpoint and fragment progress from localStorage (Save Softlock)
- **Problem:** Pressing `KeyR` calls `loadLevel(lvIdx)` with no options, defaulting `run.cp` to `-1` and immediately invoking `save()`, permanently clobbering the player's saved checkpoint progress.
- **Fix:** In `index.html`, pass `{ cp: run ? run.cp : -1, abil: run ? run.abil : undefined }` when reloading on `KeyR`, or avoid writing to localStorage on manual retries.

### 6. Checkpoint vertical trigger window misses fast-moving players (Bug / Unfair Death)
- **Problem:** `touchCheckpoint` checks `Math.abs(feet - c.y) < 4`, which is bypassed entirely when falling or dropping through one-way platforms at speeds exceeding 240 px/s (up to 10 px per step).
- **Fix:** Check vertical overlap against the 18 px beacon height (`feet >= c.y - 18 && b.y <= c.y`) instead of a 4 px line.

### 7. Infinite wave refund exploit on stunned husks (Exploit)
- **Problem:** `stepWaves` awards a 12-energy refund whenever a wave touches any husk regardless of `h.stun`, allowing players to stand next to stunned husks and spam wave every 1.2 s at zero net energy cost.
- **Fix:** In `stepWaves`, only call `refund(run, w)` and emit `stun` if `h.stun <= 0`.

### 8. Husk sight ignores floor geometry and triggers through platforms (Spec Mismatch / Unfair Death)
- **Problem:** `stepHusks` checks `Math.abs((b.y + b.h) - (h.y + h.h)) < 40`, causing husks to detect Chip through solid ceilings/floors and charge at platform edges when Chip is on a different level or ladder.
- **Fix:** Enforce the "same level" requirement by checking `Math.abs((b.y + b.h) - (h.y + h.h)) < 4` alongside horizontal distance.
