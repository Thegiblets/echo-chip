1. **First jump stalls the player immediately**
   - **Problem:** Awning platform at y 1482 is 70px above the y 1552 street, exceeding the ~66px single-jump limit before double jump is even introduced.
   - **Fix:** Lower the awning platform to y 1495 so the basic jump clears it with comfortable clearance.

2. **Double-jump hint is locked behind the jump that requires it**
   - **Problem:** The fire escape ledge at y 1330 is an 85px rise from y 1415 requiring a double jump, but the double-jump hint is placed at y 1290 above the blocked ledge.
   - **Fix:** Move the double-jump hint down to y 1430 on the street scaffold so players learn the mechanic before hitting the height barrier.

3. **Servo gate anchor is out of magnet range from the teaching ledge**
   - **Problem:** Anchor at (440, 300) is 190px above the ledge at y 490, exceeding the 170px magnet range and making the "HOLD C: PULL" hint fail completely from a standstill.
   - **Fix:** Lower the anchor to y 340 so it registers within 150px while standing next to the hint on the y 490 platform.

4. **Pull anchor hangs over empty space instead of the landing platform**
   - **Problem:** Anchor x 440 sits 34px past the right edge of platform y 322 (w 191, right edge at x 406), causing a direct pull to drop players straight back down to y 490.
   - **Fix:** Shift the anchor left to x 380 or extend platform y 322 rightward to x 460 so arriving players land on solid floor.

5. **Blind enemy collision at the servo gate landing zone**
   - **Problem:** Arriving from the anchor at x 440 and steering toward the y 322 ledge drops the player directly onto the husk stationed at x 330.
   - **Fix:** Move the husk left to x 240 near the far wall to give players a safe landing pocket and reaction time.

6. **Severe checkpoint penalty for failing the first magnet gate**
   - **Problem:** Dying to the husk at y 322 or falling past the narrow ledges respawns the player at CP 2 (y 665), forcing a 3-platform, 175px re-climb to retry a brand-new mechanic.
   - **Fix:** Add a checkpoint on the y 490 ledge next to the servo hint so players can iterate on the gate without a runback.
