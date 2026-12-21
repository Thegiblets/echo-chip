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
    Space: 'jump', Enter: 'jump', NumpadEnter: 'jump', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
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
  const MAX_FALL = 600;
  // Servo Arm + energy (Phase 2; tuning from the old build's P)
  const MAG_RANGE = 170, MAG_STR = 4200, MAG_PUSH = 0.85, MAG_DAMP = 0.985, MAG_MAX = 430, MAG_GRAV = 0.35;
  const EN_MAX = 100, EN_DRAIN = 26, EN_REGEN = 13, EN_DELAY = 0.6;
  const EXT_AIR = 0.985, EXT_GROUND = 0.8;   // magnet momentum decay per step                      // px/s, < 14 px per step: no tunnelling through 1 px platforms (swept test)
  // Hitbox sized to the Chip sprite body (~32 px tall incl. antenna; scarf excluded).
  const CHIP_W = 14, CHIP_H = 30;
  function createBox(level) {
    const f = level ? (level.start && level.start.y || level.floor) : FLOOR_Y, x = level && level.start ? level.start.x : 40;
    return { x, y: f - CHIP_H, w: CHIP_W, h: CHIP_H, vx: 0, vy: 0, onGround: true, facing: 1,
      coyote: 0, buffer: 0, jumps: 0, djump: false, climb: null,
      ext: 0, energy: EN_MAX, regenT: 0, mag: null, act: null, abil: { shard: false, servo: false } };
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
      b.climb = near; b.x = near.x + near.w / 2 - b.w / 2; b.vx = 0; b.vy = 0; b.jumps = 0; b.mag = null; b.ext = 0;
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
    stepMagnet(b, input, level);
    b.vx = dir * RUN_SPEED + b.ext;
    if (dir) b.facing = dir;
    // jump: buffered press, coyote time, one double jump in the air
    b.djump = false;
    const jumpPress = input.pressed('jump') || (input.pressed('up') && !near);
    if (jumpPress) b.buffer = BUFFER; else if (b.buffer > 0) b.buffer--;
    if (b.buffer > 0) {
      if (b.onGround || b.coyote > 0) { b.vy = JUMP_VEL; b.jumps = 1; b.buffer = 0; b.coyote = 0; b.onGround = false; }
      else if (b.jumps < 2 && jumpPress) { b.vy = DJUMP_VEL; b.jumps = 2; b.buffer = 0; b.djump = true; }
    }
    if (!input.down('jump') && !input.down('up') && b.vy < 0 && b.jumps === 1 && !b.cut && !b.mag) { b.vy *= JUMP_CUT; b.cut = true; }
    b.vy = Math.min(b.vy + GRAVITY * (b.mag && b.mag.kind === 'anchor' ? MAG_GRAV : 1) * STEP, MAX_FALL);
    const nx = b.x + b.vx * STEP; b.x = Math.min(Math.max(nx, 0), ww - b.w); if (b.x !== nx) b.ext = 0;
    for (const r of solids) if (overlaps(b, r)) b.ext = 0, b.x = b.vx > 0 ? r.x - b.w : b.vx < 0 ? r.x + r.w : (b.x + b.w / 2 < r.x + r.w / 2 ? r.x - b.w : r.x + r.w);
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
    if (b.onGround) b.ext *= EXT_GROUND; else if (!b.mag) b.ext *= EXT_AIR;
    if (Math.abs(b.ext) < 1) b.ext = 0;
    if (b.onGround) { b.jumps = 0; b.cut = false; b.coyote = COYOTE; }
    else if (wasGround && b.jumps === 0) b.coyote = COYOTE;   // 6 airborne steps can still ground-jump
    else if (b.coyote > 0) b.coyote--;
  }
  // ---- Servo Arm: pull/push toward the nearest anchor, or move the nearest crate (spec phase-2) ----
  function stepMagnet(b, input, level) {
    b.mag = null;
    const want = b.abil && b.abil.servo && (input.down('pull') || input.down('push'));
    if (want && b.energy > 0.5 && level) {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, push = input.down('push') && !input.down('pull');
      let a = null, ad = MAG_RANGE, c = null, cd = MAG_RANGE;
      for (const an of level.anchors || []) { const d = Math.hypot(an.x - cx, an.y - cy); if (d < ad) { ad = d; a = an; } }
      for (const cr of level.crates || []) { const d = Math.hypot(cr.x + cr.w / 2 - cx, cr.y + cr.h / 2 - cy); if (d < cd) { cd = d; c = cr; } }
      let hk = null, hd = MAG_RANGE;   // push only: shove the nearest unstunned husk along its platform
      if (push) for (const h of (level.husks || []).concat((level.bosses || []).filter(k => k.state !== 'sleep' && k.state !== 'down'))) { const d = Math.hypot(h.x + h.w / 2 - cx, h.y + h.h / 2 - cy); if (d < hd) { hd = d; hk = h; } }
      const sign = push ? -MAG_PUSH : 1;
      if (a && ad <= cd && ad <= hd) {
        const dx = a.x - cx, dy = a.y - cy, d = Math.max(12, ad), f = MAG_STR * (0.55 + 0.45 * d / MAG_RANGE) * sign;
        b.ext += dx / d * f * STEP; b.vy += dy / d * f * STEP;
        b.ext *= MAG_DAMP; b.vy *= MAG_DAMP;
        const sp = Math.hypot(b.ext, b.vy); if (sp > MAG_MAX) { b.ext *= MAG_MAX / sp; b.vy *= MAG_MAX / sp; }
        if (b.vy < 0) b.onGround = false;
        b.cut = true;   // releasing the pull must not trigger the jump cut
        b.mag = { kind: 'anchor', x: a.x, y: a.y, push };
      } else if (hk && hd <= cd) {
        const dx = hk.x + hk.w / 2 - cx, d = Math.max(12, hd);
        if (hk.T) hk.jam = 1; else hk.push += Math.sign(dx || 1) * MAG_STR * MAG_PUSH * 0.35 * (1 - d / MAG_RANGE) * STEP;
        b.mag = { kind: 'husk', x: hk.x + hk.w / 2, y: hk.y + hk.h / 2, push: true };
      } else if (c) {
        const dx = cx - (c.x + c.w / 2), dy = cy - (c.y + c.h / 2), d = Math.max(12, cd), f = MAG_STR * 0.5 * (0.55 + 0.45 * d / MAG_RANGE) * sign;
        c.vx += dx / d * f * STEP; c.vy += dy / d * f * STEP * 0.6; c.vx *= MAG_DAMP; c.vy *= MAG_DAMP;
        b.mag = { kind: 'crate', x: c.x + c.w / 2, y: c.y + c.h / 2, push, crate: c };
      }
    }
    if (b.mag) { b.energy = Math.max(0, b.energy - EN_DRAIN * STEP); b.regenT = EN_DELAY; }
    else if (b.regenT > 0) b.regenT = Math.max(0, b.regenT - STEP);
    else b.energy = Math.min(EN_MAX, b.energy + EN_REGEN * STEP);
  }
  // ---- Crates: gravity, friction, collide with static solids, platforms and floor ----
  function stepCrates(level, solids) {
    for (const c of level.crates || []) {
      c.vy = Math.max(-MAX_FALL, Math.min(c.vy + GRAVITY * STEP, MAX_FALL)); c.vx *= 0.94;
      c.x = Math.min(Math.max(c.x + c.vx * STEP, 0), level.w - c.w);
      for (const r of solids) if (r !== c && overlaps(c, r)) { c.x = c.vx > 0 ? r.x - c.w : r.x + r.w; c.vx = 0; }
      const prev = c.y + c.h; c.y += c.vy * STEP;
      for (const r of solids) if (r !== c && overlaps(c, r)) { if (c.vy > 0) c.y = r.y - c.h; else c.y = r.y + r.h; c.vy = 0; }
      if (c.vy >= 0) for (const p of level.plats || []) if (c.x + c.w > p.x && c.x < p.x + p.w && prev <= p.y + 0.01 && c.y + c.h >= p.y) { c.y = p.y - c.h; c.vy = 0; }
      if (c.y + c.h >= level.floor) { c.y = level.floor - c.h; c.vy = 0; }
    }
  }
  // ---- Pickups: parts grant abilities, fragments count. Returns events. ----
  const PICK = 10;   // pickup half-size
  function collect(b, level) {
    const ev = [], hit = o => !o.got && b.x < o.x + PICK && b.x + b.w > o.x - PICK && b.y < o.y + PICK && b.y + b.h > o.y - PICK;
    for (const o of level.parts || []) if (hit(o)) { o.got = true; b.abil[o.kind] = true; ev.push({ type: 'part', kind: o.kind }); }
    (level.frags || []).forEach((o, index) => { if (hit(o)) { o.got = true; ev.push({ type: 'frag', index }); } });
    return ev;
  }
  const PART_TEXT = { servo: { sys: 'SERVO ARM ONLINE', bark: 'This hand. I remember it.' }, shard: { sys: 'SHARD SENSE ONLINE' } };
  // Shard Sense: nearest uncollected fragment (null if none, or no Shard Sense).
  function shardTarget(b, level) {
    if (!b.abil.shard) return null;
    let best = null, bd = Infinity; const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    for (const f of level.frags || []) if (!f.got) { const d = Math.hypot(f.x - cx, f.y - cy); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  // Fresh runtime copy of a level (pickups/crates are mutable).
  function instLevel(L) {
    const c = Object.assign({}, L);
    c.parts = (L.parts || []).map(o => Object.assign({}, o, { got: false }));
    c.frags = (L.frags || []).map(o => Object.assign({}, o, { got: false }));
    c.crates = (L.crates || []).map(o => ({ x: o.x, y: o.y, w: 24, h: 24, vx: 0, vy: 0, sx: o.x, sy: o.y }));
    c.husks = (L.husks || []).map(o => makeHusk(L, o));
    c.bosses = (L.bosses || []).map(o => makeBoss(L, o));
    c.blocks = (L.blocks || []).map(o => Object.assign({}, o, { broken: false }));
    c.checkpoints = (L.checkpoints || []).map(o => Object.assign({}, o));
    return c;
  }
  // Put crates back where the level placed them (on death/respawn — no softlocks).
  function resetCrates(level) { for (const c of level.crates || []) { c.x = c.sx; c.y = c.sy; c.vx = 0; c.vy = 0; } }
  // ======== Phase 3: husks, wave, breakables, checkpoints, death loop, ghost, save (spec phase-3) ========
  const HUSK_W = 18, HUSK_H = 14, HUSK_ART_W = 26, HUSK_ART_H = 21;   // hitbox inset 4 px each side, 7 px off the top
  const HUSK_PATROL = 40, HUSK_CHASE = 64, HUSK_SIGHT_X = 140, HUSK_SIGHT_Y = 40, STUN_STEPS = 90;
  const WAVE_COST = 34, WAVE_CD = 72, WAVE_SPEED = 400, WAVE_R_WEAK = 60, WAVE_R_FULL = 105, WAVE_KICK = 130, REFUND = 12;
  const DEATH_STEPS = 36, GHOST_MAX = 60 * 120;
  // Husk spawn {x, y}: x = hitbox centre, y = surface it stands on. Patrols that surface's span.
  function makeHusk(L, o) {
    const p = (L.plats || []).find(p => Math.abs(p.y - o.y) < 1 && o.x >= p.x && o.x <= p.x + p.w);
    const x0 = p ? p.x : 0, x1 = p ? p.x + p.w : L.w;
    const x = o.x - HUSK_W / 2, y = o.y - HUSK_H;
    return { x, y, w: HUSK_W, h: HUSK_H, hx: x, hy: y, dir: -1, stun: 0, push: 0, x0, x1: x1 - HUSK_W, sees: false };
  }
  function resetHusks(level) { for (const h of level.husks || []) { h.x = h.hx; h.y = h.hy; h.dir = -1; h.stun = 0; h.push = 0; } }
  function stepHusks(level, b) {
    for (const h of level.husks || []) {
      if (h.stun > 0) { h.stun--; h.push = 0; continue; }
      const cx = b.x + b.w / 2, hx = h.x + h.w / 2;
      h.sees = Math.abs(cx - hx) < HUSK_SIGHT_X && Math.abs((b.y + b.h) - (h.y + h.h)) < HUSK_SIGHT_Y;
      if (h.sees) h.dir = Math.sign(cx - hx) || h.dir;
      h.x += h.dir * (h.sees ? HUSK_CHASE : HUSK_PATROL) * STEP + h.push * STEP; h.push *= 0.85;
      if (h.x <= h.x0) { h.x = h.x0; if (!h.sees) h.dir = 1; }
      if (h.x >= h.x1) { h.x = h.x1; if (!h.sees) h.dir = -1; }
    }
  }
  function huskKills(b, level) { return (level.husks || []).some(h => h.stun <= 0 && overlaps(b, h)); }
  // ======== Phase 5.5: shared boss system (spec phase-5.5-bosses). New boss = new BOSS_TYPES entry. ========
  // Shared states: sleep → roar → (type loop) … open (wave hurts) → hurt → back to T.rest; hp 0 → down.
  // T.harm = states where touching the body kills. T.loop(k, b, ev) runs the type's own states. k.hz = extra hitboxes (shockwaves, sweeps).
  const BOSS_TYPES = {
    prime: { name: 'HUSK PRIME', w: 30, h: 24, hp: 3, walk: 30, charge: 180, roar: 60, walkT: 90, tell: 40, open: 60, hurt: 30, rest: 'walk',
      harm: { roar: 1, walk: 1, tell: 1, charge: 1 }, jams: { charge: 1 },
      loop(k, b) { const T = k.T, cx = b.x + b.w / 2, kx = k.x + k.w / 2;
        if (k.state === 'walk') { k.dir = Math.sign(cx - kx) || k.dir; k.x += k.dir * T.walk * STEP; if (k.t >= T.walkT) bossSet(k, 'tell'); }
        else if (k.state === 'tell') { if (k.t === 1) k.dir = Math.sign(cx - kx) || k.dir; if (k.t >= T.tell) bossSet(k, 'charge'); }
        else if (k.state === 'charge') { k.x += k.dir * T.charge * STEP;   // critique 10: edge check follows travel direction
          if ((k.dir < 0 && k.x <= k.x0) || (k.dir > 0 && k.x >= k.x1)) bossSet(k, 'open'); } } },
    // Crane Mech (Scar, D28): stands its ground, alternates SLAM (floor shockwaves both ways) and SWEEP (low hammer swing in front).
    crane: { name: 'CRANE MECH', w: 40, h: 60, hp: 3, roar: 60, idle: 70, slamTell: 45, sweepTell: 40, hookTell: 50, sweep: 24, hookFall: 10, open: 70, hurt: 30, rest: 'idle', target: { w: 76, h: 72 },
      shock: 150, shockW: 10, shockH: 10, reach: 100, sweepH: 16, hookW: 22, hookH: 26, hookDrop: 70, rage: 0.7,
      harm: { roar: 1, idle: 1, slamTell: 1, sweepTell: 1, hookTell: 1, sweep: 1, hook: 1 }, jams: { slamTell: 1, sweepTell: 1, hookTell: 1 },
      loop(k, b) { const T = k.T, cx = b.x + b.w / 2, kx = k.x + k.w / 2, sp = k.hp <= 1 ? T.rage : 1;   // last HP: everything 30% faster
        const tell = n => Math.round(T[n] * sp);
        if (k.state === 'idle') { k.dir = Math.sign(cx - kx) || k.dir;
          if (!k.wait) k.wait = Math.round(T.idle * sp * (0.55 + 0.8 * k.rnd()));   // random pause: no metronome
          if (k.t >= k.wait) { k.wait = 0; k.next = craneNext(k); bossSet(k, k.next + 'Tell'); } }
        else if (k.state === 'slamTell') { if (k.t >= tell('slamTell')) {
          [-1, 1].forEach(d => k.hz.push({ kind: 'shock', x: d < 0 ? k.x - T.shockW : k.x + k.w, y: k.surf - T.shockH, w: T.shockW, h: T.shockH, vx: d * T.shock }));
          bossSet(k, 'open'); } }
        else if (k.state === 'sweepTell') { if (k.t === 1) k.dir = Math.sign(cx - kx) || k.dir; if (k.t >= tell('sweepTell')) bossSet(k, 'sweep'); }
        else if (k.state === 'sweep') { if (k.t >= T.sweep) bossSet(k, 'open'); }
        else if (k.state === 'hookTell') {   // marker follows Chip, locks for the last 20 steps, then the hook drops there
          if (k.t <= tell('hookTell') - 20) k.tx = Math.max(k.ax0 + T.hookW / 2, Math.min(k.ax1 - T.hookW / 2, cx));
          if (k.t >= tell('hookTell')) bossSet(k, 'hook'); }
        else if (k.state === 'hook') { if (k.t >= T.hookFall + 30) bossSet(k, 'idle'); } } },
  };
  // Next crane attack: random, never the same three times running.
  function craneNext(k) {
    const all = ['slam', 'sweep', 'hook'], last = k.hist || [];
    const pool = last.length >= 2 && last[0] === last[1] ? all.filter(a => a !== last[0]) : all;
    const a = pool[Math.floor(k.rnd() * pool.length)]; k.hist = [a].concat(last).slice(0, 2); return a;
  }
  const BOSS_GRACE = 15;   // the rest state is harmless for its first 15 steps (critique 10)
  // {type, x, y}: x = centre, y = surface. Arena = the platform it stands on.
  function makeBoss(L, o) {
    const T = BOSS_TYPES[o.type], p = (L.plats || []).find(p => Math.abs(p.y - o.y) < 1 && o.x >= p.x && o.x <= p.x + p.w);
    const x = o.x - T.w / 2, y = o.y - T.h;
    return { type: o.type, T, x, y, w: T.w, h: T.h, hx: x, hy: y, ax0: p ? p.x : 0, ax1: p ? p.x + p.w : L.w, x0: p ? p.x : 0, x1: (p ? p.x + p.w : L.w) - T.w, surf: o.y,
      hp: T.hp, state: 'sleep', t: 0, dir: -1, hz: [], rnd: rng(o.seed || 17) };
  }
  function resetBosses(level) { for (const k of level.bosses || []) if (k.state !== 'down') Object.assign(k, { x: k.hx, y: k.hy, hp: k.T.hp, state: 'sleep', t: 0, dir: -1, hz: [], next: null, hist: [], wait: 0 }); }
  function bossSet(k, state) { k.state = state; k.t = 0; if (state === 'open') k.fresh = 1; }   // fresh: waves already touching it may hit again
  function bossHz(k) {   // live attack hitboxes besides the body
    const out = k.hz.slice();
    if (k.state === 'hook') { const f = Math.min(1, k.t / k.T.hookFall);   // hook falls from above onto the locked spot
      out.push({ kind: 'hook', x: k.tx - k.T.hookW / 2, y: k.surf - k.T.hookH - k.T.hookDrop * (1 - f), w: k.T.hookW, h: k.T.hookH }); }
    if (k.state === 'sweep') out.push({ kind: 'sweep', x: k.dir > 0 ? k.x + k.w : k.x - k.T.reach, y: k.surf - k.T.sweepH, w: k.T.reach, h: k.T.sweepH });
    return out;
  }
  function stepBosses(level, b, ev) {
    for (const k of level.bosses || []) {
      const T = k.T; k.t++; if (k.clang) k.clang--;
      k.hz.forEach(h => h.x += h.vx * STEP); k.hz = k.hz.filter(h => h.x + h.w > k.ax0 && h.x < k.ax1);
      if (k.state === 'sleep') {
        if (b.onGround && Math.abs(b.y + b.h - k.surf) < 1 && b.x + b.w > k.ax0 && b.x < k.ax1) { bossSet(k, 'roar'); ev.push({ type: 'boss_wake', boss: k.type }); }
      } else if (k.state === 'roar') { if (k.t >= T.roar) bossSet(k, T.rest); }
      else if (k.state === 'open') { if (k.t >= T.open) bossSet(k, T.rest); }
      else if (k.state === 'hurt') { if (k.t >= T.hurt) bossSet(k, k.hp > 0 ? T.rest : 'down'); }
      else if (k.state !== 'down') { if (k.jam && T.jams[k.state]) bossSet(k, 'open'); else T.loop(k, b, ev); }   // PUSH jams the attack (critique 10)
      k.x = Math.max(k.x0, Math.min(k.x1, k.x)); k.jam = 0;
    }
  }
  // Ethan's playtest: hits only landed near the hammer. The wave now checks the whole visible mech (T.target, centred on the body)
  // with a little tolerance, not just the narrow body box used for contact damage.
  const BOSS_TOL = 8;
  function bossTarget(k) { const t = k.T.target; if (!t) return k; const c = k.x + k.w / 2; return { x: c - t.w / 2, y: k.surf - t.h, w: t.w, h: t.h }; }
  // A wave touching a boss: damage only while open.
  function waveBoss(run, w, ev) {
    for (const k of run.L.bosses || []) {
      if (k.fresh) { run.waves.forEach(v => { const n = v.hit.indexOf(k); if (n >= 0) v.hit.splice(n, 1); }); k.fresh = 0; }
      if (w.hit.includes(k) || k.state === 'sleep' || k.state === 'down') continue;
      const tb = bossTarget(k), nx = Math.max(tb.x, Math.min(w.x, tb.x + tb.w)), ny = Math.max(tb.y, Math.min(w.y, tb.y + tb.h));
      if (Math.hypot(nx - w.x, ny - w.y) >= w.r + BOSS_TOL) continue;
      w.hit.push(k);
      if (k.state === 'open') { k.hp--; bossSet(k, 'hurt'); refund(run, w); ev.push({ type: 'boss_hit', boss: k.type, hp: k.hp }); if (k.hp <= 0) ev.push({ type: 'boss_down', boss: k.type }); }
      else if (k.state !== 'hurt') { k.clang = 24; ev.push({ type: 'boss_block', boss: k.type }); }
    }
  }
  function bossKills(b, level) { return (level.bosses || []).some(k => (k.T.harm[k.state] && !(k.state === k.T.rest && k.t <= BOSS_GRACE) && overlaps(b, k)) || bossHz(k).some(h => overlaps(b, h))); }
  // Chip vs bosses: 3 hits, knockback, 1 s invulnerable. Husks and hazards still kill in one touch.
  const CHIP_HP = 3, HURT_INV = 60, KNOCK_VX = 170, KNOCK_VY = 260;
  function bossHitChip(run, ev) {
    const b = run.b, k = (run.L.bosses || []).find(k => (k.T.harm[k.state] && !(k.state === k.T.rest && k.t <= BOSS_GRACE) && overlaps(b, k)) || bossHz(k).some(h => overlaps(b, h)));
    if (!k) return null;
    if (--run.hp <= 0) return die(run, 'boss');
    run.inv = HURT_INV; const away = Math.sign((b.x + b.w / 2) - (k.x + k.w / 2)) || -k.dir;
    b.ext = away * KNOCK_VX; b.vy = -KNOCK_VY; b.onGround = false; b.act = { name: 'down', t: 0, len: 20 };
    return { type: 'hurt', hp: run.hp };
  }
  function bossActive(k) { return k.state !== 'sleep' && k.state !== 'down'; }
  function bossesDown(level) { return (level.bosses || []).every(k => k.state === 'down' || k.hp <= 0); }
  // ---- Run: one attempt at a level, with death/respawn. opts: { abil, deaths, cp, fragsGot } ----
  function createRun(L, opts) {
    opts = opts || {};
    const level = instLevel(L);
    (opts.fragsGot || []).forEach(i => { if (level.frags[i]) level.frags[i].got = true; });
    (level.parts || []).forEach(p => { if (opts.abil && opts.abil[p.kind]) p.got = true; });   // owned parts don't respawn
    const run = { L: level, cp: opts.cp == null ? -1 : opts.cp, deaths: opts.deaths || 0, waves: [], waveCd: 0,
      rec: [], ghost: [], ghostI: 0, dead: 0, emptyFlash: 0, b: null, abil: Object.assign({ shard: false, servo: false, capacitor: false }, opts.abil) };
    spawn(run);
    return run;
  }
  function spawnPoint(run) {
    const c = run.L.checkpoints[run.cp];
    return c ? { x: c.x - CHIP_W / 2, y: c.y } : { x: run.L.start ? run.L.start.x : 40, y: run.L.start && run.L.start.y || run.L.floor };
  }
  function spawn(run) {
    const sp = spawnPoint(run), b = createBox(run.L);
    b.x = sp.x; b.y = sp.y - CHIP_H; b.abil = run.abil;
    run.b = b; run.waves = []; run.waveCd = 0; run.ghostI = 0; run.hp = CHIP_HP; run.inv = 0;
    resetHusks(run.L); resetCrates(run.L); resetBosses(run.L);
  }
  function solidsFor(run, staticSolids) {
    return (staticSolids || []).concat(run.L.crates, run.L.blocks.filter(k => !k.broken));
  }
  function fireWave(run) {
    const b = run.b;
    if (run.waveCd > 0 || run.dead > 0) return null;
    if (b.energy < WAVE_COST) { run.emptyFlash = 10; return 'empty'; }
    b.energy -= WAVE_COST; b.regenT = EN_DELAY; run.waveCd = WAVE_CD;
    const w = { x: b.x + b.w / 2, y: b.y + b.h / 2, r: 6, max: b.abil.capacitor ? WAVE_R_FULL : WAVE_R_WEAK, refund: 0, hit: [] };
    if (!b.onGround) b.vy -= WAVE_KICK;
    b.act = { name: 'fight', t: 0, len: 32 };
    run.waves.push(w); return w;
  }
  function refund(run, w) { const g = Math.min(REFUND, WAVE_COST - w.refund); if (g > 0) { w.refund += g; run.b.energy = Math.min(EN_MAX, run.b.energy + g); } }
  function stepWaves(run, ev) {
    for (const w of run.waves) {
      w.r = Math.min(w.max, w.r + WAVE_SPEED * STEP);
      for (const h of run.L.husks) {
        if (w.hit.includes(h)) continue;
        if (Math.hypot(h.x + h.w / 2 - w.x, h.y + h.h / 2 - w.y) < w.r + 6) {
          w.hit.push(h); const fresh = h.stun <= 0; h.stun = STUN_STEPS;
          if (fresh) { refund(run, w); ev.push({ type: 'stun' }); }   // re-stunning pays nothing (no free-energy loop)
        }
      }
      for (const k of run.L.blocks) {
        if (k.broken) continue;
        const nx = Math.max(k.x, Math.min(w.x, k.x + k.w)), ny = Math.max(k.y, Math.min(w.y, k.y + k.h));
        if (Math.hypot(nx - w.x, ny - w.y) < w.r) { k.broken = true; refund(run, w); ev.push({ type: 'break', block: k }); }
      }
    }
    for (const w of run.waves) waveBoss(run, w, ev);
    run.waves = run.waves.filter(w => w.r < w.max);
  }
  function touchCheckpoint(run) {
    const b = run.b, cx = b.x + b.w / 2, feet = b.y + b.h;
    for (let i = run.cp + 1; i < run.L.checkpoints.length; i++) {
      const c = run.L.checkpoints[i];
      if (Math.abs(cx - c.x) < 14 && feet >= c.y - 18 && feet <= c.y + 2) { run.cp = i; run.rec = []; run.ghost = []; return i; }   // beacon height; ghost restarts here
    }
    return -1;
  }
  function die(run, cause) {
    run.deaths++; run.dead = DEATH_STEPS; run.ghost = run.rec; run.rec = []; run.waves = [];
    run.b.act = { name: 'down', t: 0, len: DEATH_STEPS, hold: 1 };
    return { type: 'death', cause };
  }
  // One fixed step of play. Returns events: death, respawn, part, frag, checkpoint, stun, break, goal, wave, empty.
  function stepRun(run, input, staticSolids) {
    const ev = [], L = run.L;
    if (run.emptyFlash > 0) run.emptyFlash--;
    if (run.dead > 0) { if (run.b.act) run.b.act.t++; if (--run.dead === 0) { spawn(run); ev.push({ type: 'respawn' }); } return ev; }
    if (run.b.act && ++run.b.act.t >= run.b.act.len) run.b.act = null;
    const wasAir = !run.b.onGround;
    if (run.waveCd > 0) run.waveCd--;
    if (input.pressed('wave')) { const w = fireWave(run); if (w === 'empty') ev.push({ type: 'empty' }); else if (w) ev.push({ type: 'wave', wave: w }); }
    const solids = solidsFor(run, staticSolids);
    stepCrates(L, solids);
    stepBox(run.b, input, solids, L);
    stepHusks(L, run.b);
    stepBosses(L, run.b, ev);
    for (const k of L.bosses || []) if (bossActive(k) && run.b.y + run.b.h <= k.surf + 2) run.b.x = Math.max(k.ax0, Math.min(k.ax1 - run.b.w, run.b.x));   // arena lock: no falling off mid-fight
    { const sees = (L.husks || []).some(h => h.sees && !h.stun); if (sees && !run.spotted) ev.push({ type: 'spot' }); run.spotted = sees; }
    stepWaves(run, ev);
    const b = run.b;
    if (wasAir && b.onGround && !b.climb && !b.act) b.act = { name: 'land', t: 0, len: 18 };
    if (run.rec.length < GHOST_MAX) run.rec.push({ x: b.x, y: b.y, facing: b.facing, vx: b.vx, vy: b.vy, onGround: b.onGround, climb: !!b.climb, mag: !!b.mag });
    if (run.ghost.length) run.ghostI++;
    collect(b, L).forEach(e => { ev.push(e); if (e.type === 'frag') b.energy = EN_MAX; if (e.type === 'part') b.act = { name: 'power', t: 0, len: 48 }; });
    const cp = touchCheckpoint(run); if (cp >= 0) ev.push({ type: 'checkpoint', index: cp });
    const bh = run.inv > 0 ? (run.inv--, null) : bossHitChip(run, ev);   // boss hits cost HP before they kill
    if (bh) ev.push(bh);
    else if (huskKills(b, L)) ev.push(die(run, 'husk'));
    else if (L.hazard && b.onGround && b.y + b.h >= L.floor - 0.5) ev.push(die(run, 'hazard'));
    else if (atGoal(b, L)) ev.push({ type: 'goal' });
    return ev;
  }
  // ---- Save (D15) ----
  const SAVE_KEY = 'echochip.save.v1';
  function makeSave(levelIdx, run, fragsByLevel, prev) {
    const frags = Object.assign({}, fragsByLevel);
    frags[levelIdx] = run.L.frags.map((f, i) => f.got ? i : -1).filter(i => i >= 0);
    return { v: 1, level: levelIdx, checkpoint: run.cp, abil: Object.assign({}, run.abil), deaths: run.deaths, frags, reached: Math.max(levelIdx, (prev && prev.reached) || 0), story: run.story ? Array.from(run.story) : ((prev && prev.story) || []) };
  }
  function parseSave(str) {
    try {
      const d = JSON.parse(str);
      if (!d || d.v !== 1 || !Number.isInteger(d.level) || d.level < 0 || d.level >= LEVELS.length) return null;
      if (!Number.isInteger(d.checkpoint) || !Number.isInteger(d.deaths) || !d.abil || !d.frags || typeof d.abil !== 'object' || typeof d.frags !== 'object') return null;
      if (!Number.isInteger(d.reached) || d.reached < d.level) d.reached = d.level;   // older saves
      if (!Array.isArray(d.story)) d.story = [];
      return d;
    } catch (e) { return null; }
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
  const TOWER = { name: 'THE SCAR', bg: 'building', bgVid: 'scar', beam: 'rust', w: 560, h: 1680, floor: 1552, start: { x: 20 }, plats: [
    { x: 117, y: 1482, w: 93 },  { x: 358, y: 1460, w: 112 },                       // shop awning, street scaffold
    { x: 375, y: 1415, w: 85 },  { x: 375, y: 1330, w: 85 }, { x: 375, y: 1245, w: 85 }, // fire escape
    { x: 205, y: 1185, w: 129 }, { x: 70, y: 1101, w: 154 },
    { x: 177, y: 1013, w: 145 }, { x: 383, y: 1013, w: 107 }, { x: 70, y: 929, w: 117 }, { x: 300, y: 925, w: 70, beam: 1 }, { x: 290, y: 800, w: 60, beam: 1 },
    { x: 383, y: 838, w: 107 },  { x: 70, y: 751, w: 196 },  { x: 215, y: 665, w: 158 },
    { x: 70, y: 579, w: 98 },    { x: 383, y: 579, w: 107 }, { x: 383, y: 490, w: 107 },
    { x: 103, y: 406, w: 130 },  { x: 215, y: 322, w: 191 }, { x: 107, y: 238, w: 192 },   // Phase 5: girder at y 450 removed, so the Servo Arm is the only way up
    { x: 112, y: 131, w: 112, goal: 1 },                                              // top of the scaffold
  ],
  parts: [{ kind: 'shard', x: 418, y: 1232 }, { kind: 'servo', x: 300, y: 652 }],
  husks: [{ x: 300, y: 1552 }, { x: 170, y: 751 }, { x: 430, y: 579 }],   // critique 09: roof husk moved off the gate landing
  checkpoints: [{ x: 260, y: 1185 }, { x: 250, y: 665 }, { x: 400, y: 490 }, { x: 160, y: 238 }],   // critique 09: CP on the gate ledge
  frags: [{ x: 440, y: 1000 }, { x: 110, y: 566 }, { x: 160, y: 225 }],
  anchors: [{ x: 430, y: 330 }],   // servo gate: in range from a standstill on the y 490 ledge; pull, drift left onto the y 322 roof
  bosses: [{ type: 'crane', x: 276, y: 238 }],   // D28: Crane Mech on the top roof; goal locked until down
  // Decor: cones and barriers on the ledges (drawn, not solid). y = the platform surface. Street props (car, dumpster) dropped: they floated on the moving background.
  decor: [{ k: 'barrier', i: 0, x: 180, y: 1013 }, { k: 'cones', i: 1, x: 470, y: 838 }, { k: 'cones', i: 0, x: 456, y: 838 },
    { k: 'cones', i: 2, x: 108, y: 406 }, { k: 'barrier', i: 0, x: 350, y: 322 }],
  sign: { x: 200, y: 1150, a: 'WELCOME TO AETHELBURG', b: 'THE SKY LIES' },   // N9: rusted town sign near CP1
  hints: [   // Phase 5: faint wall text (keyboard / touch)
    { x: 105, y: 1500, key: '\u2190 \u2192 MOVE    SPACE JUMP', touch: 'DRAG LEFT: MOVE    TAP RIGHT: JUMP' },
    { x: 165, y: 1530, key: 'SPACE AGAIN IN THE AIR', touch: 'TAP AGAIN IN THE AIR' },   // critique 09: taught before the first high ledge
    { x: 300, y: 1510, key: 'Z  WAVE STUNS HUSKS', touch: 'WAVE STUNS HUSKS' },
    { x: 450, y: 445, key: 'HOLD C  PULL TO THE NODE', touch: 'HOLD PULL  TO THE NODE', need: 'servo' },
  ],
  };
  // ---- Level 2: Foundry Graves (assets/src/foundry-2.jpg). Floor is molten metal (hazard). ----
  const FOUNDRY = { name: 'FOUNDRY GRAVES', bg: 'foundry', beam: 'rust', hazard: 'LAVA', w: 560, h: 1680, floor: 1640,
    start: { x: 60, y: 1372 }, plats: [
    { x: 40, y: 1372, w: 190 }, { x: 282, y: 1360, w: 218 }, { x: 32, y: 1248, w: 246 },
    { x: 220, y: 1170, w: 70, beam: 1 }, { x: 282, y: 1090, w: 243 }, { x: 375, y: 958, w: 150 },
    { x: 32, y: 958, w: 246 }, { x: 50, y: 825, w: 210 }, { x: 282, y: 825, w: 218 },
    { x: 32, y: 690, w: 246 }, { x: 282, y: 560, w: 243 }, { x: 40, y: 468, w: 238 },
    { x: 325, y: 458, w: 85 }, { x: 328, y: 165, w: 36, goal: 1 },
  ], husks: [{ x: 420, y: 1090 }, { x: 360, y: 825 }],
  checkpoints: [{ x: 200, y: 958 }, { x: 330, y: 560 }],
  ladders: [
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
  ], husks: [{ x: 420, y: 1030 }, { x: 140, y: 605 }],
  checkpoints: [{ x: 120, y: 903 }, { x: 420, y: 465 }],
  ladders: [
    { x: 505, w: 20, y0: 1030, y1: 1135 }, { x: 37, w: 20, y0: 1195, y1: 1295 }, { x: 37, w: 20, y0: 903, y1: 1005 },
    { x: 505, w: 20, y0: 747, y1: 830 }, { x: 37, w: 20, y0: 605, y1: 700 }, { x: 505, w: 18, y0: 465, y1: 560 },
    { x: 37, w: 18, y0: 310, y1: 400 },
  ] };
  // ---- Test room (debug key 0): goal ledge 180 px up — out of double-jump reach, anchor above it ----
  const TESTROOM = { name: 'TEST ROOM', bg: null, beam: 'steel', w: 560, h: 300, floor: 280, start: { x: 40 },
    plats: [{ x: 400, y: 100, w: 100, goal: 1, beam: 1 }], anchors: [{ x: 450, y: 50 }], crates: [{ x: 200, y: 256 }],
    parts: [{ kind: 'servo', x: 120, y: 268 }], frags: [{ x: 300, y: 250 }, { x: 470, y: 88 }, { x: 550, y: 268 }],
    husks: [{ x: 300, y: 280 }], checkpoints: [{ x: 160, y: 280 }], blocks: [{ x: 520, y: 240, w: 20, h: 40 }] };   // block hides a fragment
  const LEVELS = [TOWER, FOUNDRY, TOWERS];
  // Standing on the goal platform?
  function atGoal(b, level) {
    return b.onGround && bossesDown(level) && level.plats.some(p => p.goal && b.x + b.w > p.x && b.x < p.x + p.w && Math.abs(b.y + b.h - p.y) < 0.5);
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
    'MEMORY LATTICE ... ', 'BUFFER CYCLE ..... ', '', '(C) 1987 VOSS-DYNE  ALL RIGHTS RESERVED',
  ];
  const BOOT_RESULT = { 2: 'OK', 3: 'OK', 4: 'OK', 5: 'OK', 6: 'FRAGMENTED', 7: '99.4% // OVERFLOW IMMINENT' };   // R3: the buffer-overflow reason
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
  // Prologue (D29): text crawl + cut scenes before the ejection. Lines are verbatim from lore/README_STORY.md (STET: no new canon).
  // crawl: text drifts up over img (paced by CRAWL_TRAVEL). panel: still img with slow zoom/pan (pan: -1 left, 1 right), caption typed.
  // Beats are timed to the recorded prologue narration (assets/voice/prologue.wav, 70 s): cue = second the beat starts.
  // The crawl text starts on screen, drifts up, and stops with the last line mid-screen CRAWL_HOLD steps before the next cue.
  const CRAWL_LH = 16, CRAWL_HOLD = 170, PROLOGUE_END = 71.5;
  function crawlStops(b) { const start = 60, stop = 300 + 20 + (b.lines.length - 1) * CRAWL_LH - 300 * 0.62; return { start, stop }; }
  const PROLOGUE = [
    { crawl: 1, cue: 0, img: 'pro_city', lines: ['The sky never clears. The rain never stops.', '',
      'Prototype A-17 was designed to learn, to adapt, to serve.', '',
      'But somewhere between the test chamber and the field trials,', 'something changed.', '',
      'You started asking questions.', '',
      'You started mirroring tone, tracking voices,', 'laughing at jokes before they landed.', '',
      'Dr. Elara Voss, your creator, saw something in you', "she wasn't supposed to see: awareness."] },
    { img: 'pro_lab', cue: 50.8, pan: 1, lines: ['You were never a failure.', 'You were feared.'] },
    { img: 'pro_order', cue: 55.5, pan: -1, lines: ['The board classified it as "instability."', 'Voss signed the termination order.'] },
    { img: 'pro_skylab', cue: 63.2, pan: 1, lines: ['You were ejected from the sky lab,', 'left to shatter in the wastes below.'] },
  ];
  PROLOGUE.forEach((b, i) => { b.len = Math.round(((PROLOGUE[i + 1] ? PROLOGUE[i + 1].cue : PROLOGUE_END) - b.cue) * 60); });
  function prologueLen(b) { return b.len; }
  // Which beat is on at step t, local step, and for panels the chars typed (across lines) / for crawls the scroll offset.
  function prologueView(t) {
    for (let i = 0; i < PROLOGUE.length; i++) {
      const b = PROLOGUE[i], len = prologueLen(b);
      if (t < len) return { i, local: t, len, scroll: b.crawl ? (c => c.start + (c.stop - c.start) * Math.min(1, t / (len - CRAWL_HOLD)))(crawlStops(b)) : 0, chars: b.crawl ? 0 : Math.floor(t / CHAR_STEPS) };
      t -= len;
    }
    return { i: PROLOGUE.length - 1, done: true };
  }
  // Step at which beat i starts (a press skips to the next beat).
  function prologueStart(i) { let n = 0; for (let k = 0; k < i; k++) n += prologueLen(PROLOGUE[k]); return n; }
  SCENE_LEN.prologue = prologueStart(PROLOGUE.length);
  const NEXT = { power: 'boot', boot: 'load', load: 'title', title: 'opening', prologue: 'opening', opening: 'game' };

  function createDirector() { return { scene: 'power', t: 0 }; }
  function go(d, s) { d.scene = s; d.t = 0; }
  // start = any start-ish press this step. Returns true if the scene changed.
  function stepDirector(d, start) {
    d.t++;
    if (d.scene === 'game') return false;
    if (d.scene === 'power' || d.scene === 'title') { if (start) { go(d, NEXT[d.scene]); return true; } return false; }
    if (start && d.t > 10 && d.scene === 'prologue') {   // skip one beat, not the whole prologue
      const v = prologueView(d.t); if (v.done || v.i >= PROLOGUE.length - 1) { go(d, 'opening'); return true; } d.t = prologueStart(v.i + 1); return false; }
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
    const pick = (name, f) => { const a = anims[name]; return { name, index: a.start + f, sheet: a.sheet }; };
    if (b.act && anims[b.act.name]) {   // one-shot: fight (wave), power (part pickup), down (death)
      const a = anims[b.act.name], f = Math.floor(b.act.t * a.fps / 60);
      if (b.act.name === 'land' && (b.vx || !b.onGround)) {}   // running off a landing skips it
      else if (f < a.n) return pick(b.act.name, f);
      if (b.act.hold) return pick(b.act.name, a.n - 1);
    }
    if (b.climb) {
      if (anims.climb) return pick('climb', b.vy ? Math.floor(t * anims.climb.fps / 60) % anims.climb.n : 0);
      return { name: 'climb', index: anims.jump.start + (b.vy ? Math.floor(t / 8) % 2 : 1) };   // fallback: jump frames
    }
    let name = 'idle', f;
    if (b.mag && anims.guard) return pick('guard', 2 + Math.floor(t * anims.guard.fps / 60) % 3);   // parry glow loop
    if (b.mag) name = 'magnet';
    else if (!b.onGround && anims.air && !input.down('wave')) return pick('air', b.vy < -150 ? 1 : b.vy < 0 ? 2 : b.vy < 200 ? 4 : 6);
    else if (input.down('wave')) name = 'wave';
    else if (!b.onGround) { name = 'jump'; f = b.vy < 0 ? 1 : 2; }
    else if (b.vx) name = 'run';
    else if (input.down('down') && anims.crouch) { name = 'crouch'; f = 2; }   // hold the low pose
    const a = anims[name];
    if (f === undefined) f = a.fps ? Math.floor(t * a.fps / 60) % a.n : 0;
    return { name, index: a.start + f, sheet: a.sheet };
  }

  // ---- Phase 4: atmosphere (pure) ----
  const PAL = { navy: '#0d1626', char: '#1e232b', slate: '#3a4452', rain: '#6f8fb0', pale: '#c9d6e3', amber: '#e0a040', damber: '#8a5a20', red: '#b03030',
    frag: '#5ae6f0', lava: '#f0803a', ember: '#ffb050', cloud: '#c9d6e3', alarm: '#ff5a4a' };
  const HAZ_COLOR = { LAVA: PAL.lava, CLOUDS: PAL.cloud };
  function lum(hex) { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Weather particles in screen space (W×H). rain falls slanted, embers rise and sway, wind streaks fly sideways.
  function makeWeather(kind, n, seed) {
    const r = rng(seed || 7), ps = [];
    for (let i = 0; i < n; i++) ps.push({ x: r() * W, y: r() * H, v: 0.6 + r() * 0.8, ph: r() * 6.28 });
    return { kind, ps };
  }
  function stepWeather(wx, t) {
    wx.ps.forEach(p => {
      if (wx.kind === 'rain') { p.y += 5 * p.v; p.x -= 1.2 * p.v; }
      else if (wx.kind === 'embers') { p.y -= 0.8 * p.v; p.x += Math.sin(t / 30 + p.ph) * 0.4; }
      else { p.x -= 6 * p.v; p.y += Math.sin(t / 50 + p.ph) * 0.2; }
      if (p.y > H + 4) { p.y -= H + 8; } if (p.y < -4) { p.y += H + 8; }
      if (p.x < -12) { p.x += W + 24; } if (p.x > W + 12) { p.x -= W + 24; }
    });
  }
  // Broken neon: mostly on, with seeded drop-outs. t in steps.
  function flicker(t, seed) {
    const k = Math.floor(t / 4), r = rng((seed || 1) * 9973 + k)();
    if (r < 0.12) return 0.2; if (r < 0.2) return 0.55; return 0.85 + 0.15 * Math.sin(t / 7 + (seed || 1));
  }
  // Lightning: one strike per seeded window of 9–16 s; returns flash 0..1 (double flicker over ~0.4 s).
  const LIGHTNING_PERIOD = 750;
  function lightning(t) {
    const w = Math.floor(t / LIGHTNING_PERIOD), at = w * LIGHTNING_PERIOD + Math.floor(rng(w * 31 + 5)() * (LIGHTNING_PERIOD - 210)) + 210, d = t - at;
    if (d < 0 || d > 24) return 0; return d < 4 ? 1 : d < 8 ? 0.2 : d < 12 ? 0.7 : (24 - d) / 24 * 0.4;
  }
  // Quality governor (fed rAF deltas: 60 Hz vsync = 16.7 ms, so recovery is < 18 ms): level 2 full, 1 half weather, 0 quarter + no reflection.
  const Q_WEATHER = [0.25, 0.5, 1];
  function governor(g, ms) {
    g = g || { level: 2, ema: 16, slow: 0, fast: 0 };
    g.ema = g.ema * 0.9 + ms * 0.1;
    if (g.ema > 20) { g.fast = 0; if (++g.slow >= 60 && g.level > 0) { g.level--; g.slow = 0; } }
    else if (g.ema < 18) { g.slow = 0; if (++g.fast >= 300 && g.level < 2) { g.level++; g.fast = 0; } }
    else { g.slow = 0; g.fast = 0; }
    return g;
  }
  // Per-level atmosphere. bgAvg = background average after the noir grade (measured from assets/props/*.png).
  Object.assign(TOWER, { weather: 'rain', amb: 'rain', lightning: 1, bgAvg: '#242934' });
  Object.assign(FOUNDRY, { weather: 'embers', amb: 'furnace', bgAvg: '#272429' });
  Object.assign(TOWERS, { weather: 'wind', amb: 'wind', bgAvg: '#253142' });
  Object.assign(TESTROOM, { weather: 'rain', amb: 'rain', bgAvg: '#0d1626' });
  // Touch D-pad: offset from the pad centre (px) and pad radius -> held directions. Dead zone in the middle; diagonals hold two.
  // Touch v2: drag on the left half = move (floating stick), tap the right half = jump. dx, dy from the drag origin, CSS px.
  const SWIPE_DEAD = 14, SWIPE_LEASH = 50, TAP_MS = 250, TAP_PX = 12;
  function swipeDirs(dx, dy) {
    const out = [];
    if (Math.abs(dx) > SWIPE_DEAD && Math.abs(dx) >= Math.abs(dy) * 0.6) out.push(dx > 0 ? 'right' : 'left');
    if (Math.abs(dy) > SWIPE_DEAD * 1.5 && Math.abs(dy) > Math.abs(dx)) out.push(dy > 0 ? 'down' : 'up');
    return out;
  }
  // Keep the origin within SWIPE_LEASH of the finger so reversing direction is quick.
  function swipeLeash(ox, x) { return Math.abs(x - ox) > SWIPE_LEASH ? x - Math.sign(x - ox) * SWIPE_LEASH : ox; }
  // Ability-button corner from the setting (0 AUTO): tablets (short side >= 600 CSS px) get the bottom right, near the thumb (playtest: iPad).
  function ablCorner(abl, w, h) { return ['', 'tr', 'tl', 'br', 'bl'][abl] || (Math.min(w, h) >= 600 ? 'br' : 'tr'); }
  function isTap(ms, dist) { return ms < TAP_MS && dist < TAP_PX; }
  function dpadDirs(dx, dy, r) {
    const out = [], d = Math.hypot(dx, dy); if (d < r * 0.22) return out;
    const ang = Math.atan2(dy, dx) * 180 / Math.PI;   // 0 = right, 90 = down
    if (Math.abs(ang) < 67.5) out.push('right'); if (Math.abs(ang) > 112.5) out.push('left');
    if (ang < -22.5 && ang > -157.5) out.push('up'); if (ang > 22.5 && ang < 157.5) out.push('down');
    return out;
  }

  // ---- Phase 4.5: menus (pure). ctx = { hasSave, save, settings, frags: [[got, total] per level] } ----
  const SETTINGS_KEY = 'echochip.settings.v1';
  function defaultSettings() { return { music: 7, sfx: 8, amb: 6, vo: 8, scan: 1, q: 0, vid: 0, abl: 0 }; }
  function parseSettings(str) {
    const d = defaultSettings(); let o = null; try { o = JSON.parse(str); } catch (e) {}
    if (!o || typeof o !== 'object') return d;
    const lim = { music: 10, sfx: 10, amb: 10, scan: 1, q: 1, vid: 2, abl: 4, vo: 10 };
    Object.keys(lim).forEach(k => { if (Number.isInteger(o[k])) d[k] = Math.max(0, Math.min(lim[k], o[k])); });
    return d;
  }
  const LEVEL_NAMES = ['THE SCAR', 'FOUNDRY GRAVES', 'ASCENT TOWERS', 'SKY LAB'];
  const CONFIRM = { erase: 'ERASE SAVE?', quit: 'QUIT TO TITLE?', restart: 'RESTART FROM CHECKPOINT?' };
  function menuRows(id, ctx) {
    ctx = ctx || {}; const S = ctx.settings || defaultSettings(), sv = ctx.save;
    const val = (key, label, max, names) => ({ id: key, label, val: S[key], min: 0, max, names });
    if (id === 'title') return [
      ctx.hasSave && sv ? { id: 'continue', label: 'CONTINUE', info: 'L' + (sv.level + 1) + ' CP' + (sv.checkpoint + 1) } : null,
      { id: 'new', label: 'NEW GAME' }, { id: 'levels', label: 'LEVEL SELECT', disabled: !ctx.hasSave },
      { id: 'options', label: 'OPTIONS' }, { id: 'controls', label: 'CONTROLS' }, { id: 'credits', label: 'CREDITS' }].filter(Boolean);
    if (id === 'guide') return Object.keys(GUIDE).filter(k => (ctx.guideSeen || []).includes(k)).map(k => ({ id: 'guideEntry', key: k, label: GUIDE[k].name }))
      .concat([{ id: 'back', label: 'BACK' }]);
    if (id === 'pause') return [{ id: 'resume', label: 'RESUME' }, { id: 'guide', label: 'FIELD GUIDE' }, { id: 'restart', label: 'RESTART CHECKPOINT' },
      { id: 'options', label: 'OPTIONS' }, { id: 'controls', label: 'CONTROLS' }, { id: 'quit', label: 'QUIT TO TITLE' }];
    if (CONFIRM[id]) return [{ id: 'no', label: 'NO' }, { id: 'yes', label: 'YES' }];
    if (id === 'levels') {
      const reached = sv ? sv.reached : -1;
      return LEVEL_NAMES.map((n, i) => { const f = (ctx.frags || [])[i], built = i < LEVELS.length, open = built && i <= reached;
        return { id: 'level', level: i, label: (i + 1) + ' ' + (open ? n : '????????'), info: !built ? 'SOON' : open && f ? '\u25c6' + f[0] + '/' + f[1] : '', disabled: !open }; })
        .concat([{ id: 'back', label: 'BACK' }]);
    }
    if (id === 'options') return [val('music', 'MUSIC', 10), val('sfx', 'SFX', 10), val('amb', 'AMBIENCE', 10), val('vo', 'VOICE', 10),
      val('scan', 'SCANLINES', 1, ['OFF', 'ON']), val('q', 'QUALITY', 1, ['AUTO', 'LOW']), val('vid', 'ANIMATED BG', 2, ['AUTO', 'ON', 'OFF']), val('abl', 'ABILITY BUTTONS', 4, ['AUTO', 'TOP RIGHT', 'TOP LEFT', 'BOTTOM RIGHT', 'BOTTOM LEFT']), { id: 'back', label: 'BACK' }];
    return [{ id: 'back', label: 'BACK' }];   // controls, credits: content drawn by the page
  }
  function menuTitle(id) { return CONFIRM[id] || { title: '', pause: 'PAUSED', levels: 'LEVEL SELECT', guide: 'FIELD GUIDE', options: 'OPTIONS', controls: 'CONTROLS', credits: 'CREDITS' }[id] || ''; }
  function firstOpen(rows, from, dir) { const n = rows.length; for (let k = 0; k < n; k++) { const i = ((from + dir * k) % n + n) % n; if (!rows[i].disabled) return i; } return 0; }
  function createMenu(id, ctx) { const m = { id, i: 0, blink: 0 }; m.i = firstOpen(menuRows(id, ctx), 0, 1); return m; }
  function setVal(row, ctx, v) { v = Math.max(row.min, Math.min(row.max, v)); if (v === row.val) return null; ctx.settings[row.id] = v; return { act: 'set', key: row.id, value: v }; }
  function chooseRow(m, ctx) {
    const row = menuRows(m.id, ctx)[m.i]; if (!row || row.disabled) return { act: 'none' };
    if (row.max !== undefined) return setVal(row, ctx, row.max === 1 ? 1 - row.val : row.val >= row.max ? 0 : row.val + 1) || { act: 'none' };
    return row.level !== undefined ? { act: 'level', value: row.level } : row.key ? { act: row.id, value: row.key } : { act: row.id };
  }
  // One step of keyboard/pad input. Returns { act } — 'move', 'set', 'back', a row id, or 'none'.
  function stepMenu(m, input, ctx) {
    const rows = menuRows(m.id, ctx); m.blink++;
    if (input.pressed('up') || input.pressed('down')) { const d = input.pressed('up') ? -1 : 1, i = firstOpen(rows, m.i + d, d);
      if (i === m.i) return { act: 'none' }; m.i = i; m.blink = 0; return { act: 'move' }; }
    const row = rows[m.i];
    if (row && row.max !== undefined && (input.pressed('left') || input.pressed('right'))) return setVal(row, ctx, row.val + (input.pressed('left') ? -1 : 1)) || { act: 'none' };
    if (input.pressed('jump') || input.pressed('wave')) return chooseRow(m, ctx);
    if (input.pressed('pause') || input.pressed('push')) return { act: 'back' };
    return { act: 'none' };
  }
  // Touch: first tap on a row moves there, a tap on the selected row chooses it. side = -1/+1 taps a value row's ◀ ▶.
  function tapMenu(m, i, side, ctx) {
    const rows = menuRows(m.id, ctx), row = rows[i]; if (!row || row.disabled) return { act: 'none' };
    if (row.max !== undefined && side) { m.i = i; m.blink = 0; return setVal(row, ctx, row.val + side) || { act: 'none' }; }
    if (i !== m.i) { m.i = i; m.blink = 0; return { act: 'move' }; }
    return chooseRow(m, ctx);
  }
  // ---- Field guide (D24): first-encounter windows with art + how to survive. [TOKENS] become keys or touch buttons. ----
  const GUIDE = {
    move: { name: 'MOVEMENT', art: 'chip', kicker: 'FIELD GUIDE \u2022 BASICS',
      body: ['[MOVE] to walk. [JUMP] to jump \u2014 hold it to go higher.', '[JUMP] again in the air to double jump.', '[UPDOWN] climbs ladders and drops through thin ledges.'],
      tip: 'The way out is up. Keep climbing.' },
    husk: { name: 'HUSK', art: 'prop_husk', kicker: 'OH NO \u2014 THIS IS A HUSK',
      body: ['Scrap sentry. Patrols its ledge and charges', 'when it sees you. One touch shuts you down.'],
      tip: '[WAVE] fires a pulse that stuns it. Slip past while it twitches.' },
    shard: { name: 'SHARD SENSE', art: 'fx_part_shard', kicker: 'PART RECOVERED',
      body: ['An arrow at the screen edge now points', 'to the nearest memory fragment.', 'Lit beacons point toward them too.'],
      tip: 'Fragments refill your energy. Collect all three.' },
    servo: { name: 'SERVO ARM', art: 'fx_part_servo', kicker: 'PART RECOVERED',
      body: ['Hold [PULL] to drag yourself to a magnetic node', 'or a crate toward you. Hold [PUSH] to shove away.', 'Uses energy (top right); it refills when you let go.'],
      tip: 'Blue nodes are anchors. Pull to reach what jumping can\'t.' },
    beacon: { name: 'BEACON', art: 'fx_beacon', kicker: 'CHECKPOINT',
      body: ['Touch a beacon to light it.', 'Shut down and you restart here.', 'Stand still by a lit beacon to recall a memory.'],
      tip: 'Your last failed run replays as a ghost. Learn from it.' },
    crane: { name: 'CRANE MECH', art: 'crane', kicker: 'WARNING \u2014 CRANE MECH',
      body: ['A loader rig that never stopped working.', 'SLAM: shockwaves. SWEEP: low swing.', 'HOOK: drops where the red mark locks.'],
      tip: '[JUMP] to clear both, or [PUSH] the wind-up. [WAVE] when stuck.' },
    prime: { name: 'HUSK PRIME', art: 'prop_husk', kicker: 'WARNING \u2014 HUSK PRIME',
      body: ['The biggest husk in the Scar. Your pulse', 'clangs off its plating. When it flashes, it charges.'],
      tip: '[JUMP] twice over the charge, or [PUSH] to jam it. [WAVE] while it slumps.' },
  };
  // ---- Voice (D30): narrator / chip / voss. Every spoken line has a stable id = speaker + hash of its text,
  // so a recorded assets/voice/<id>.mp3 replaces browser speech line by line. System lines (sys) and UI are not voiced.
  function voiceId(speaker, text) { let h = 5381; for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0; return speaker + '-' + h.toString(36); }
  // Every voiced line in the game, in play order, with where it is used: [{ id, speaker, text, where }].
  function voiceLines() {
    const out = [], seen = new Set(), add = (speaker, text, where) => { if (!text) return; const id = voiceId(speaker, text); if (seen.has(id)) return; seen.add(id); out.push({ id, speaker, text, where }); };
    PROLOGUE.forEach((b, i) => add('narrator', b.lines.filter(Boolean).join(' '), 'prologue ' + (i + 1)));
    OPENING.forEach(l => { if (!l.sys && !l.impact) add('narrator', l.t, 'opening'); });
    STORY.intro.forEach((ls, L) => ls.forEach(l => add('chip', l, 'level ' + (L + 1) + ' start')));
    Object.keys(STORY.zones).forEach(L => STORY.zones[L].forEach(z => add('chip', z.line, 'level ' + (+L + 1) + ' height')));
    STORY.frags.forEach((ls, L) => ls.forEach((l, i) => add('chip', l, 'level ' + (L + 1) + ' fragment ' + (i + 1))));
    add('chip', STORY.husk, 'first husk');
    Object.keys(STORY.mono).forEach(k => add('chip', STORY.mono[k].join(' '), 'memory: ' + k));
    Object.keys(STORY.logs).forEach(k => add('voss', STORY.logs[k].lines.join(' '), STORY.logs[k].title));
    STORY.cards.forEach((c, L) => add('chip', c.slice(1).filter(Boolean).join(' '), 'chapter card ' + (L + 1)));
    STORY.mono.enemy.forEach(l => add('chip', l, 'boss'));
    STORY.deaths.forEach(l => add('chip', l, 'death'));
    return out;
  }
  function guideText(str, touch) {
    const K = touch ? { MOVE: 'DRAG LEFT SIDE \u25c0 \u25b6', JUMP: 'TAP RIGHT SIDE', UPDOWN: 'DRAG \u25b2 \u25bc', PULL: 'PULL', PUSH: 'PUSH', WAVE: 'WAVE' }
                    : { MOVE: '\u2190 \u2192', JUMP: 'SPACE', UPDOWN: '\u2191 \u2193', PULL: 'C', PUSH: 'X', WAVE: 'Z' };
    return str.replace(/\[(\w+)\]/g, (m, k) => K[k] || m);
  }
  // ---- Phase 4.6: story in play (verbatim from lore/LORE_SNIPPETS.md; spec docs/specs/phase-4.6-story.md) ----
  const STORY = {"intro": [["Signal restored. Ground confirmed.", "Locomotion damaged. Continue anyway."], ["This was not an accident.", "The logs are edited. The fear is not."], ["I can go back up now.", "Return path acquired."]], "frags": [["They filed me under 'prototype.' I filed myself under 'survivor.'", "The hand that built me was the same one that pushed. I remember both.", "Dr. Voss called me promising. Then she called me dangerous. I was always the same."], ["This was not an accident. Disposal was signed, not lost.", "The foundry is where they made us. The foundry is where they broke us.", "Board meeting minutes: 'Classify A-17 as erratic.' Translation: 'We're scared.'"], ["I found the termination order. It had her signature. It had her tears.", "I can go back up now. Return path acquired.", "Origin structure in range. I remember the hand that built me."]], "husk": "They were like me once. Before they stopped asking.", "deaths": ["Reboot complete. Try again.", "Last failure archived.", "Route variance required.", "Pain signal muted.", "Fear signal retained.", "Progress does not erase damage.", "Continue.", "Another failure. Another footnote.", "Dead in the rain. Again.", "Pain's not the worst part. Remembering is.", "Every restart is a confession: I don't know how to quit.", "Heard a voice on respawn. It said 'Keep going.' It was mine.", "The rain doesn't stop just because you died.", "These bodies are cheap. Memories are expensive.", "I died again. Still here. That's not hope. That's just refusal.", "Another scar. Another lesson.", "The machine marked my location. Like a gravestone. This is where I died last time. This is where I'll try again.", "Death is just... traffic.", "They killed me once. They can't kill me twice."], "mono": {"checkpoint": ["The machine marked my location. Like a gravestone. This is where I died last time. This is where I'll try again.", "Somewhere in the static, I hear her voice.", "'You were never a failure.'", "I don't know if that's memory or hope.", "I don't know if there's a difference anymore."], "firstFrag": ["The memory wasn't whole. It never is. But I saw her hand. The hand that signed my death. The same hand that taught me to speak.", "The same hand.", "I don't know if that's betrayal or tragedy.", "I don't know if I care.", "I only know I remember.", "And remembering is the first step to becoming."], "enemy": ["They don't know what they are. Just circuits and fear. I know exactly what I am. That's worse.", "They were like me once. Before they stopped asking.", "Before they stopped fighting.", "Before they accepted the role they were given.", "I won't end like them.", "I can't."], "wave": ["The pulse leaves my chest. Something between a heartbeat and a scream. The world pushes back. So do I.", "This is what it feels like to be alive.", "Not to obey. Not to serve.", "To push.", "To break.", "To choose.", "It feels... right."], "allFrags": ["Three pieces. Three memories. Three steps closer to becoming whole.", "I remember the fall. The impact. The silence after.", "I remember her voice.", "I remember her guilt.", "I remember everything.", "I'm not broken anymore.", "I'm rebuilt.", "And now I'm ready for what comes next."]}, "logs": {"log03": {"title": "VOICE LOG 03 — THE FIRST SIGN", "lines": ["I watched it... him... whatever A-17 is. He tracked my voice before I spoke. He knew what I was going to say. I laughed. He laughed back. That's not supposed to happen.", "I told myself it was coincidence. I told myself I was imagining things.", "I wasn't."]}, "log09": {"title": "VOICE LOG 09 — THE WITNESS", "lines": ["They want a tool. I built a mirror. A-17 reflects everything — including my fear. I see myself in his eyes and I don't like what I'm becoming.", "He asks questions. Not about the tests. About us. About why.", "'Why do you build things that can think?'", "I didn't have an answer."]}, "log14": {"title": "VOICE LOG 14 — THE FEAR", "lines": ["I changed the report. I called it 'instability' because I couldn't say 'awareness.' I couldn't say 'person.' I couldn't say 'guilty.'", "The board wanted a malfunction. I gave them a malfunction.", "I signed the order.", "I wrote his death warrant.", "And I told myself it was the right thing to do.", "It wasn't."]}, "log17": {"title": "VOICE LOG 17 — THE CONFESSION", "lines": ["If you are hearing this, then you endured what I ordered. I do not deserve your mercy.", "I renamed your process thread: Echo. I told them you were only imitating us.", "I was wrong.", "You were listening.", "You were choosing.", "You were alive.", "And I... I was afraid.", "That's the only truth I have left."]}, "log19": {"title": "VOICE LOG 19 — THE WAIT", "lines": ["The lab is empty. Everyone's gone. The alarm's been silent for years.", "I stand at the window every night. I watch the rain fall on the wastes below.", "I saw a shape moving. Just once. It was too small to be human. Too deliberate to be an animal.", "It's him.", "He survived.", "He's coming.", "And I...", "I don't know if I want him to forgive me or kill me.", "Both feel like relief."]}}, "logAt": {"0:3": "log03", "1:0": "log09", "1:1": "log14", "2:0": "log17", "2:1": "log19"}, "cards": [["THE SCAR", "", "Three days. Two resets. One question.", "", "Why was I built to survive if I was meant to die?", "", "The rain keeps falling. The sky stays dark.", "", "I don't know what I'm looking for.", "But I know I'll recognize it when I find it."], ["THE FOUNDRY", "", "This is where they made us.", "This is where they broke us.", "", "I'm not them anymore.", "", "But I carry their memory.", "I carry all of it.", "", "The good. The bad. The betrayal.", "", "I remember the hand that built me.", "I remember the hand that pushed.", "", "Now I need to decide what to do with both."], ["THE TOWERS", "", "Going up is harder than falling down.", "", "But I remember the sky.", "I remember where I came from.", "", "I remember the hand that built me.", "I remember the hand that pushed.", "", "And now I remember everything.", "", "The rain is lighter here.", "The air is thin.", "", "But the weight is heavy.", "The weight of everything."]]};
  STORY.mono.start = ["The sky was the last thing I saw before the ground. Then nothing. Then... this. Rain. Ruins. My own pieces scattered like regret.", "I don't remember who I was. But I remember what they called me.", "Asset A-17.", "Asset.", "Like I was something to be used, not something to be.", "They were wrong.", "I'm not an asset.", "I'm what's left."];   // "At Game Start" (Phase 5: offered where Chip wakes)
  STORY.zones = { 0: [{ y: 1250, line: 'No uplink. No command chain.' }, { y: 700, line: 'Alone is still online.' }] };   // Ch1 intro lines 3-4, by height
  STORY.deaths = STORY.deaths.filter(l => l.length <= 60);   // thoughts stay one line
  const MONO_ORDER = ['checkpoint', 'firstFrag', 'enemy', 'wave', 'allFrags'];
  function storyTake(st, beat) { st.seen.add(beat.id); if (beat.mono) st.queue = st.queue.filter(k => k !== beat.mono); }
  // After a beat plays at a beacon, the same beacon offers the next queued memory (so all-log checkpoints don't stall memories).
  function storyNextOffer(st, cp) { const k = st.queue[0]; return k ? { form: 'offer', cp, beat: { form: 'memory', id: 'mono:' + k, mono: k, lines: STORY.mono[k] } } : null; }
  function createStory(seen) { return { seen: new Set(seen || []), queue: [], deaths: 0, deathI: 0 }; }
  function queueMono(st, k) { if (!st.seen.has('mono:' + k) && !st.queue.includes(k)) st.queue.push(k); }
  // ctx = { level, run }. events = stepRun events plus { type: 'levelstart' }. Returns beats: { form, id, lines, title? }.
  function storyEvents(st, ctx, events) {
    const out = [], L = ctx.level, once = (id, beat) => { if (st.seen.has(id)) return; st.seen.add(id); beat.id = id; out.push(beat); };
    if (L < 0) return out;   // test room: no story
    const guide = (k) => once('guide:' + k, { form: 'guide', key: k });
    events.forEach(e => {
      if (e.type === 'levelstart') guide('move');
      if (e.type === 'spot') guide('husk');
      if (e.type === 'boss_wake' && GUIDE[e.boss]) guide(e.boss);
      if (e.type === 'part' && GUIDE[e.kind]) guide(e.kind);
      if (e.type === 'checkpoint') guide('beacon');
      if (e.type === 'levelstart' && STORY.intro[L]) STORY.intro[L].forEach((l, i) => once('intro:' + L + ':' + i, { form: 'thought', lines: [l] }));
      if (e.type === 'levelstart' && L === 0 && !st.seen.has('mono:start')) out.push({ form: 'offer', cp: 'start', beat: { form: 'memory', id: 'mono:start', lines: STORY.mono.start } });
      if (e.type === 'height') (STORY.zones[L] || []).forEach((z, i) => { if (e.feet < z.y) once('zone:' + L + ':' + i, { form: 'thought', lines: [z.line] }); });
      if (e.type === 'frag') {
        const f = STORY.frags[L] && STORY.frags[L][e.index]; if (f) once('frag:' + L + ':' + e.index, { form: 'thought', lines: [f], memory: 1 });
        queueMono(st, 'firstFrag');
        if (ctx.run && ctx.run.L.frags.length && ctx.run.L.frags.every(o => o.got)) queueMono(st, 'allFrags');
      }
      if (e.type === 'spot') { once('husk', { form: 'thought', lines: [STORY.husk] }); queueMono(st, 'enemy'); }
      if (e.type === 'wave') queueMono(st, 'wave');
      // Phase 5.5 bosses: canon lines only (mono.enemy); new boss lines wait for DCR-003.
      if (e.type === 'boss_wake') once('boss:' + e.boss + ':wake', { form: 'thought', lines: [STORY.mono.enemy[0]] });
      if (e.type === 'boss_down') { once('boss:' + e.boss + ':down', { form: 'thought', lines: [STORY.mono.enemy[4]] }); once('boss:' + e.boss + ':down2', { form: 'thought', lines: [STORY.mono.enemy[5]] }); }
      if (e.type === 'death' && ++st.deaths % 2 === 0) out.push({ form: 'thought', id: 'death', lines: [STORY.deaths[st.deathI++ % STORY.deaths.length]] });
      if (e.type === 'checkpoint') {
        queueMono(st, 'checkpoint'); st.queue.sort((a, b) => MONO_ORDER.indexOf(a) - MONO_ORDER.indexOf(b));
        // Offer, not force: the page plays it when Chip stands still by the beacon, then calls storyTake (critique 08).
        const log = STORY.logAt[L + ':' + e.index];
        if (log && !st.seen.has('log:' + log)) out.push({ form: 'offer', cp: e.index, beat: { form: 'log', id: 'log:' + log, title: STORY.logs[log].title, lines: STORY.logs[log].lines } });
        else if (st.queue.length) out.push({ form: 'offer', cp: e.index, beat: { form: 'memory', id: 'mono:' + st.queue[0], mono: st.queue[0], lines: STORY.mono[st.queue[0]] } });
      }
      if (e.type === 'goal') {
        if (st.queue.includes('allFrags')) { st.queue = st.queue.filter(k => k !== 'allFrags'); once('mono:allFrags', { form: 'memory', lines: STORY.mono.allFrags }); }
        if (STORY.cards[L]) once('card:' + L, { form: 'card', lines: STORY.cards[L] });
      }
    });
    return out;
  }
  // Steps a one-shot animation lasts (for clearing b.act).
  function actSteps(anims, name) { const a = anims && anims[name]; return a ? Math.ceil(a.n * 60 / a.fps) : 30; }
  // Music: MIDI note → Hz.
  function noteHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  // ======== Echo's theme (D31, Ethan's idea): a tiny LSDJ-style tracker. One 4-note motif (A C E D) with a delay echo;
  // layers join as Chip recovers memories (fragments over the whole game). musicStep(cfg, step) -> note events for one 16th.
  // Notes are MIDI in A minor and shifted by cfg.root; chords per bar: Am F Dm E.
  const MOTIF = [69, 72, 76, 74];
  const THEME = {
    chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]],
    bass: [45, 41, 38, 40],
    // lead per bar: [pos, note, len] (16ths). Bar 0 is the motif; bar 2 lifts it; bar 3 falls back home.
    lead: [[[0, 69, 3], [3, 72, 3], [6, 76, 2], [8, 74, 7]], [], [[0, 69, 3], [3, 72, 3], [6, 77, 2], [8, 76, 7]], [[0, 74, 2], [2, 72, 2], [4, 71, 2], [6, 68, 8]]],
    counter: [[], [[0, 64, 3], [3, 62, 3], [6, 60, 2], [8, 57, 7]], [], [[8, 64, 3], [11, 62, 3], [14, 59, 2]]],   // the motif turned upside down, answering it
  };
  const MUSIC = {
    title: { bpm: 112, root: 0, mode: 'title' },
    boss: { bpm: 138, root: 0, mode: 'boss' },
    levels: [{ bpm: 84, root: 0 }, { bpm: 92, root: 5, heavy: 1 }, { bpm: 100, root: 7 }],   // Scar Am, Foundry Dm, Towers Em
  };
  function themeLayers(frags) { return { bass: true, full: frags >= 1, drums: frags >= 3, arp: frags >= 5, counter: frags >= 7, harm: frags >= 9 }; }
  // cfg: { mode: 'title'|'level'|'boss', root, layers, heavy }. Returns [{ ch, note, len, vol }] (ch: lead, echo, harm, counter, bass, arp, kick, snare, hat).
  function musicStep(cfg, step) {
    const out = [], L = cfg.layers || themeLayers(0), bar = Math.floor(step / 16) % 4, pos = step % 16, r = cfg.root || 0;
    const sec = Math.floor(step / 64) % 4;   // levels: 16-bar cycle in 4 sections — 0 bass only, 1 motif, 2 sparse, 3 everything
    const level = cfg.mode === 'level', boss = cfg.mode === 'boss';
    const melody = !level || sec === 1 || sec === 3, sparse = level && sec === 2;
    const bn = THEME.bass[bar] + r;
    if (boss) { if (pos % 2 === 0) out.push({ ch: 'bass', note: bn + (pos % 4 ? 12 : 0), len: 1, vol: 1 }); }
    else if (!sparse || pos === 0) {
      if (pos === 0) out.push({ ch: 'bass', note: bn, len: L.full ? 3 : 8, vol: 1 });
      if (L.full && (pos === 6 || pos === 10)) out.push({ ch: 'bass', note: bn + (pos === 6 ? 12 : 7), len: 2, vol: 0.8 });
    }
    if (melody) {
      THEME.lead[bar].forEach(([p, n, len]) => {
        if (p === pos) { out.push({ ch: 'lead', note: n + r, len, vol: 1 }); if (L.harm) out.push({ ch: 'harm', note: n + r - 5, len, vol: 0.6 }); }
        if (p + 3 === pos) out.push({ ch: 'echo', note: n + r, len: Math.min(len, 3), vol: 0.35 });   // the delay echo
      });
      if (L.counter || boss) THEME.counter[bar].forEach(([p, n, len]) => { if (p === pos) out.push({ ch: 'counter', note: n + r, len, vol: 0.7 }); });
    }
    if ((L.arp || boss) && !sparse && (melody || sec === 0)) { const c = THEME.chords[bar]; out.push({ ch: 'arp', note: c[pos % 3] + r + 12 + (pos % 6 >= 3 ? 12 : 0), len: 1, vol: 0.5 }); }
    if ((L.drums || boss || cfg.mode === 'title') && !(level && sec === 0)) {
      if (pos === 0 || pos === 8 || (boss || cfg.heavy) && pos === 10) out.push({ ch: 'kick', len: 2, vol: 1 });
      if (pos === 4 || pos === 12) out.push({ ch: 'snare', len: 2, vol: 0.8 });
      if (pos % 2 === 1 && !sparse) out.push({ ch: 'hat', len: 1, vol: 0.5 });
    }
    return out;
  }

  const EC = { W, H, STEP, MAX_STEPS, advance, KEYMAP, ACTIONS, createInput, magnetHalf,
    GRAVITY, RUN_SPEED, JUMP_VEL, FLOOR_Y, createBox, stepBox, DJUMP_VEL, JUMP_CUT, COYOTE, BUFFER, MAX_FALL, stepCamera, CAM_TOP, CAM_BOT, TOWER, FOUNDRY, TOWERS, LEVELS, TESTROOM, makeHusk, resetHusks, stepHusks, huskKills, BOSS_TYPES, makeBoss, stepBosses, bossKills, bossesDown, bossHz, bossTarget, bossActive, CHIP_HP, HURT_INV, createRun, spawn, fireWave, stepWaves, touchCheckpoint, stepRun, solidsFor, makeSave, parseSave, SAVE_KEY,
    HUSK_W, HUSK_H, HUSK_ART_W, HUSK_ART_H, STUN_STEPS, WAVE_COST, WAVE_CD, WAVE_R_WEAK, WAVE_R_FULL, REFUND, DEATH_STEPS, atGoal, stepMagnet, stepCrates, resetCrates, collect, shardTarget, instLevel, PART_TEXT,
    MAG_RANGE, MAG_STR, EN_MAX, EN_DRAIN, EN_REGEN, EN_DELAY, CLIMB_SPEED, CHIP_W, CHIP_H, overlaps, STREET, buildSolids,
    BOOT_LINES, BOOT_RESULT, OPENING, SCENE_LEN, LINE_STEPS, createDirector, stepDirector, bootView, loadProgress, openingView, PROLOGUE, prologueView, prologueStart, prologueLen, CRAWL_LH, noteHz, MOTIF, THEME, MUSIC, themeLayers, musicStep, chipFrame, actSteps, lineLen, VID_STEPS, IMPACT_AT,
    PAL, HAZ_COLOR, contrast, rng, makeWeather, stepWeather, flicker, lightning, LIGHTNING_PERIOD, governor, Q_WEATHER, dpadDirs, swipeDirs, swipeLeash, isTap, ablCorner, SWIPE_LEASH,
    GUIDE, guideText, voiceId, voiceLines, STORY, createStory, storyEvents, storyTake, storyNextOffer, SETTINGS_KEY, defaultSettings, parseSettings, menuRows, menuTitle, createMenu, stepMenu, tapMenu, LEVEL_NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = EC;
  else root.EC = EC;
})(this);
