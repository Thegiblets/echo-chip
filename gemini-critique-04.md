1. **Slingshot Momentum Loss on Magnet Release (Feel / Physics Bug)**  
   - **Problem:** Releasing magnet pull while rising in mid-air immediately triggers Phase 1's variable jump-cut (`b.vy *= JUMP_CUT`), slashing upward slingshot speed by 55% if a jump was initiated earlier in the ascent.  
   - **Fix:** Set `b.cut = true` when magnet engages so releasing pull preserves upward slingshot momentum.

2. **Uncapped Crate Upward Acceleration and Missing Vertical Damping (Physics Bug)**  
   - **Problem:** `stepMagnet` omits vertical damping on crates (`c.vy *= MAG_DAMP` is missing) and `stepCrates` has no upward velocity cap, allowing upward-pulled crates to accelerate to infinite speeds and tunnel through ceilings.  
   - **Fix:** Add `c.vy *= MAG_DAMP` in `stepMagnet` and clamp crate vertical velocity to `Math.max(-MAX_FALL, c.vy)` in `stepCrates`.

3. **Ladder Grab Freezes Sticky Magnet State (State / Visual Bug)**  
   - **Problem:** Grabbing a ladder while magnetising returns early from `stepBox` before `stepMagnet` can update, leaving `b.mag` permanently active, the beam rendered indefinitely, and momentum undamped.  
   - **Fix:** Set `b.mag = null` and clear `b.ext = 0` immediately when `b.climb` is assigned.

4. **Crate Elevator Infinite Climb (Exploit)**  
   - **Problem:** Jumping directly above a crate while pulling pulls the crate upward into Chip's feet, resetting ground jump counters mid-air and allowing infinite vertical levitation anywhere.  
   - **Fix:** Suppress vertical pull force on crates whenever Chip's center is directly above the crate (`cy <= c.y`).

5. **Shard Sense Arrow Drawn at Chip's Waist Instead of Screen Edge (Spec Mismatch)**  
   - **Problem:** The spec mandates an amber arrow at the screen edge pointing to fragments, but `drawHud` hardcodes an arrow on a 26 px ring around Chip, rendering it useless for off-screen tracking in tall vertical levels.  
   - **Fix:** Compute the fragment direction ray and clamp the arrow coordinates to the screen viewport perimeter with an inset margin.

6. **Crate Positions Never Reset on Player Death (Phase 3 Risk / Softlock)**  
   - **Problem:** Falling into a hazard only reallocates `box` via `newBox()` without resetting `LV.crates`, permanently softlocking progression if a required crate falls into lava or an unreachable pit.  
   - **Fix:** Store spawn coordinates in `instLevel` and reset `level.crates` positions whenever Chip dies or reloads a checkpoint.

7. **The Scar Bypasses the Ability Ladder (Progression / Spec Mismatch)**  
   - **Problem:** Every vertical platform gap in The Scar is ≤ 107 px (within double-jump apex of 118 px), allowing players to bypass the Servo Arm pickup and climb to the goal platform without ever using the anchor, violating D1.  
   - **Fix:** Widen the upper scaffold gap between platforms 322 and 131 beyond double-jump reach (>130 px) so the anchor at (470, 330) is mandatory.

8. **Zero Ground Friction while Magnetised (Feel / Physics Bug)**  
   - **Problem:** Ground friction damping (`EXT_GROUND`) is bypassed whenever `b.mag` is active, causing Chip to skid across platforms with near-zero air damping (0.985) as if on ice.  
   - **Fix:** Apply `b.ext *= EXT_GROUND` inside `stepMagnet` or `stepBox` whenever `b.onGround` is true, regardless of active magnet state.
