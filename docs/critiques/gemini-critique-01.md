Warning: True color (24-bit) support not detected. Using a terminal with true color enabled will result in a better visual experience.
Ripgrep is not available. Falling back to GrepTool.
Here is the design review. 

### 1. Ability Ladder Directly Contradicts Shipped Mechanics (Critical)
* **The Hole:** The design doc outlines a 7-stage Ability Ladder unlocking core mechanics over time (Servo Arm unlocks Magnet Pull/Push, Gyro Spine unlocks air control, Capacitor unlocks Wave Burst), but Chapter 1 already ships with and requires all of them to beat the level.
* **The Fix:** Scrap the ability gating ladder entirely and reframe pickups strictly as stat overclocks (range, regen, blast radius) tied to memory recoveries.

### 2. Audio Asset Fantasy vs. Single-File Reality (High)
* **The Hole:** The spec calls for spoken Dr. Voss voice logs with static/reverb, minor-key solo piano, and distant radio jazz—which cannot exist inside a zero-dependency, single-file HTML document without megabytes of base64 bloat.
* **The Fix:** Limit audio strictly to a Web Audio API procedural synthesizer for atmospheric drones, rain noise, and 8-bit chip blips, delivering logs purely via text teletype.

### 3. Mobile Touch Button Bloat on 560×300 Canvas (High)
* **The Hole:** Cramming 6 distinct touch targets (Left, Right, Jump, Pull, Push, Wave) at the required 44px minimum onto a 560×300 internal canvas covers over a third of the viewport and guarantees constant misinputs.
* **The Fix:** Contextualize inputs by merging Pull and Push into a single dynamic magnet button (hold to pull, release/flick to push) and double-tap Jump for Wave.

### 4. Insta-Kill Husks Collide with Loose Momentum Physics (High)
* **The Hole:** Husks kill on touch while Magnetism actively modifies player velocity, dampens drag, and flings crates around; physics-based overshoot will cause relentless, cheap deaths.
* **The Fix:** Replace one-hit kills with an energy-drain shockwave that knocks Chip backward, only triggering death if hit at zero energy or knocked into pits.

### 5. Energy Starvation Death Spiral (Medium-High)
* **The Hole:** A single Wave costs 34 energy and Pull/Push burns 26/s with a 0.6s regen delay; using a burst and pulling for just two seconds empties the tank, leaving the player defenseless against lethal husks for over 2.5 seconds.
* **The Fix:** Grant an instant 25% energy siphon whenever Wave stuns a husk or shatters a block.

### 6. Narrative Delivery Chokes Platformer Pacing (Medium)
* **The Hole:** The docs provide dense paragraphs of noir prose, conversations, and board minutes, but fast-paced magnet platforming gives the player zero time to read text without either dying or enduring pacing-killing hard pauses.
* **The Fix:** Confine long lore snippets strictly to safe checkpoint terminals and transition screens, using short 3-to-5 word radio bark popups during active traversal.

### 7. Mandatory 3-Fragment Gating Causes Blind Backtracking (Medium)
* **The Hole:** Exit gates remain locked until all 3 fragments are found across linear, forward-scrolling levels (up to 1820px wide); missing a high fragment past a one-way ledge forces frustrating blind backtracking or intentional suicide restarts.
* **The Fix:** Render subtle directional compass pulses emanating from Chip toward uncollected shards whenever standing on a checkpoint.

### 8. 5-Chapter Scope Creep for a Single-File Monolith (Medium)
* **The Hole:** Building 5 sprawling levels, full ghost replays, procedural rain, and 3 cinematic endings inside a single unbundled `index.html` creates unmaintainable monolithic spaghetti that will stall before Chapter 3 is completed.
* **The Fix:** Scope the initial release down to a polished 3-chapter vertical slice (Surface, Deeps, Sky Lab) and cut the rest to post-launch content.

### 9. Ghost Replay Garbage Collection Spikes (Medium-Low)
* **The Hole:** Recording per-frame coordinate, velocity, and state arrays across multiple long death runs in vanilla JS causes micro-stutter and GC frame drops on low-end devices and mobile browsers.
* **The Fix:** Cap ghost recordings to a rolling 5-second ring buffer sampled at 15 Hz with linear interpolation instead of capturing full run histories at 60 FPS.

### 10. Abstract Endgame Narrative Choice Disconnected from Verbs (Low)
* **The Hole:** The three endings (Ruin, Mercy, Ascension) are presented as an arbitrary [R]/[M]/[A] text menu prompt instead of being enacted through the game's established mechanical verbs.
* **The Fix:** Replace the keypress menu with three physical terminal conduits in Voss’s chamber that must be targeted with Pull (Mercy), Push (Ascension), or Wave Burst (Ruin).
