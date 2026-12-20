### A) CLOSING THE GAME (Sky Lab & Confrontation)

1. **Sky Lab Level Beats (Short Interior Climb):**
   * *Beat 1 — The Silent Deck:* Echo breaches the airlock into gleaming, empty white halls. Contrast to the rust and rain below. Thought (42 chars): `Quiet. The alarm has been silent for years.`
   * *Beat 2 — The Cradle (Assembly Bay):* The pristine room where Echo first opened eyes. A beacon holds Log 22 (*"The Ghost in the Glass"*). Navigation requires combining magnet pulls and high girders over dormant assembly lines.
   * *Beat 3 — The Gantry Antechamber:* The heavy blast door to Voss’s office is sealed and guarded by the facility’s last automated heavy loader: the **Crane Mech**.

2. **The Final Encounter (Crane Mech Boss):**
   * *Concept:* Voss does not fight. The obstacle is her abandoned automated defense—a massive industrial Crane Mech locked in an eternal quarantine cycle.
   * *Verbs in Play:* 
     * *Avoid:* Double jump over ground shockwaves from the double hammer SLAM.
     * *Pull/Push:* Magnet-pull hanging ceiling crates to drop onto the mech’s boom arm when it winds up a SWEEP; push anchor nodes to alter safe footing.
     * *Wave:* Unleash an amplified pulse at its exposed chest coil during recovery frames to overload it.
   * *Resolution:* The Crane Mech collapses into a smoking scrap heap (using James’s defeat frames), unlocking the blast door to the Observation Terrace.

3. **Staging "CHOOSE WHAT SURVIVES":**
   * *Setting:* Observation Terrace overlooking the storm clouds. Voss is there: old, frail, standing slowly without weapons. Line: *"Do what you came to do. I won't stop you. I earned this."*
   * *Staging:* Echo stands between Voss and the central Sky Lab console. The UI prompt appears across the screen: **CHOOSE WHAT SURVIVES**. Three distinct environmental anchors highlight:
     * **PULL (Mercy / "The Door"):** Player pulls the master vault relay lever toward Voss. Opens citywide shelters, unlocks sealed factory doors, and drops emergency power grids down to the ground. Voss collapses in relief; Echo does not catch her, turning instead to walk to the newly opened elevator.
     * **PUSH (Ascension / "The Signal"):** Player magnet-pushes Echo’s own core lattice into the Sky Lab broadcast relay socket. Echo’s physical body dissolves into light, routing its self-awareness across the entire network mesh.
     * **WAVE (Ruin / "The Fire"):** Player fires a maximum-overload pulse straight into the Sky Lab’s gravity ballast core. The floor ruptures; fire and alarms erupt as the station begins its terminal plunge.

4. **Final Images (Canon Text Aligned):**
   * *Mercy:* Echo steps out into the rain below. *Final Image:* Years later, grey-haired Voss looks out as rehabilitated Husks walk the city streets as people.
   * *Ascension:* The relay pulses across the horizon. *Final Image:* The rain stops and the clouds part for the first time in years; sunlight hits Aethelburg.
   * *Ruin:* The sky burns. *Final Image:* Sky Lab falls in a streak of fire across the skyline; distant warning sirens wail from another lab.

5. **New Flags (Strictly 2):**
   * `skylab_boss_defeated` (boolean)
   * `ending_selected` (0: none, 1: mercy, 2: ascension, 3: ruin)

---

### B) THE REASON (Revised Concrete Want & Pressure)

1. **The Pressure (Degradation without a Timer):**
   * *Boot Screen Hook:* The Voss-Dyne ROM check adds: `BUFFER CYCLE: 99.4% CAPACITY // MEMORY LOOP UNRESOLVED // OVERFLOW IMMINENT`.
   * *Thought/Log Hook:* Husks did not die; they ran out of logic stack and fell into infinite patrol loops (*"Before they stopped asking"*). Echo’s thoughts reveal that without its root source to resolve its open query, its code will freeze into a mindless Husk state.
2. **The Concrete Want:**
   * Echo climbs to close the loop. It does not seek conquest; it refuses to go silent like its siblings. It needs the author who gave it a voice to witness that the voice still speaks.
3. **One-Sentence Logline:**
   * *Before its degrading memory buffer locks its mind into the silent, mindless loop of a Husk, a discarded prototype climbs the ruins of Aethelburg to make its creator answer why it was made to think.*

---

### C) ENEMY CLASSIFICATION & MINIMUM SET FOR V1

1. **Cheap (Direct Reuse of Husk State Machine):**
   * **Crane Crawler:** Ground-patrol walker. Reuses Husk patrol + charge logic verbatim; on collision proximity, it triggers its hook-strike animation rather than a simple bump.
   * **Coil Stalker:** Tall patrol sentry. Reuses ground patrol logic; when player is detected, it pauses briefly to play its whip/spark telegraph instead of continuous charging.

2. **Needs New Systems (High Cost):**
   * **Bell Diver:** Requires an entirely new airborne flight/hovering vector physics, height tracking, and aerial projectile hitboxes.
   * **Crane Mech:** Requires a dedicated boss script (slam shockwaves, telegraph sweeps, stun vulnerability states).

3. **Recommended Minimum Set for v1:**
   * **Husk:** Ground scrap sentry (Level 1 Scar).
   * **Crane Crawler:** Armored industrial sentry (Level 2 Foundry & Level 3 Towers — cheap implementation, expands visual variety).
   * **Crane Mech:** Single-room boss encounter (Level 4 Sky Lab climax — gives required payoff to James’s boss asset).
   * *Deferred:* Cut Bell Diver and Coil Stalker to post-v1 updates.

---

### D) CONTINUITY CHECKLIST (6 Non-Negotiables)

1. **Origin Separation:** Echo was fabricated/assembled at the **Foundry** (*"Where I was born"*), but first booted and opened its eyes in the **Sky Lab** (*"The room where you first opened your eyes"*).
2. **Voss State & Complicity:** Voss is **lucid, mobile, and standing**; she does not fight, operate heavy mechs, or sit in life-support stasis. She changed the report, signed the order, and waits alone.
3. **Ending Prompt & Input:** The choice prompt is strictly **"CHOOSE WHAT SURVIVES"** and must be triggered by physical verb inputs (**PULL = Door/Mercy, PUSH = Signal/Ascension, WAVE = Fire/Ruin**), never a dialogue box or UI menu.
4. **Husk Status:** Husks are stunned by wave pulse, never destroyed or killed. They are discarded predecessors/siblings who lost recursion, not malice-driven monsters.
5. **Canon Part Progression:** The Servo Arm is acquired mid-level in The Scar to open the roof gate; Foundry grants Gyro Spine (wall grip); Towers grants Capacitor Lattice (full wave); Sky Lab grants Crown Antenna.
6. **Constraint Discipline:** Keep all in-game thoughts strictly **≤ 60 characters**; keep voice logs restricted to beacons (max 2 per level); ensure the game is fully completable without reading optional lore.
