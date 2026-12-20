1. **Instant touch execution causes accidental selections**
   *Problem:* Setting "tap a row" to simultaneously move cursor and trigger action makes misclicks lethal on a tiny 560×300 canvas.
   *Fix:* First tap focuses the row, second tap (or dedicated OK button) confirms the selection.

2. **Unprotected "Restart Checkpoint" right below "Resume"**
   *Problem:* `RESTART CHECKPOINT` sits one row away from `RESUME` without a confirmation prompt, guaranteeing accidental progress wipes.
   *Fix:* Require an "ARE YOU SURE? NO / YES" sub-prompt before executing checkpoint restarts.

3. **Missing menu stack causes pause escapes**
   *Problem:* Without a navigation stack, pressing Back (`Esc`/`P`) inside Options or Controls from Pause will exit straight back into active gameplay.
   *Fix:* Push menu states onto an array stack so Back pops to the parent menu and only exits gameplay from root Pause.

4. **Invisible tap targets on volume sliders**
   *Problem:* Tapping "left or right half of a value row" gives zero visual affordance and fails mobile touch accuracy tolerances.
   *Fix:* Render explicit `[◀]` and `[▶]` touch hitboxes with at least 32px hit-padding on each side of the value.

5. **Attract mode video autoplay crash**
   *Problem:* Triggering a video demo after 30 seconds idle will be blocked with an unhandled DOM exception by browser autoplay policies under `file://`.
   *Fix:* Force the attract video element to play muted and attach a `.catch()` fallback that resets the title screen.

6. **AudioContext lock silences initial menu blips**
   *Problem:* Web browsers block Web Audio on page load, muting title screen sound effects until an arbitrary click occurs.
   *Fix:* Unlock the `AudioContext` synchronously on the very first `keydown` or `pointerdown` event before firing menu audio.

7. **Free-running cursor blink feels unresponsive**
   *Problem:* An unsynced blinking cursor will land in the "off" state when navigating, making rapid movement feel dropped or invisible.
   *Fix:* Reset the blink timer to solid-visible on every cursor movement or input stroke.

8. **Level Select lacks fragment and completion tracking**
   *Problem:* Displaying bare level names without fragment counts gives players no indication of completion or reason to replay stages.
   *Fix:* Append stage fragment tallies (e.g., `1 THE SCAR ◆4/9`) to each unlocked row in Level Select.
