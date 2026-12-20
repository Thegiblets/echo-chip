// node tests/run.js
const EC = require('../engine.js');
let fail = 0, pass = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
}
function eq(a, b, msg) { if (a !== b) throw new Error((msg || '') + ` expected ${b}, got ${a}`); }
function near(a, b, eps, msg) { if (Math.abs(a - b) > eps) throw new Error((msg || '') + ` expected ~${b}, got ${a}`); }

t('advance: one step of time yields one step', () => {
  const r = EC.advance(0, EC.STEP); eq(r.steps, 1); near(r.acc, 0, 1e-9);
});
t('advance: accumulates partial time', () => {
  let r = EC.advance(0, EC.STEP / 2); eq(r.steps, 0);
  r = EC.advance(r.acc, EC.STEP / 2 + 1e-6); eq(r.steps, 1);
});
t('advance: caps steps and drops excess', () => {
  const r = EC.advance(0, 1); eq(r.steps, EC.MAX_STEPS); eq(r.acc, 0);
});
t('advance: negative dt clamped', () => {
  const r = EC.advance(0, -5); eq(r.steps, 0); eq(r.acc, 0);
});
t('advance: 1 s of 60 Hz frames = 60 steps', () => {
  let acc = 0, n = 0;
  for (let i = 0; i < 60; i++) { const r = EC.advance(acc, 1 / 60); acc = r.acc; n += r.steps; }
  near(n, 60, 1);
});
t('advance: 1 s of 144 Hz frames = 60 steps', () => {
  let acc = 0, n = 0;
  for (let i = 0; i < 144; i++) { const r = EC.advance(acc, 1 / 144); acc = r.acc; n += r.steps; }
  near(n, 60, 1);
});
t('keymap covers spec keys', () => {
  const m = EC.KEYMAP;
  eq(m.ArrowLeft, 'left'); eq(m.KeyA, 'left'); eq(m.ArrowRight, 'right'); eq(m.KeyD, 'right');
  eq(m.Space, 'jump'); eq(m.ArrowUp, 'up'); eq(m.KeyW, 'up'); eq(m.ArrowDown, 'down'); eq(m.KeyS, 'down');
  eq(m.KeyC, 'pull'); eq(m.KeyX, 'push'); eq(m.KeyZ, 'wave');
  eq(m.KeyP, 'pause'); eq(m.Escape, 'pause'); eq(m.KeyR, 'restart');
});
t('input: pressed edge lasts one step', () => {
  const i = EC.createInput();
  i.press('jump'); eq(i.pressed('jump'), true); eq(i.down('jump'), true);
  i.endStep(); eq(i.pressed('jump'), false); eq(i.down('jump'), true);
  i.press('jump'); eq(i.pressed('jump'), false, 'key repeat must not re-trigger');
  i.release('jump'); eq(i.down('jump'), false);
});
t('input: two sources holding same action', () => {
  const i = EC.createInput();
  i.press('left', 'key'); i.press('left', 'touch'); i.release('left', 'key');
  eq(i.down('left'), true); i.release('left', 'touch'); eq(i.down('left'), false);
});
t('input: releaseAll clears everything', () => {
  const i = EC.createInput(); i.press('left'); i.press('pull'); i.releaseAll();
  eq(i.down('left'), false); eq(i.down('pull'), false);
});
t('magnetHalf: top push, bottom pull', () => {
  eq(EC.magnetHalf(10, 0, 100), 'push'); eq(EC.magnetHalf(90, 0, 100), 'pull'); eq(EC.magnetHalf(50, 0, 100), 'pull');
});
t('box: falls to floor and stops', () => {
  const b = EC.createBox(); const i = EC.createInput();
  b.y = 100; for (let k = 0; k < 120; k++) EC.stepBox(b, i);
  eq(b.y + b.h, EC.FLOOR_Y); eq(b.onGround, true); eq(b.vy, 0);
});
t('box: jump leaves ground, lands again', () => {
  const b = EC.createBox(); const i = EC.createInput();
  for (let k = 0; k < 5; k++) EC.stepBox(b, i);
  i.press('jump'); EC.stepBox(b, i); i.endStep(); eq(b.onGround, false);
  for (let k = 0; k < 120; k++) { EC.stepBox(b, i); i.endStep(); }
  eq(b.onGround, true);
});
t('box: runs right at spec speed', () => {
  const b = EC.createBox(); const i = EC.createInput(); const x0 = b.x;
  i.press('right'); for (let k = 0; k < 60; k++) EC.stepBox(b, i);
  near(b.x - x0, EC.RUN_SPEED, 2);
});
t('box: clamped to world', () => {
  const b = EC.createBox(); const i = EC.createInput();
  i.press('left'); for (let k = 0; k < 300; k++) EC.stepBox(b, i); eq(b.x, 0);
});


// ---- Phase 0.6 front end ----
function run(d, n, start) { for (let i = 0; i < n; i++) EC.stepDirector(d, start); }
t('director: waits at power-on until press', () => {
  const d = EC.createDirector(); run(d, 1000, false); eq(d.scene, 'power');
  EC.stepDirector(d, true); eq(d.scene, 'boot');
});
t('director: boot → load → title on timers', () => {
  const d = EC.createDirector(); EC.stepDirector(d, true);
  run(d, EC.SCENE_LEN.boot, false); eq(d.scene, 'load');
  run(d, EC.SCENE_LEN.load, false); eq(d.scene, 'title');
  run(d, 5000, false); eq(d.scene, 'title', 'title holds');
});
t('director: press skips boot to title', () => {
  const d = EC.createDirector(); EC.stepDirector(d, true); run(d, 20, false);
  EC.stepDirector(d, true); eq(d.scene, 'title');
});
t('director: title → opening → game', () => {
  const d = { scene: 'title', t: 0 }; EC.stepDirector(d, true); eq(d.scene, 'opening');
  run(d, EC.SCENE_LEN.opening, false); eq(d.scene, 'game');
});
t('director: opening skippable, ignores press in first 10 steps', () => {
  const d = { scene: 'opening', t: 0 }; EC.stepDirector(d, true); eq(d.scene, 'opening');
  run(d, 10, false); EC.stepDirector(d, true); eq(d.scene, 'game');
});
t('boot: lines reveal over time, all shown by end', () => {
  eq(EC.bootView(0).shown, 1); eq(EC.bootView(EC.SCENE_LEN.boot).shown, EC.BOOT_LINES.length);
});
t('boot: memory lattice reports FRAGMENTED', () => { eq(EC.BOOT_RESULT[6], 'FRAGMENTED'); });
t('load: progress 0 → 1', () => { eq(EC.loadProgress(0), 0); eq(EC.loadProgress(EC.SCENE_LEN.load), 1); });
t('opening: uses STORY_ARC lines verbatim', () => {
  eq(EC.OPENING[0].t, 'SKY LAB // EJECTION PROTOCOL ARMED'); eq(EC.OPENING[7].t, 'Core integrity: 19%');
});
t('opening: typewriter starts empty, finishes done', () => {
  eq(EC.openingView(0).chars, 0); eq(EC.openingView(EC.SCENE_LEN.opening).done, true);
});
t('opening: kick panel lasts exactly one GIF loop (180 steps)', () => {
  const l = EC.OPENING[2]; eq(l.vid, 'kick'); eq(l.t.length * 2 + l.hold, 180);
});
t('opening: panels come before IMPACT', () => {
  const imp = EC.OPENING.findIndex(l => l.impact);
  EC.OPENING.forEach((l, i) => { if (l.vid && l.vid !== 'fall' && i > imp) throw new Error('panel after impact'); });
});
// ---- Chip sprite ----
global.window = {}; require('../assets/chip.js'); const CHIP = window.EC_CHIP;
function fakeIn(held) { return { down: a => held.includes(a) }; }
t('chip sheet has all animations', () => {
  ['idle','run','jump','magnet','wave','hurt','down'].forEach(n => { if (!CHIP.anims[n]) throw new Error(n); });
});
t('chipFrame: idle on ground, run when moving', () => {
  const b = EC.createBox(); eq(EC.chipFrame(b, fakeIn([]), CHIP.anims, 0).name, 'idle');
  b.vx = 120; eq(EC.chipFrame(b, fakeIn([]), CHIP.anims, 0).name, 'run');
});
t('chipFrame: jump rising = air frame, falling = land frame', () => {
  const b = EC.createBox(); b.onGround = false; b.vy = -100;
  eq(EC.chipFrame(b, fakeIn([]), CHIP.anims, 0).index, CHIP.anims.jump.start + 1);
  b.vy = 100; eq(EC.chipFrame(b, fakeIn([]), CHIP.anims, 0).index, CHIP.anims.jump.start + 2);
});
t('chipFrame: magnet beats wave beats movement', () => {
  const b = EC.createBox(); b.vx = 120; b.mag = { kind: 'anchor' };
  eq(EC.chipFrame(b, fakeIn(['pull','wave']), CHIP.anims, 0).name, 'magnet');
  b.mag = null; eq(EC.chipFrame(b, fakeIn(['pull']), CHIP.anims, 0).name, 'run', 'no magnet pose without a target');
  eq(EC.chipFrame(b, fakeIn(['wave']), CHIP.anims, 0).name, 'wave');
});
t('chipFrame: idle loops through its frames', () => {
  const b = EC.createBox(), seen = new Set();
  for (let t = 0; t < 120; t++) seen.add(EC.chipFrame(b, fakeIn([]), CHIP.anims, t).index);
  eq(seen.size, CHIP.anims.idle.n);
});
t('box: facing follows last direction', () => {
  const b = EC.createBox(), i = EC.createInput(); i.press('left'); EC.stepBox(b, i); eq(b.facing, -1);
  i.release('left'); EC.stepBox(b, i); eq(b.facing, -1);
});
t('openingView: local step resets at each line (impact flash)', () => {
  let t0 = 0; for (let i = 0; i < 4; i++) t0 += EC.OPENING[i].t.length * 2 + (EC.OPENING[i].hold || 70);
  const v = EC.openingView(t0); eq(v.i, 4); eq(v.local, 0);
});
t('opening video: fall lines fill exactly the fall clip', () => {
  eq(EC.OPENING.filter(l => l.vid === 'fall').reduce((n, l) => n + EC.lineLen(l), 0), EC.VID_STEPS);
});
t('opening video: IMPACT line starts on the video impact frame', () => {
  let n = 0; for (const l of EC.OPENING.filter(l => l.vid === 'fall')) { if (l.impact) break; n += EC.lineLen(l); }
  eq(n, EC.IMPACT_AT);
});
// ---- Solid props ----
const WALL = { x: 100, y: EC.FLOOR_Y - 35, w: 50, h: 35 };
function runBox(b, held, n, solids) { const i = EC.createInput(); held.forEach(a => i.press(a)); for (let k = 0; k < n; k++) { EC.stepBox(b, i, solids); i.endStep(); } return i; }
t('solids: walking right stops at a prop', () => {
  const b = EC.createBox(); runBox(b, ['right'], 120, [WALL]); eq(b.x, WALL.x - b.w);
});
t('solids: walking left stops at a prop', () => {
  const b = EC.createBox(); b.x = 200; runBox(b, ['left'], 120, [WALL]); eq(b.x, WALL.x + WALL.w);
});
t('solids: land on top and stand there', () => {
  const b = EC.createBox(); b.x = 110; b.y = WALL.y - 60; b.onGround = false; runBox(b, [], 90, [WALL]);
  eq(b.y, WALL.y - b.h); eq(b.onGround, true);
});
t('solids: walk off the top edge and fall to the floor', () => {
  const b = EC.createBox(); b.x = 140; b.y = WALL.y - b.h; runBox(b, ['right'], 90, [WALL]);
  eq(b.y, EC.FLOOR_Y - b.h); eq(b.onGround, true);
});
t('solids: jump onto a 35 px prop from the floor', () => {
  const b = EC.createBox(); b.x = 60; const i = EC.createInput(); i.press('right');
  for (let k = 0; k < 120; k++) { if (k === 10) i.press('jump'); EC.stepBox(b, i, [WALL]); i.endStep(); if (k === 40) i.release('jump'); if (b.onGround && b.y < EC.FLOOR_Y - b.h) break; }
  eq(b.y, WALL.y - b.h, 'standing on top');
});
t('solids: head bump under a ledge stops upward motion', () => {
  const ledge = { x: 0, y: EC.FLOOR_Y - 50, w: 200, h: 8 }, b = EC.createBox(); const i = EC.createInput();
  i.press('jump'); EC.stepBox(b, i, [ledge]); i.endStep();
  for (let k = 0; k < 10; k++) { EC.stepBox(b, i, [ledge]); i.endStep(); }
  if (b.y < ledge.y + ledge.h - 0.001) throw new Error('head went into ledge: y=' + b.y);
});
t('street: every layout prop becomes a solid resting on the floor', () => {
  global.window = global.window || {}; require('../assets/props.js');
  const sol = EC.buildSolids(EC.STREET, window.EC_PROPS); eq(sol.length, EC.STREET.length);
  sol.forEach(r => eq(r.y + r.h, EC.FLOOR_Y));
});
// ---- Phase 1: jumps, platforms, camera ----
function sim(b, script, n, solids, level) { // script(k, input) presses/releases per step
  const i = EC.createInput(); let apex = b.y;
  for (let k = 0; k < n; k++) { script(k, i); EC.stepBox(b, i, solids || [], level); i.endStep(); apex = Math.min(apex, b.y); }
  return apex;
}
const FLAT = { w: 560, h: 840, floor: 832, plats: [] };
t('jump: full jump apex ~66 px', () => {
  const b = EC.createBox(FLAT), y0 = b.y;
  near(y0 - sim(b, (k, i) => { if (k === 0) i.press('jump'); }, 90, [], FLAT), 66, 3);
});
t('jump: tap gives a short hop (variable height)', () => {
  const b = EC.createBox(FLAT), y0 = b.y;
  const h = y0 - sim(b, (k, i) => { if (k === 0) i.press('jump'); if (k === 2) i.release('jump'); }, 90, [], FLAT);
  if (h > 30) throw new Error('hop too high: ' + h);
});
t('double jump: reaches ~118 px at apex, only once', () => {
  const b = EC.createBox(FLAT), y0 = b.y;
  const h = y0 - sim(b, (k, i) => {
    if (k === 0 || k === 20 || k === 40) i.press('jump'); if (k === 19 || k === 39) i.release('jump');
  }, 150, [], FLAT);
  near(h, 118, 6); eq(b.onGround, true);
});
t('coyote: ground jump still works on the 6th airborne step', () => {
  const lv = { w: 560, h: 840, floor: 832, plats: [{ x: 0, y: 700, w: 100 }] };
  const b = EC.createBox(lv); b.x = 80; b.y = 700 - b.h;
  let left = -1;
  sim(b, (k, i) => { i.press('right'); if (left < 0 && !b.onGround) left = k; if (left >= 0 && k === left + 5) i.press('jump'); }, 20, [], lv);
  if (b.jumps !== 1) throw new Error('coyote jump not used as ground jump, jumps=' + b.jumps);
  const c = EC.createBox(lv); c.x = 80; c.y = 700 - c.h; let l2 = -1;
  sim(c, (k, i) => { i.press('right'); if (l2 < 0 && !c.onGround) l2 = k; if (l2 >= 0 && k === l2 + 7) i.press('jump'); }, 20, [], lv);
  eq(c.jumps, 2, 'after the window it is the air (double) jump');
});
t('buffer: press within 6 steps of being able to jump still fires', () => {
  function run(pressAt) { // falling with double jump spent; returns [landStep, jumped]
    const b = EC.createBox(FLAT); b.onGround = false; b.jumps = 2; b.vy = 300; b.y = FLAT.floor - b.h - 40;
    let land = -1, jumped = false;
    sim(b, (k, i) => { if (k === pressAt) i.press('jump'); if (land >= 0 && b.vy < 0) jumped = true; if (land < 0 && b.onGround) land = k - 1; }, 40, [], FLAT);
    return [land, jumped];
  }
  const L = run(-1)[0], firstJumpable = L + 1;
  eq(run(firstJumpable - (EC.BUFFER - 1))[1], true, 'pressed inside window');
  eq(run(firstJumpable - EC.BUFFER)[1], false, 'pressed too early');
});
t('one-way: jump up through a platform and land on it', () => {
  const lv = { w: 560, h: 840, floor: 832, plats: [{ x: 0, y: 780, w: 200 }] };
  const b = EC.createBox(lv); b.x = 50;
  sim(b, (k, i) => { if (k === 0) i.press('jump'); }, 120, [], lv);
  eq(b.y, 780 - b.h); eq(b.onGround, true);
});
t('one-way: hold down to drop through', () => {
  const lv = { w: 560, h: 840, floor: 832, plats: [{ x: 0, y: 780, w: 200 }] };
  const b = EC.createBox(lv); b.x = 50; b.y = 780 - b.h;
  sim(b, (k, i) => i.press('down'), 60, [], lv); eq(b.y, lv.floor - b.h);
});
t('no tunnelling: max fall onto a platform lands every time', () => {
  for (let off = 0; off < 14; off++) {
    const lv = { w: 560, h: 2000, floor: 1990, plats: [{ x: 0, y: 1000 + off, w: 200 }] };
    const b = EC.createBox(lv); b.x = 50; b.y = 200; b.onGround = false; b.vy = EC.MAX_FALL;
    sim(b, () => {}, 200, [], lv); eq(b.y, 1000 + off - b.h, 'offset ' + off);
  }
});
t('camera: keeps Chip in the deadzone while climbing, clamped to level', () => {
  const b = EC.createBox(EC.TOWER); let cam = EC.TOWER.h - EC.H;
  for (let y = b.y; y > 0; y -= 7) {
    b.y = y; cam = EC.stepCamera(cam, b, EC.TOWER); const cy = b.y + b.h / 2 - cam;
    if (cam > 0 && cam < EC.TOWER.h - EC.H && (cy < EC.CAM_TOP - 0.01 || cy > EC.CAM_BOT + 0.01)) throw new Error('out of deadzone ' + cy);
    if (cam < 0 || cam > EC.TOWER.h - EC.H) throw new Error('cam out of level');
  }
  eq(cam, 0);
});
// ---- Ladders ----
const LAD = { w: 560, h: 840, floor: 832, plats: [], ladders: [{ x: 100, w: 20, y0: 700, y1: 832 }] };
t('ladder: hold up to climb to the top and stand there', () => {
  const b = EC.createBox(LAD); b.x = 103;
  sim(b, (k, i) => i.press('up'), 200, [], LAD);
  eq(b.y, 700 - b.h); eq(b.onGround, true); eq(b.climb, null);
});
t('ladder: up away from a ladder still jumps', () => {
  const b = EC.createBox(LAD); b.x = 300; sim(b, (k, i) => { if (k === 0) i.press('up'); }, 3, [], LAD);
  if (b.vy >= 0) throw new Error('no jump');
});
t('ladder: jump lets go mid-climb', () => {
  const b = EC.createBox(LAD); b.x = 103;
  sim(b, (k, i) => { if (k < 30) i.press('up'); else i.release('up'); if (k === 31) i.press('jump'); }, 33, [], LAD);
  eq(b.climb, null); if (b.vy >= 0) throw new Error('no jump off');
});
t('ladder: down from the top climbs back down', () => {
  const b = EC.createBox(LAD); b.x = 103; b.y = 700 - b.h;
  sim(b, (k, i) => i.press('down'), 200, [], LAD); eq(b.y, LAD.floor - b.h);
});
t('chipFrame: climbing shows the climb pose', () => {
  const b = EC.createBox(); b.climb = {}; eq(EC.chipFrame(b, fakeIn([]), CHIP.anims, 0).name, 'climb');
});
t('goal: standing on the goal platform is detected', () => {
  const L = EC.FOUNDRY, g = L.plats.find(p => p.goal), b = EC.createBox(L);
  b.x = g.x + 5; b.y = g.y - b.h; b.onGround = true; eq(EC.atGoal(b, L), true);
  b.y -= 20; b.onGround = false; eq(EC.atGoal(b, L), false);
});
// Reachability: from the start, can Chip get to the goal? Jump edge: up <= 110 px with horizontal gap <= 100;
// drop edge: any lower platform with horizontal gap <= 100; ladder: from anything that touches its column within jump reach.
function reachable(L) {
  const nodes = L.plats.map(p => ({ x0: p.x, x1: p.x + p.w, y: p.y, goal: p.goal }));
  (L.ladders || []).forEach(l => nodes.push({ x0: l.x, x1: l.x + l.w, y: l.y0, ladder: l }));
  const start = nodes.find(n => n.y === (L.start.y || L.floor) && L.start.x >= n.x0 - 1 && L.start.x <= n.x1) || { x0: 0, x1: L.w, y: L.floor };
  const gap = (a, b) => Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));
  const seen = new Set([start]), q = [start];
  while (q.length) {
    const a = q.shift();
    for (const n of nodes) {
      if (seen.has(n)) continue;
      let ok = false;
      if (n.ladder) ok = gap(a, n) <= 40 && a.y >= n.ladder.y0 && a.y - 148 <= n.ladder.y1; // can grab the ladder
      else ok = gap(a, n) <= 100 && (n.y >= a.y || a.y - n.y <= 110);
      if (a.ladder && !ok) ok = gap(a, n) <= 40 && Math.abs(n.y - a.y) <= 2;     // ladder top onto adjacent ledge
      if (ok) { seen.add(n); q.push(n); }
    }
  }
  return [...seen].some(n => n.goal);
}
EC.LEVELS.forEach(L => t('level ' + L.name + ': goal reachable from start', () => { eq(reachable(L), true); }));
t('levels: every level has one goal, a background and a name', () => {
  EC.LEVELS.forEach(L => { eq(L.plats.filter(p => p.goal).length, 1, L.name); if (!L.bg || !L.name) throw new Error('missing bg/name'); });
});
// ---- Phase 2: Servo Arm, energy, crates, pickups, test room ----
function servoBox(L) { const b = EC.createBox(L); b.abil.servo = true; return b; }
const OPEN = { w: 560, h: 600, floor: 580, plats: [], anchors: [{ x: 300, y: 450 }] };
function steps(n, b, held, L, solids) { const i = EC.createInput(); held.forEach(a => i.press(a)); for (let k = 0; k < n; k++) { if (L.crates) EC.stepCrates(L, solids || []); EC.stepBox(b, i, (solids || []).concat(L.crates || []), L); i.endStep(); } }
t('energy: 1 s magnetised drains to 74', () => {
  const b = servoBox(OPEN); b.x = 250; steps(60, b, ['pull'], OPEN); near(b.energy, 74, 0.5);
});
t('energy: regen waits 0.6 s, then 13/s', () => {
  const b = servoBox(OPEN); b.x = 250; steps(60, b, ['pull'], OPEN); const e = b.energy;
  steps(36, b, [], OPEN); near(b.energy, e, 0.01, 'no regen during delay');
  steps(60, b, [], OPEN); near(b.energy, e + 13, 0.5);
});
t('energy: empty stops the magnet', () => {
  const b = servoBox(OPEN); b.x = 250; b.energy = 0.4; steps(1, b, ['pull'], OPEN); eq(b.mag, null);
});
t('servo: pull moves Chip toward the anchor, push away', () => {
  const a = EC.createBox(OPEN); a.abil.servo = true; a.x = 200; steps(20, a, ['pull'], OPEN);
  const d0 = Math.hypot(300 - 207, 450 - (OPEN.floor - 15)), d1 = Math.hypot(300 - (a.x + 7), 450 - (a.y + 15));
  if (!(d1 < d0 - 10)) throw new Error('pull did not close distance ' + d0 + ' -> ' + d1);
  const b = servoBox(OPEN); b.x = 240; steps(20, b, ['push'], OPEN);
  if (!(b.x < 240 - 5)) throw new Error('push did not move away, x=' + b.x);
});
t('servo: out of range does nothing; no Servo Arm does nothing', () => {
  const far = servoBox(OPEN); far.x = 20; steps(10, far, ['pull'], OPEN); eq(far.mag, null); eq(far.energy, EC.EN_MAX);
  const no = EC.createBox(OPEN); no.x = 250; steps(10, no, ['pull'], OPEN); eq(no.mag, null); eq(no.x, 250);
});
t('crate: pulled toward Chip, and Chip can stand on it', () => {
  const L = EC.instLevel({ w: 560, h: 300, floor: 280, plats: [], crates: [{ x: 200, y: 256 }] });
  const b = servoBox(L); b.x = 60; steps(40, b, ['pull'], L);
  if (!(L.crates[0].x < 200 - 20)) throw new Error('crate did not move, x=' + L.crates[0].x);
  const c = L.crates[0]; c.vx = 0; const s2 = EC.createBox(L); s2.x = c.x + 5; s2.y = c.y - 60; s2.onGround = false;
  steps(60, s2, [], L); eq(s2.y, c.y - s2.h, 'standing on crate');
});
t('pickups: part grants ability once, fragment counts once', () => {
  const L = EC.instLevel(EC.TESTROOM), b = EC.createBox(L);
  b.x = 113; let ev = EC.collect(b, L); eq(ev.length, 1); eq(ev[0].kind, 'servo'); eq(b.abil.servo, true);
  eq(EC.collect(b, L).length, 0, 'second touch');
  b.x = 293; ev = EC.collect(b, L); eq(ev[0].type, 'frag'); eq(L.frags[0].got, true);
});
t('shard sense: points at the nearest uncollected fragment', () => {
  const L = EC.instLevel(EC.TESTROOM), b = EC.createBox(L);
  eq(EC.shardTarget(b, L), null, 'no ability');
  b.abil.shard = true; eq(EC.shardTarget(b, L), L.frags[0]);
  L.frags[0].got = true; eq(EC.shardTarget(b, L), L.frags[1]);
  L.frags[1].got = true; eq(EC.shardTarget(b, L), null);
});
// Scripted run: walk right, jump under the anchor, hold pull until above the ledge, release and land.
function testRoomRun(servo) {
  const L = EC.instLevel(EC.TESTROOM), b = EC.createBox(L), i = EC.createInput(), g = L.plats[0];
  b.abil.servo = servo;
  for (let k = 0; k < 600; k++) {
    i.releaseAll();
    if (b.x < 420) i.press('right');
    if ((b.x > 380 || (b.x > 160 && b.x < 230)) && k % 40 < 15) i.press('jump');   // hold for full height
    if (b.x > 380 && b.y + b.h > g.y - 4) i.press('pull');     // pull until feet clear the ledge
    EC.stepCrates(L, []); EC.stepBox(b, i, L.crates, L); i.endStep();
    if (EC.atGoal(b, L)) return true;
  }
  return false;
}
t('critique 04: grabbing a ladder clears the magnet', () => {
  const L = { w: 560, h: 600, floor: 580, plats: [], anchors: [{ x: 110, y: 450 }], ladders: [{ x: 100, w: 20, y0: 450, y1: 580 }] };
  const b = servoBox(L); b.x = 103; steps(5, b, ['pull'], L); const i = EC.createInput(); i.press('up'); EC.stepBox(b, i, [], L);
  eq(b.mag, null); eq(b.ext, 0); if (!b.climb) throw new Error('not climbing');
});
t('critique 04: releasing a pull mid-air keeps upward speed (no jump cut)', () => {
  const b = servoBox(OPEN); b.x = 286; const i = EC.createInput();
  i.press('jump'); EC.stepBox(b, i, [], OPEN); i.endStep(); i.release('jump'); i.press('pull');
  for (let k = 0; k < 6; k++) { EC.stepBox(b, i, [], OPEN); i.endStep(); }
  i.release('pull'); const vy = b.vy; EC.stepBox(b, i, [], OPEN);
  if (b.vy > vy + EC.GRAVITY / 60 + 1) throw new Error('cut applied: ' + vy + ' -> ' + b.vy);   // only one step of gravity allowed
});
t('critique 04: a crate cannot be pulled up against gravity (no crate elevator)', () => {
  const L = EC.instLevel({ w: 560, h: 600, floor: 580, plats: [], crates: [{ x: 200, y: 556 }] });
  const b = servoBox(L); b.x = 205; b.y = 420; b.onGround = false; const i = EC.createInput(); i.press('pull');
  for (let k = 0; k < 30; k++) { b.y = 420; b.vy = 0; EC.stepMagnet(b, i, L); EC.stepCrates(L, []); i.endStep(); }
  eq(L.crates[0].y, 556, 'crate stays on the floor');
});
t('critique 04: resetCrates puts crates back', () => {
  const L = EC.instLevel(EC.TESTROOM); L.crates[0].x = 400; L.crates[0].vx = 50; EC.resetCrates(L);
  eq(L.crates[0].x, 200); eq(L.crates[0].vx, 0);
});
t('test room: scripted run WITH Servo Arm reaches the goal', () => { eq(testRoomRun(true), true); });
t('test room: same script WITHOUT Servo Arm fails', () => { eq(testRoomRun(false), false); });
t('test room: goal unreachable by jumping (reachability graph)', () => {
  eq(reachable(Object.assign({}, EC.TESTROOM, { plats: EC.TESTROOM.plats })), false);
});
t('noteHz: A4 = 440, A5 = 880', () => { near(EC.noteHz(69), 440, 1e-9); near(EC.noteHz(81), 880, 1e-9); });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
