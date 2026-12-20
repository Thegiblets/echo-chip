# Echo Chip — Concept Art Prompts

Concept/reference only. In-game sprites are hand-built pixel grids from these. Paste the **style block** at the end of every prompt. Save results to `art/concept/` named by the ID (e.g. `C01-chip-a.png`).

## Style block (append to every prompt)

> Noir science-fiction, perpetual rain, deep navy blue and charcoal with muted amber as the only warm accent, low-key lighting, wet reflective surfaces, haze, melancholic and lonely mood, clean readable silhouettes, no text, no logos, no watermark.

For pixel-style variants, add: `16-bit pixel art, limited 16-colour palette, crisp pixels, no anti-aliasing, side view`.

---

## Characters

**C01 — Echo Chip (A-17), broken (Chapter 1 start)**
Small humanoid prototype robot, roughly child-sized, damaged chassis with missing plates and exposed wiring, one glowing amber optic, a single magnetic coil on one forearm, standing in a rain-filled impact crater. Full body, side view and three-quarter view on one sheet, neutral background.

**C02 — Echo Chip, rebuilt (Chapter 3)**
Same robot as C01, now complete: restored armour plates, servo arm with a bright magnetic coil, antenna crown on the head that glows faint amber, posture upright and determined. Character turnaround sheet: front, side, back.

**C03 — Silhouette test**
Echo Chip in five poses as solid black silhouettes on white: idle, running, jumping, pulling with magnet arm outstretched, firing a circular wave pulse. Readable at very small size.

**C04 — Dr. Elara Voss**
Woman in her late fifties, grey hair pinned back carelessly, worn lab coat over dark clothes, tired eyes, sitting alone in a dark observation deck lit by monitor glow and rain on glass. Guilt and resignation, not villainous. Portrait, half body.

**C05 — Husk**
Discarded earlier-generation robot, taller and gaunt, hunched, rusted, dead grey optics that flicker red when hunting, moving with jerky limbs. Unsettling but pitiable. Full body, side view, plus a "stunned" variant with sparks and blue arcing.

## Environments (wide, side-scrolling composition, 16:9)

**E01 — The Scar (Aethelburg surface)**
Impact crater in a ruined industrial wasteland, collapsed buildings, broken neon sign reading nothing legible, heavy rain, distant sky lab barely visible as lights in the storm clouds above. Layered for parallax: foreground debris, midground ruins, far skyline.

**E02 — The Deeps (Aethelburg under)**
Flooded underground waste channels, rusted pipes, piles of discarded robot bodies half-submerged, flickering amber emergency lights reflected in black water, dripping ceilings.

**E03 — Sky Lab**
Abandoned high-altitude laboratory floating above storm clouds, sterile white corridors gone dark, some lights still on, rain streaking across huge windows, empty test chambers, a single lit observation deck at the far end.

**E04 — Ejection sequence (intro)**
Small robot falling through layered storm clouds, the sky lab above with an open hatch and red alarm lights, lightning, sense of vast drop. Vertical composition 9:16.

## Key art

**K01 — Title screen**
Small rebuilt robot standing on a ruined ridge in the rain, looking up at the distant sky lab, back to the viewer, one amber optic glow reflected in a puddle. Leave empty space at the top for a title.

**K02 — The Choice**
Robot and Dr. Voss facing each other across a dark observation deck, three glowing conduits between them in amber, cold blue and white. Tense, quiet.

## Props / UI reference

**P01 — Memory fragment**
Small glowing crystalline data shard, amber core, cracked edges, faint light motes, on dark wet ground. Plus three variants.

**P02 — Anchor and crate**
Industrial magnetic anchor point bolted to a wall (ring with blue charge) and a heavy rusted metal crate with magnetic plating. Side view, game-asset sheet.

**P03 — Checkpoint and exit gate**
Rusted relay beacon that lights amber when activated (off and on states); tall sealed bulkhead door with three empty fragment sockets (locked) and lit sockets (open).

---

## Palette target (for later sprite work)

Navy `#0d1626` · Charcoal `#1e232b` · Slate `#3a4452` · Rain blue `#6f8fb0` · Pale `#c9d6e3` · Amber `#e0a040` · Deep amber `#8a5a20` · Alarm red `#b03030`

Feel free to send me the best picks; I'll extract the palette and build sprites to match.

## Boss sheets

### Crane Mech — sheet 2 (extra actions)
Matches sheet 1 (`../echo-chip-raw/src/boss-crane-mech.jpg`). Save as `boss-crane-mech-2.jpg`; `tools/slice_boss.py` will read it as rows 5–10.

> Pixel-art sprite sheet of the SAME Crane Mech boss as the reference: hulking grey armoured loader robot, rusted orange crane boom and hook mounted on its back, two square sledgehammer fists, cyan visor eyes, amber shoulder lamps, torn red cloth hanging at the waist. Side view, facing RIGHT, same size, scale and camera in every frame. Flat solid magenta background (#FF00FF), no shadows on the ground, no scenery. 6 columns × 6 rows, evenly spaced, each frame centred in its cell with the feet on the same baseline. Small white pixel label at the top-left of each row.
> Rows:
> 1. ROAR — wakes up: head lifts, visor flares cyan, lamps flash, steam vents from the shoulders, arms spread wide.
> 2. HOOK — crane attack: torso twists, boom swings forward over its head, hook drops straight down on a cable, slams the ground, cable winds back up.
> 3. STUCK — after a slam: both hammers wedged in the floor, robot tugs and strains, sparks at the wrists, finally wrenches them free.
> 4. HURT — hit reaction: recoils backward, chest plate cracks, cyan sparks burst from the core, visor flickers off then on.
> 5. STOMP — heavy walk cycle: 6 frames, slow lumbering steps forward, boom swaying.
> 6. RAGE — overheating idle loop: armour glowing red-orange at the seams, steam jets, lamps flashing red, faster breathing motion.

## Prologue cut scenes (D29)
Four wide stills, 16:9 (e.g. 1920×1080), pixel-style variant + style block. The game slowly zooms and pans them, so keep the subject centred with spare margin on all sides. Save as PNG to `assets/prologue/` with these exact names (no slicing needed); until a file exists the game draws a placeholder.

1. **`pro_city.png`** — behind the opening text crawl. A drowned, ruined megacity at night under a solid storm ceiling; far above the clouds a sleek floating sky laboratory, its underside dotted with cyan lights, the only clean thing in the frame. Kept dark and low-contrast so pale text reads over it.
2. **`pro_lab.png`** — "You were never a failure. You were feared." A sterile white-and-steel test chamber lit by cyan monitors. A tall woman scientist in a lab coat (Dr. Elara Voss, seen from behind or in profile, face half in shadow) stands over a small robot prototype on a test plinth: compact round chassis, cyan visor eyes, a short antenna. The robot looks up at her. Tense, quiet, intimate.
3. **`pro_order.png`** — "The board classified it as 'instability.' Voss signed the termination order." Close-up of a desk at night under a single amber lamp: a printed order on a clipboard, an ink pen lying across a fresh signature, a cold cup of coffee, rain streaking the window behind. Text on the paper must be unreadable blur.
4. **`pro_skylab.png`** — "You were ejected from the sky lab, left to shatter in the wastes below." Must match the opening video / title ship: a long, sleek floating sky laboratory with a grey-white armoured hull, layered decks, slanted red racing stripes near the bow, a band of glowing cyan windows along its side, antenna spires on top, and three big round thrusters underneath glowing cyan, pointing down. Seen from below at a low angle, at night in the storm: a small hatch open in its belly spills white light, a tiny falling robot silhouette (round head, red scarf trailing) just below it, dark storm clouds lit by lightning beneath. Ship centred with margin on all sides. Attach `assets/title.png` or a frame of `assets/opening-1-skylab.mp4` as the reference.
