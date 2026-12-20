# Phase 4 — Atmosphere (D3, D14)

**Done when:** hazards, fragments and the HUD pass a contrast check against every level background (tested); 60 fps held on a mid-range phone with weather on (manual: James).

## Scope
| Item | What | Where |
|---|---|---|
| Palette | `EC.PAL` (ART_PROMPTS palette + fragment cyan, lava, ember). index.html reads from it. | engine |
| Contrast | `EC.contrast(a, b)` = WCAG ratio. Each level carries `bgAvg` (its background's average colour after the noir grade, measured offline). Fragment, beacon amber, HUD text and the level's hazard colour must be ≥ 3:1 against it. | engine + test |
| Weather | Per level: Scar = rain, Foundry = rising embers, Towers = wind streaks. `EC.makeWeather(kind, n, seed)` / `EC.stepWeather(ps, kind, t)` in screen space, wraps, seeded (deterministic). | engine |
| Lightning | Scar only. `EC.lightning(t)` → flash 0..1 every ~9–16 s (seeded), thunder ~0.8 s later. | engine + audio |
| Flicker | `EC.flicker(t, seed)` → 0.2..1 broken-neon pattern. Unlit beacons flicker dimly; lit ones glow steadily (radial light). | engine + draw |
| Hazard surface | Lava glow strip (heat shimmer) / cloud band drawn at the floor so the death line reads. | draw |
| Wet reflection | Rain levels: Chip reflected (flipped, 20% alpha, squashed) under his feet when standing on the street floor (not on girders). | draw |
| Ambience | Procedural, per level: rain hiss + drips; furnace drone + crackle; wind (band-passed noise, slow LFO). Starts with the level, stops on leaving the game scene. | audio |
| Quality governor | `EC.governor(g, frameMs)`: frame-time EMA; > 20 ms for 1 s drops a level (weather 100 → 50 → 25 %, reflection off at 0); < 18 ms for 5 s climbs back (60 Hz vsync = 16.7 ms). `?q=low` starts at 0. | engine |

## Not in scope
Wall grip, new levels, Gyro Spine (Phase 6). Animated Foundry/Towers backgrounds wait for James's videos.

## Tests
Contrast per level; weather deterministic, wraps, keeps count, embers rise, rain falls; flicker range + varies; lightning sparse and in range; governor down then up; every level has weather + ambience.
