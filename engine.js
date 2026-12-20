// Echo Chip engine — pure logic. Classic script: works from file:// and under Node.
(function (root) {
  'use strict';
  const W = 560, H = 300;
  const STEP = 1 / 60, MAX_STEPS = 5, MAX_DT = 0.25;

  function advance(acc, dt) {
    dt = Math.min(Math.max(dt, 0), MAX_DT);
    acc += dt;
    let steps = Math.floor(acc / STEP + 1e-9);
    if (steps > MAX_STEPS) { steps = MAX_STEPS; acc = 0; }
    else acc = Math.max(0, acc - steps * STEP);
    return { steps, acc };
  }

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    KeyC: 'pull', KeyX: 'push', KeyZ: 'wave',
    KeyP: 'pause', Escape: 'pause', KeyR: 'restart',
  };
  const ACTIONS = ['left', 'right', 'jump', 'up', 'down', 'pull', 'push', 'wave', 'pause', 'restart'];

  function createInput() {
    const holders = {}, edge = {};
    ACTIONS.forEach(a => { holders[a] = new Set(); edge[a] = false; });
    return {
      press(a, src = 'any') {
        if (!holders[a]) return;
        if (holders[a].size === 0) edge[a] = true;
        holders[a].add(src);
      },
      release(a, src = 'any') { if (holders[a]) holders[a].delete(src); },
      releaseAll() { ACTIONS.forEach(a => { holders[a].clear(); edge[a] = false; }); },
      down: a => holders[a].size > 0,
      pressed: a => edge[a],
      endStep() { ACTIONS.forEach(a => { edge[a] = false; }); },
    };
  }

  // Split magnet button (D4): top half push, bottom half pull.
  function magnetHalf(y, top, height) { return y < top + height / 2 ? 'push' : 'pull'; }

  // ---- Movement (Phase 1 core) ----
  const GRAVITY = 1400, RUN_SPEED = 120, FLOOR_Y = 260;
  const JUMP_VEL = -440, DJUMP_VEL = -400;   // apex ~69 px; jump + double jump ~126 px
  const JUMP_CUT = 0.45;                     // releasing jump while rising keeps this much speed
  const COYOTE = 6, BUFFER = 6;              // steps
  const CLIMB_SPEED = 80;                   // px/s on ladders
  const MAX_FALL = 600;                      // px/s, < 14 px per step: no tunnelling through 1 px platforms (swept test)
  // Hitbox sized to the Chip sprite body (~32 px tall incl. antenna; scarf excluded).
  const CHIP_W = 14, CHIP_H = 30;
  function createBox(level) {
    const f = level ? (level.start && level.start.y || level.floor) : FLOOR_Y, x = level && level.start ? level.start.x : 40;
    return { x, y: f - CHIP_H, w: CHIP_W, h: CHIP_H, vx: 0, vy: 0, onGround: true, facing: 1,
      coyote: 0, buffer: 0, jumps: 0, djump: false, climb: null };
  }
  function overlaps(a, r) { return a.x < r.x + r.w && a.x + a.w > r.x && a.y < r.y + r.h && a.y + a.h > r.y; }
  // solids: [{x,y,w,h}] block on all sides. level: {floor, w, plats: [{x,y,w}]} one-way platforms.
  function stepBox(b, input, solids, level) {
    solids = solids || []; const floor = level ? level.floor : FLOOR_Y, ww = level && level.w || W;
    const ladders = level && level.ladders || [], plats = (level && level.plats || []).concat(ladders.map(l => ({ x: l.x, y: l.y0, w: l.w, ladderTop: 1 })));
    const dir = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
    // ---- ladders: up/down to grab, jump to let go ----
    const feet = b.y + b.h, near = ladders.find(l => b.x + b.w > l.x && b.x < l.x + l.w && feet > l.y0 - 1 && b.y < l.y1);
    if (!b.climb && near && ((input.down('up') && feet > near.y0 + 1) || (input.down('down') && feet < near.y1 - 2))) {
      b.climb = near; b.x = near.x + near.w / 2 - b.w / 2; b.vx = 0; b.vy = 0; b.jumps = 0;
      if (feet <= near.y0 + 1) b.y += 2;   // stepping down from the top
    }
    if (b.climb) {
      const l = b.climb;
      if (input.pressed('jump')) { b.climb = null; b.vy = JUMP_VEL * 0.8; b.jumps = 1; b.vx = dir * RUN_SPEED; if (dir) b.facing = dir; return; }
      b.vx = 0; b.vy = ((input.down('down') ? 1 : 0) - (input.down('up') ? 1 : 0)) * CLIMB_SPEED;
      b.y += b.vy * STEP; b.onGround = false;
      if (b.y + b.h <= l.y0) { b.y = l.y0 - b.h; b.climb = null; b.vy = 0; b.onGround = true; }   // stepped off the top
      else if (b.y >= l.y1 || b.y + b.h >= floor) { b.climb = null; if (b.y + b.h >= floor) { b.y = floor - b.h; b.onGround = true; } }
      if (dir && b.climb && b.vy === 0) { b.climb = null; b.vx = dir * RUN_SPEED; b.facing = dir; } // step sideways off
      b.coyote = 0; return;
    }
    b.vx = dir * RUN_SPEED;
    if (dir) b.facing = dir;
    // jump: buffered press, coyote time, one double jump in the air
    b.djump = false;
    const jumpPress = input.pressed('jump') || (input.pressed('up') && !near);
    if (jumpPress) b.buffer = BUFFER; else if (b.buffer > 0) b.buffer--;
    if (b.buffer > 0) {
      if (b.onGround || b.coyote > 0) { b.vy = JUMP_VEL; b.jumps = 1; b.buffer = 0; b.coyote = 0; b.onGround = false; }
      else if (b.jumps < 2 && jumpPress) { b.vy = DJUMP_VEL; b.jumps = 2; b.buffer = 0; b.djump = true; }
    }
    if (!input.down('jump') && !input.down('up') && b.vy < 0 && b.jumps === 1 && !b.cut) { b.vy *= JUMP_CUT; b.cut = true; }
    b.vy = Math.min(b.vy + GRAVITY * STEP, MAX_FALL);
    b.x = Math.min(Math.max(b.x + b.vx * STEP, 0), ww - b.w);
    for (const r of solids) if (overlaps(b, r)) b.x = b.vx > 0 ? r.x - b.w : b.vx < 0 ? r.x + r.w : (b.x + b.w / 2 < r.x + r.w / 2 ? r.x - b.w : r.x + r.w);
    const prevBottom = b.y + b.h, wasGround = b.onGround;
    b.y += b.vy * STEP; b.onGround = false;
    for (const r of solids) if (overlaps(b, r)) {
      if (b.vy > 0) { b.y = r.y - b.h; b.vy = 0; b.onGround = true; }
      else if (b.vy < 0) { b.y = r.y + r.h; b.vy = 0; }
    }
    if (b.vy >= 0 && !input.down('down')) for (const p of plats) {   // one-way: land only when crossing the top going down
      if (b.x + b.w > p.x && b.x < p.x + p.w && prevBottom <= p.y + 0.01 && b.y + b.h >= p.y) { b.y = p.y - b.h; b.vy = 0; b.onGround = true; }
    }
    if (b.y + b.h >= floor) { b.y = floor - b.h; b.vy = 0; b.onGround = true; }
    if (b.onGround) { b.jumps = 0; b.cut = false; b.coyote = COYOTE; }
    else if (wasGround && b.jumps === 0) b.coyote = COYOTE;   // 6 airborne steps can still ground-jump
    else if (b.coyote > 0) b.coyote--;
  }
  // ---- Vertical camera: deadzone in the middle band, looks up more than down, clamped to level ----
  const CAM_TOP = 110, CAM_BOT = 190;     // Chip's screen-space y (centre) stays in [CAM_TOP, CAM_BOT]
  function stepCamera(camY, b, level) {
    const cy = b.y + b.h / 2 - camY;
    if (cy < CAM_TOP) camY -= CAM_TOP - cy; else if (cy > CAM_BOT) camY += cy - CAM_BOT;
    return Math.min(Math.max(camY, 0), Math.max(0, level.h - H));
  }
  // ---- Level: Ch1 tower (background = assets/props/building.png from assets/src/tower-1.jpg, 560x1680) ----
  // plats hand-traced to ledges/balconies/fire escape in the art; floors are ~87 px apart (needs the double jump).
  const TOWER = { name: 'THE SCAR', bg: 'building', beam: 'rust', props: 1, w: 560, h: 1680, floor: 1552, start: { x: 20 }, plats: [
    { x: 117, y: 1482, w: 93 },  { x: 358, y: 1460, w: 112 },                       // shop awning, street scaffold
    { x: 375, y: 1415, w: 85 },  { x: 375, y: 1330, w: 85 }, { x: 375, y: 1245, w: 85 }, // fire escape
    { x: 205, y: 1185, w: 129 }, { x: 70, y: 1101, w: 154 },
    { x: 177, y: 1013, w: 145 }, { x: 383, y: 1013, w: 107 }, { x: 70, y: 929, w: 117 }, { x: 300, y: 925, w: 70, beam: 1 }, { x: 290, y: 800, w: 60, beam: 1 },
    { x: 383, y: 838, w: 107 },  { x: 70, y: 751, w: 196 },  { x: 215, y: 665, w: 158 },
    { x: 70, y: 579, w: 98 },    { x: 383, y: 579, w: 107 }, { x: 383, y: 490, w: 107 },
    { x: 260, y: 450, w: 70, beam: 1 }, { x: 103, y: 406, w: 130 },  { x: 215, y: 322, w: 191 }, { x: 107, y: 238, w: 192 },
    { x: 112, y: 131, w: 112, goal: 1 },                                              // top of the scaffold
  ] };
  // ---- Level 2: Foundry Graves (assets/src/foundry-2.jpg). Floor is molten metal (hazard). ----
  const FOUNDRY = { name: 'FOUNDRY GRAVES', bg: 'foundry', beam: 'rust', hazard: 'LAVA', w: 560, h: 1680, floor: 1640,
    start: { x: 60, y: 1372 }, plats: [
    { x: 40, y: 1372, w: 190 }, { x: 282, y: 1360, w: 218 }, { x: 32, y: 1248, w: 246 },
    { x: 220, y: 1170, w: 70, beam: 1 }, { x: 282, y: 1090, w: 243 }, { x: 375, y: 958, w: 150 },
    { x: 32, y: 958, w: 246 }, { x: 50, y: 825, w: 210 }, { x: 282, y: 825, w: 218 },
    { x: 32, y: 690, w: 246 }, { x: 282, y: 560, w: 243 }, { x: 40, y: 468, w: 238 },
    { x: 325, y: 458, w: 85 }, { x: 328, y: 165, w: 36, goal: 1 },
  ], ladders: [
    { x: 100, w: 25, y0: 1248, y1: 1372 }, { x: 432, w: 23, y0: 958, y1: 1090 }, { x: 100, w: 25, y0: 825, y1: 958 },
    { x: 430, w: 25, y0: 560, y1: 825 }, { x: 375, w: 23, y0: 330, y1: 458 }, { x: 333, w: 25, y0: 165, y1: 330 },
  ] };
  // ---- Level 3: Ascent Towers (assets/src/towers-3.jpg). Below is open sky (hazard). Gantries are far apart: steel beams bridge them. ----
  const TOWERS = { name: 'ASCENT TOWERS', bg: 'towers', beam: 'steel', hazard: 'CLOUDS', w: 560, h: 1680, floor: 1660,
    start: { x: 40, y: 1455 }, plats: [
    { x: 0, y: 1455, w: 180 }, { x: 250, y: 1390, w: 55, beam: 1 }, { x: 340, y: 1320, w: 220 },
    { x: 400, y: 1250, w: 70, beam: 1 }, { x: 0, y: 1195, w: 270 }, { x: 290, y: 1030, w: 270 },
    { x: 250, y: 965, w: 55, beam: 1 }, { x: 0, y: 903, w: 255 }, { x: 200, y: 800, w: 95 },
    { x: 305, y: 747, w: 255 }, { x: 250, y: 680, w: 55, beam: 1 }, { x: 0, y: 605, w: 240 },
    { x: 250, y: 535, w: 55, beam: 1 }, { x: 315, y: 465, w: 245 }, { x: 230, y: 390, w: 60, beam: 1 },
    { x: 0, y: 310, w: 190, goal: 1 },
  ], ladders: [
    { x: 505, w: 20, y0: 1030, y1: 1135 }, { x: 37, w: 20, y0: 1195, y1: 1295 }, { x: 37, w: 20, y0: 903, y1: 1005 },
    { x: 505, w: 20, y0: 747, y1: 830 }, { x: 37, w: 20, y0: 605, y1: 700 }, { x: 505, w: 18, y0: 465, y1: 560 },
    { x: 37, w: 18, y0: 310, y1: 400 },
  ] };
  const LEVELS = [TOWER, FOUNDRY, TOWERS];
  // Standing on the goal platform?
  function atGoal(b, level) {
    return b.onGround && level.plats.some(p => p.goal && b.x + b.w > p.x && b.x < p.x + p.w && Math.abs(b.y + b.h - p.y) < 0.5);
  }


  // Demo street layout (placeholder until Phase 5). solid: inset from the art's edges (px).
  const STREET = [
    { k: 'car', i: 0, x: 60, solid: { l: 4, r: 4, t: 2 } },
    { k: 'cones', i: 0, x: 170, solid: { l: 2, r: 3, t: 2 } },
    { k: 'cones', i: 2, x: 186, solid: { l: 2, r: 2, t: 5 } },
    { k: 'barrier', i: 0, x: 380, solid: { l: 2, r: 2, t: 1 } },
    { k: 'dumpster', i: 0, x: 470, solid: { l: 2, r: 2, t: 2 } },
  ];
  // props = EC_PROPS meta ({w,h} per sheet cell). Returns solid rects resting on the floor.
  function buildSolids(layout, props, floor) {
    floor = floor || FLOOR_Y;
    return layout.filter(o => o.solid && props[o.k]).map(o => {
      const p = props[o.k], y = floor - p.h + 1;
      return { x: o.x + o.solid.l, y: y + o.solid.t, w: p.w - o.solid.l - o.solid.r, h: p.h - 1 - o.solid.t };
    });
  }



  // ---- Front end (Phase 0.6): power-on → boot → load → title → opening → game ----
  const BOOT_LINES = [
    'VOSS-DYNE SYSTEMS  ARC-17 BOARD  REV 3.1', '',
    'ROM CHECK ........ ', 'RAM CHECK ........ ', 'MAGNET COIL ...... ', 'OPTIC ARRAY ...... ',
    'MEMORY LATTICE ... ', '', '(C) 1987 VOSS-DYNE  ALL RIGHTS RESERVED',
  ];
  const BOOT_RESULT = { 2: 'OK', 3: 'OK', 4: 'OK', 5: 'OK', 6: 'FRAGMENTED' };
  // vid = video panel key (assets.js EC_VIDEOS); hold = steps after typing finishes.
  // The first three clips are 3.0 s = 180 steps; the kick panel is timed to play once.
  const OPENING = [
    { t: 'SKY LAB // EJECTION PROTOCOL ARMED', sys: 1, vid: 'skylab', hold: 110 },
    { t: 'Asset A-17 status: NONCOMPLIANT', sys: 1, vid: 'lab', hold: 120 },
    { t: 'Command accepted: disposal', sys: 1, vid: 'kick', hold: 128 },
    // vid lines play over one 30 s clip (assets/opening-4-fall-impact-wake.mp4, 24.0 s = 1440 steps).
    // Line starts are pinned to the clip: impact flash in the video at 5.17 s = step 310.
    { t: 'Altitude loss critical', sys: 1, alarm: 1, vid: 'fall', hold: 266 },
    { t: 'IMPACT', impact: 1, vid: 'fall', hold: 78 },
    { t: 'The sky is black. The rain is cold.', vid: 'fall', hold: 170 },
    { t: "You don't remember your name.", vid: 'fall', hold: 142 },
    { t: 'Core integrity: 19%', sys: 1, vid: 'fall', hold: 162 },
    { t: 'Memory lattice: fragmented', sys: 1, vid: 'fall', hold: 148 },
    { t: 'Directive unknown', sys: 1, vid: 'fall', hold: 166 },
  ];
  // Durations in steps (60/s). title and power wait for input.
  const VID_STEPS = 1440, IMPACT_AT = 310;
  const SCENE_LEN = { boot: 330, load: 150, opening: 0 };
  const LINE_STEPS = 18, CHAR_STEPS = 2, OPEN_HOLD = 70;
  function lineLen(l) { return l.t.length * CHAR_STEPS + (l.hold || OPEN_HOLD); }
  function openingLen() { return OPENING.reduce((n, l) => n + lineLen(l), 0); }
  SCENE_LEN.opening = openingLen();
  const NEXT = { power: 'boot', boot: 'load', load: 'title', title: 'opening', opening: 'game' };

  function createDirector() { return { scene: 'power', t: 0 }; }
  function go(d, s) { d.scene = s; d.t = 0; }
  // start = any start-ish press this step. Returns true if the scene changed.
  function stepDirector(d, start) {
    d.t++;
    if (d.scene === 'game') return false;
    if (d.scene === 'power' || d.scene === 'title') { if (start) { go(d, NEXT[d.scene]); return true; } return false; }
    if (start && d.t > 10) { go(d, d.scene === 'opening' ? 'game' : 'title'); return true; } // skip
    if (d.t >= SCENE_LEN[d.scene]) { go(d, NEXT[d.scene]); return true; }
    return false;
  }
  // Boot: how many lines visible at step t, and whether line i shows its result.
  function bootView(t) {
    const shown = Math.min(BOOT_LINES.length, Math.floor(t / LINE_STEPS) + 1);
    return { shown, result: i => i < shown - 1 || (i === shown - 1 && t % LINE_STEPS > LINE_STEPS / 2) };
  }
  function loadProgress(t) { return Math.min(1, t / (SCENE_LEN.load - 20)); }
  // Opening: index of current line and chars typed.
  function openingView(t) {
    for (let i = 0; i < OPENING.length; i++) {
      const len = lineLen(OPENING[i]);
      if (t < len) return { i, local: t, chars: Math.min(OPENING[i].t.length, Math.floor(t / CHAR_STEPS)) };
      t -= len;
    }
    return { i: OPENING.length - 1, local: 0, chars: OPENING[OPENING.length - 1].t.length, done: true };
  }
  // Chip sprite: which animation + frame to show. anims = EC_CHIP.anims; t = steps.
  function chipFrame(b, input, anims, t) {
    let name = 'idle', f;
    if (b.climb) { const a = anims.jump; return { name: 'climb', index: a.start + (b.vy ? Math.floor(t / 8) % 2 : 1) }; } // placeholder until a climb sheet exists
    if (input.down('pull') || input.down('push')) name = 'magnet';
    else if (input.down('wave')) name = 'wave';
    else if (!b.onGround) { name = 'jump'; f = b.vy < 0 ? 1 : 2; }
    else if (b.vx) name = 'run';
    const a = anims[name];
    if (f === undefined) f = a.fps ? Math.floor(t * a.fps / 60) % a.n : 0;
    return { name, index: a.start + f };
  }
  // Music: MIDI note → Hz.
  function noteHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  const EC = { W, H, STEP, MAX_STEPS, advance, KEYMAP, ACTIONS, createInput, magnetHalf,
    GRAVITY, RUN_SPEED, JUMP_VEL, FLOOR_Y, createBox, stepBox, DJUMP_VEL, JUMP_CUT, COYOTE, BUFFER, MAX_FALL, stepCamera, CAM_TOP, CAM_BOT, TOWER, FOUNDRY, TOWERS, LEVELS, atGoal, CLIMB_SPEED, CHIP_W, CHIP_H, overlaps, STREET, buildSolids,
    BOOT_LINES, BOOT_RESULT, OPENING, SCENE_LEN, LINE_STEPS, createDirector, stepDirector, bootView, loadProgress, openingView, noteHz, chipFrame, lineLen, VID_STEPS, IMPACT_AT };
  if (typeof module !== 'undefined' && module.exports) module.exports = EC;
  else root.EC = EC;
})(this);
