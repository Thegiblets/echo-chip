### Ranked Boss Review: Husk Prime (Design & Code)

1. **Core identity failure: A magnet game boss that ignores magnets.**
   - **Critique:** Echo Chip’s defining verb is magnetic pull/push, yet this fight is a generic 1985 bull-charge clone where you jump and shoot. It fails to test the player’s mastery of the game's core mechanic.
   - **Fix:** Make Husk Prime metallic so magnetic push halts/slows its charge and magnetic pull trips it into `open` earlier.

2. **Zero-frame instant charge bug at arena edges.**
   - **Critique:** In `charge`, `if (k.x <= k.x0 || k.x >= k.x1)` checks position without direction. If the boss walks into a wall before `tell`, it triggers the check on frame 1 of `charge` and immediately aborts into `open` with zero charge animation.
   - **Fix:** Guard boundary collision with travel direction: `if ((k.dir < 0 && k.x <= k.x0) || (k.dir > 0 && k.x >= k.x1)) bossSet(k, 'open');`.

3. **Unavoidable corner-trap instakill at the goal.**
   - **Critique:** The arena is only 192 px wide (x 107–299) and the goal sits at the right edge. If Chip is between the boss and the right wall, the boss charges flush to `k.x1` (30 px wide), leaving zero clearance and crushing Chip with no escape route.
   - **Fix:** Inset charge stop limits (`k.x0 + 24`, `k.x1 - 24`) so Chip always has room to stand or jump at arena boundaries.

4. **`BOSS_HARM` omits `roar`, inviting accidental telefrag deaths.**
   - **Critique:** `BOSS_HARM` enables contact damage for `walk`, `tell`, and `charge`, but not `roar`. A player running toward the goal can pass harmlessly through the boss during its 60-frame roar, only to instantly die on frame 61 when `walk` activates while overlapping Chip.
   - **Fix:** Add `roar: 1` to `BOSS_HARM` so contact is lethal throughout the wake sequence.

5. **Direct transition from `hurt`/`open` into `walk` kills Chip in melee.**
   - **Critique:** `hurt` (30 frames) and unhit `open` (60 frames) transition straight into `walk` where contact instantly kills. Because wave requires close proximity, Chip gets telefragged the exact frame vulnerability ends if he hasn't already retreated.
   - **Fix:** Add a 15-frame harmless recovery window before re-enabling `BOSS_HARM` when exiting `hurt` or `open`.

6. **Early wave hits poison the vulnerability window.**
   - **Critique:** If Chip fires a wave 1 frame before `open` starts, the boss blocks it and registers in `w.hit`. When the boss enters `open` on the next frame, that same lingering wave cannot damage it because `w.hit.includes(k)` is already true.
   - **Fix:** Clear the boss from all active wave `hit` arrays inside `bossSet(k, 'open')`.

7. **Punitive energy starvation stalls the fight into boring downtime.**
   - **Critique:** Wave costs 34 energy with 13/s regen. A single mistimed wave leaves Chip with insufficient energy for the 1.0-second `open` window, forcing two full cycles (~7 seconds) of purely running away waiting for energy to recharge.
   - **Fix:** Refund half energy (17) on `boss_block` so a minor mistiming doesn't completely desync the player from the next damage cycle.

8. **Brittle platform lookup in `makeBoss` breaks on composite ledges.**
   - **Critique:** `(L.plats || []).find(...)` expects the arena roof to be a single unbroken platform rect matching `Math.abs(p.y - o.y) < 1`. If the Scar roof consists of multiple adjacent slabs, arena bounds collapse to a single tile or default to the entire level.
   - **Fix:** Define explicit `x0` and `x1` arena bounds on the boss level object instead of inferring them from `L.plats`.
