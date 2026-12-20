// Echo Chip asset manifest. Drop PNGs into assets/ with these names.
// Uncomment a line once its PNG exists (missing files cause console 404s).
// Any file that is missing falls back to art drawn in code, so the game always runs.
// Draw at 560x300 (full screens) or native pixel size (sprites). Palette: docs/ART_PROMPTS.md.
window.EC_ASSETS = {
  // bootLogo:  'assets/boot-logo.png',   // Voss-Dyne logo on boot screen (~120x40)
  title:     'assets/title.png',       // full title screen, 560x300 (logo + PRESS START baked in; source art in ../echo-chip-raw/src)
  fragment:  'assets/fragment.png',    // memory shard, 24x24 on black (drawn additively so the black vanishes)
  fx_anchor:  'assets/fx/anchor.png',      // magnetic anchor (glow)
  fx_wave:    'assets/fx/wave.png',        // wave ring, scaled to the wave radius
  fx_beacon:  'assets/fx/beacon.png',      // checkpoint lamp post
  fx_part_servo: 'assets/fx/part-servo.png', fx_part_shard: 'assets/fx/part-shard.png',   // part pickups
  fx_crate:   'assets/fx/crate.png',       // magnetic crate 24x24
  fx_block:   'assets/fx/block.png',       // cracked block (stretched to the block's size)
  titlePress:'assets/title-press.png', // letter mask for blinking PRESS START (made from title.png)
  // logo:      'assets/logo.png',        // "ECHO CHIP" logo drawn over title (~300x80)
  // crater:    'assets/opening-crater.png', // opening: impact crater, 560x300
};
// Video panels (MP4, no audio), played behind the canvas. Converted from James's GIFs / Gemini video.
window.EC_VIDEOS = {
  skylab: 'assets/opening-1-skylab.mp4',          // Sky Lab establishing shot (3 s)
  lab:    'assets/opening-2-lab.mp4',             // Voss + A-17 "NON-COMPLIANT" (3 s)
  kick:   'assets/opening-3-kick.mp4',            // Voss kicks A-17 overboard (3 s)
  fall:   'assets/opening-4-fall-impact-wake.mp4',  // fall 0-5 s, impact 5.17 s, crater 6-14 s, wake 14-24 s
};
// Animated level backgrounds (MP4, 560 x level height, seamless loop). The still in assets/props/ is the fallback.
window.EC_LEVEL_VIDEOS = {
  scar: 'assets/scar-bg.mp4',   // cropped/aligned from ../echo-chip-raw/src/scar-anim.mp4 to match the platform traces
};
