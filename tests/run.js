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
t('prologue: crawl then 3 cut scenes, ends in the opening (D29)', () => {
  eq(EC.PROLOGUE.length, 4); eq(!!EC.PROLOGUE[0].crawl, true);
  const d = { scene: 'prologue', t: 0 }; for (let n = 0; n < EC.SCENE_LEN.prologue + 2 && d.scene === 'prologue'; n++) EC.stepDirector(d, false); eq(d.scene, 'opening');
  eq(EC.SCENE_LEN.prologue / 60 < 75, true, 'under 75 s');
});
t('prologue: the crawl starts on screen and stops with the last line readable, for the narration (playtest)', () => {
  const L = EC.PROLOGUE[0].lines, y = (i, t) => 300 + 20 + i * EC.CRAWL_LH - EC.prologueView(t).scroll;
  eq(y(0, 0) < 300, true, 'first line visible at once'); const end = EC.prologueLen(EC.PROLOGUE[0]) - 1;
  eq(y(L.length - 1, end) > 120 && y(L.length - 1, end) < 220, true, 'last line mid-screen at the end'); eq(end / 60 > 44, true, 'longer than the 45 s take, with hold');
});
t('prologue: a press skips one beat, the last press goes to the opening', () => {
  const d = { scene: 'prologue', t: 20 }; EC.stepDirector(d, true); eq(d.scene, 'prologue'); eq(EC.prologueView(d.t).i, 1);
  d.t = EC.prologueStart(3) + 20; EC.stepDirector(d, true); eq(d.scene, 'opening');
});
t('prologue: every line is verbatim canon (README_STORY)', () => {
  const canon = require('fs').readFileSync(__dirname + '/../lore/README_STORY.md', 'utf8').replace(/\s+/g, ' ');
  EC.PROLOGUE.forEach(b => { const txt = b.lines.filter(Boolean).join(' ').replace(/\s+/g, ' ');
    txt.split(/(?<=[.:])\s/).forEach(sent => { if (!canon.includes(sent.trim())) throw new Error('not canon: ' + sent); }); });
});
t('voice: ids are stable, speaker-prefixed and unique (D30)', () => {
  eq(EC.voiceId('chip', 'Continue.'), EC.voiceId('chip', 'Continue.')); eq(EC.voiceId('chip', 'a') !== EC.voiceId('voss', 'a'), true); eq(EC.voiceId('voss', 'x').startsWith('voss-'), true);
  const L = EC.voiceLines(); eq(new Set(L.map(l => l.id)).size, L.length);
});
t('voice: prologue is the narrator, logs are Voss, thoughts and cards are Chip; system lines are silent', () => {
  const L = EC.voiceLines(), by = w => L.filter(l => l.where.startsWith(w)).map(l => l.speaker);
  eq(by('prologue').every(s => s === 'narrator'), true); eq(by('prologue').length, 4);
  eq(L.filter(l => l.where.startsWith('VOICE LOG')).every(l => l.speaker === 'voss'), true); eq(by('chapter card').every(s => s === 'chip'), true);
  eq(L.some(l => l.text.includes('EJECTION PROTOCOL')), false); eq(EC.defaultSettings().vo, 8);
});
// ---- D31: Echo's theme ----
const notesOf = (cfg, from, to, ch) => { const n = []; for (let k = from; k < to; k++) EC.musicStep(cfg, k).forEach(e => { if (!ch || e.ch === ch) n.push(e.note); }); return n; };
t('music: the title opens on the 4-note motif, each note echoed', () => {
  const cfg = { mode: 'title', root: 0, layers: EC.themeLayers(0) }; eq(notesOf(cfg, 0, 16, 'lead').slice(0, 4).join(), EC.MOTIF.join()); eq(notesOf(cfg, 0, 16, 'echo').length, 4);
});
t('music: layers join as memories return (0, 3, 5, 7, 9 fragments)', () => {
  const chans = f => new Set([].concat(...Array.from({ length: 256 }, (_, k) => EC.musicStep({ mode: 'level', root: 0, layers: EC.themeLayers(f) }, k).map(e => e.ch))));
  eq(chans(0).has('kick'), false); eq(chans(3).has('kick'), true); eq(chans(3).has('arp'), false); eq(chans(5).has('arp'), true);
  eq(chans(5).has('counter'), false); eq(chans(7).has('counter'), true); eq(chans(7).has('harm'), false); eq(chans(9).has('harm'), true);
});
t('music: in a level the melody comes and goes (16-bar cycle)', () => {
  const cfg = { mode: 'level', root: 0, layers: EC.themeLayers(9) };
  eq(notesOf(cfg, 0, 64, 'lead').length, 0, 'opening bars: bass only'); eq(notesOf(cfg, 64, 128, 'lead').length > 0, true); eq(notesOf(cfg, 128, 192, 'lead').length, 0, 'sparse');
});
t('music: each level has its own key; the boss is fast with drums and arps', () => {
  eq(EC.MUSIC.levels.length, 3); eq(new Set(EC.MUSIC.levels.map(l => l.root)).size, 3);
  const f = notesOf({ mode: 'level', root: EC.MUSIC.levels[1].root, layers: EC.themeLayers(0) }, 64, 65, 'lead')[0]; eq(f, 69 + 5);
  eq(EC.MUSIC.boss.bpm > 130, true); const b = EC.musicStep({ mode: 'boss', root: 0, layers: EC.themeLayers(0) }, 0).map(e => e.ch); eq(b.includes('kick') && b.includes('arp'), true);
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
// ---- Chip sheet 2: climb, fight, crouch, power ----
require('../assets/chip2.js'); const CHIP2 = window.EC_CHIP2;
const ALL = Object.assign({}, CHIP.anims, CHIP2.anims);
t('chip2 sheet has climb, fight, crouch, power', () => { ['climb','fight','crouch','power'].forEach(n => { if (!CHIP2.anims[n]) throw new Error(n); }); });
t('chipFrame: ladder uses the climb animation when it exists', () => {
  const b = EC.createBox(); b.climb = {}; b.vy = -80; eq(EC.chipFrame(b, fakeIn([]), ALL, 0).name, 'climb');
  eq(EC.chipFrame(b, fakeIn([]), ALL, 0).index, CHIP2.anims.climb.start);
});
t('chipFrame: hold down on the ground = crouch', () => {
  const b = EC.createBox(); eq(EC.chipFrame(b, fakeIn(['down']), ALL, 0).name, 'crouch');
});
t('part pickup plays the power-up animation', () => {
  const r = EC.createRun(EC.TESTROOM); r.L.husks.length = 0; r.b.x = 113;
  EC.stepRun(r, EC.createInput(), []); eq(r.b.act && r.b.act.name, 'power');
});
t('goal: standing on the goal platform is detected', () => {
  const L = EC.FOUNDRY, g = L.plats.find(p => p.goal), b = EC.createBox(L);
  b.x = g.x + 5; b.y = g.y - b.h; b.onGround = true; eq(EC.atGoal(b, L), true);
  b.y -= 20; b.onGround = false; eq(EC.atGoal(b, L), false);
});
// Reachability: from the start, can Chip get to the goal? Jump edge: up <= 110 px with horizontal gap <= 100;
// drop edge: any lower platform with horizontal gap <= 100; ladder: from anything that touches its column within jump reach.
function reachable(L, servo) {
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
      if (servo && !ok) ok = (L.anchors || []).some(an => Math.hypot(Math.max(a.x0 - an.x, 0, an.x - a.x1), Math.max(0, a.y - 66 - an.y)) <= EC.MAG_RANGE   // jump, pull up to a node,
        && n.y < a.y && n.y >= an.y - 30 && gap(n, { x0: an.x - 100, x1: an.x + 100 }) === 0);                                                // then drift onto a ledge near it
      if (ok) { seen.add(n); q.push(n); }
    }
  }
  return [...seen].some(n => n.goal);
}
EC.LEVELS.forEach(L => t('level ' + L.name + ': goal reachable from start', () => { eq(reachable(L, true), true); }));
t('Phase 5: The Scar cannot be climbed without the Servo Arm (graph)', () => { eq(reachable(EC.TOWER, false), false); });
function scarGateRun(servo) {   // from the y 490 ledge: jump, pull to the node, drift left onto the y 322 roof
  const L = EC.instLevel(EC.TOWER), b = EC.createBox(L), i = EC.createInput(); b.abil.servo = servo;
  b.x = 440; b.y = 490 - b.h; b.onGround = true;
  for (let k = 0; k < 400; k++) { i.releaseAll(); if (b.y + b.h > 318) i.press('pull'); if (k > 20 && b.y + b.h < 330) i.press('left');   // critique 09: no jump needed, the node is in range from a standstill
    EC.stepBox(b, i, [], L); i.endStep(); if (b.onGround && Math.abs(b.y + b.h - 322) < 0.5) return true; }
  return false;
}
t('Phase 5: Scar servo gate: pulling to the node reaches the roof', () => { eq(scarGateRun(true), true); });
t('Phase 5: Scar servo gate: same moves without the Servo Arm fail', () => { eq(scarGateRun(false), false); });
t('R3: boot shows the buffer overflow line', () => { eq(EC.BOOT_RESULT[7], '99.4% // OVERFLOW IMMINENT'); eq(EC.BOOT_LINES[6].trim().startsWith('MEMORY'), true); eq(EC.BOOT_LINES.length*EC.LINE_STEPS < EC.SCENE_LEN.boot, true); });
t('N9: Scar has the Aethelburg sign', () => { eq(EC.TOWER.sign.a, 'WELCOME TO AETHELBURG'); eq(EC.TOWER.sign.b, 'THE SKY LIES'); });
// ---- Phase 5.5: bosses ----
const PRIME_L = Object.assign({}, EC.TOWER, { bosses: [{ type: 'prime', x: 270, y: 238 }] });   // Husk Prime kept for a later level (D28)
function primeRun() { return EC.createRun(PRIME_L, { cp: 3, abil: { shard: true, servo: true } }); }
function bossOf(run) { return run.L.bosses[0]; }
// Bot: jump twice over the charge, walk up and pulse while it is open.
function primeFight(maxSteps, dodge) {
  const run = primeRun(), i = EC.createInput(), evs = []; let jumpT = 0;
  for (let k = 0; k < maxSteps; k++) {
    i.releaseAll(); const b = run.b, kb = bossOf(run), d = (kb.x + kb.w / 2) - (b.x + b.w / 2);
    if (kb.state === 'sleep' || kb.state === 'roar' || kb.state === 'walk') { if (Math.abs(d) < 70) i.press(d > 0 ? 'left' : 'right'); }
    if (dodge && kb.state === 'charge' && Math.abs(d) < 90 && b.onGround && !jumpT) { i.press('jump'); jumpT = 1; }
    else if (jumpT) { jumpT++; if (jumpT !== 14) i.press('jump'); if (jumpT > 60 || (b.onGround && jumpT > 4)) jumpT = 0; }   // hold, re-press for the double jump
    if (kb.state === 'open' || kb.state === 'hurt') { if (Math.abs(d) > 30) i.press(d > 0 ? 'right' : 'left'); else if (kb.state === 'open') i.press('wave'); }
    const ev = EC.stepRun(run, i, []); i.endStep(); evs.push(...ev);
    if (kb.state === 'down') return { run, evs, won: true };
  }
  return { run, evs, won: false };
}
t('boss: Husk Prime sleeps until Chip stands on its roof, then wakes', () => {
  const run = primeRun(), i = EC.createInput(); const ev = EC.stepRun(run, i, []);
  eq(bossOf(run).state, 'roar'); eq(ev.some(e => e.type === 'boss_wake'), true);
});
t('boss: a wave only hurts it while open', () => {
  const run = primeRun(), k = bossOf(run); k.state = 'walk';
  const w = { x: k.x, y: k.y, r: 40, hit: [], refund: 0 }; run.waves = [w]; const ev = []; EC.stepWaves(run, ev);
  eq(k.hp, 3); eq(ev.some(e => e.type === 'boss_block'), true);
  k.state = 'open'; run.waves = [{ x: k.x, y: k.y, r: 40, hit: [], refund: 0, max: 60 }]; const ev2 = []; EC.stepWaves(run, ev2);
  eq(k.hp, 2); eq(k.state, 'hurt');
});
t('boss: three hits put it down', () => {
  const run = primeRun(), k = bossOf(run), ev = [];
  for (let n = 0; n < 3; n++) { k.state = 'open'; run.waves = [{ x: k.x, y: k.y, r: 40, hit: [], refund: 0, max: 60 }]; EC.stepWaves(run, ev); }
  eq(k.hp, 0); eq(ev.filter(e => e.type === 'boss_down').length, 1);
});
t('boss: the Scar goal is locked until Husk Prime is down', () => {
  const run = primeRun(), b = run.b, goal = run.L.plats.find(p => p.goal);
  b.x = goal.x + 10; b.y = goal.y - b.h; b.onGround = true;
  eq(EC.atGoal(b, run.L), false); bossOf(run).state = 'down'; bossOf(run).hp = 0; eq(EC.atGoal(b, run.L), true);
});
t('boss: dying resets a live boss, a downed boss stays down', () => {
  const run = primeRun(), k = bossOf(run); k.hp = 1; k.state = 'charge'; k.x = k.x0; EC.spawn(run);
  eq(k.hp, 3); eq(k.state, 'sleep'); k.state = 'down'; k.hp = 0; EC.spawn(run); eq(k.state, 'down');
});
t('boss: PUSH jams a charge into open (critique 10)', () => {
  const run = primeRun(), k = bossOf(run), i = EC.createInput(); k.state = 'charge'; k.t = 0; k.dir = -1; k.x = run.b.x + 60;
  i.press('push'); EC.stepRun(run, i, []); eq(k.state, 'open');
});
t('boss: charge starting at the wall it faces away from still runs (critique 10)', () => {
  const run = primeRun(), k = bossOf(run); k.state = 'charge'; k.t = 0; k.x = k.x1; k.dir = -1; EC.stepBosses(run.L, { x: 0, y: 0, w: 1, h: 1, onGround: false }, []);
  eq(k.state, 'charge');
});
t('boss: walk is harmless for its first steps after open (critique 10)', () => {
  const run = primeRun(), k = bossOf(run); k.state = 'walk'; k.t = 3; Object.assign(run.b, { x: k.x, y: k.y });
  eq(EC.bossKills(run.b, run.L), false); k.t = 30; eq(EC.bossKills(run.b, run.L), true);
});
t('boss: a wave that touched it just before open can still hit (critique 10)', () => {
  const run = primeRun(), k = bossOf(run); k.state = 'tell'; const w = { x: k.x, y: k.y, r: 40, hit: [], refund: 0, max: 60 }; run.waves = [w];
  EC.stepWaves(run, []); eq(w.hit.length, 1); w.r = 10; k.state = 'charge'; k.x = k.x0; k.dir = -1; EC.stepBosses(run.L, { x: 0, y: 0, w: 1, h: 1 }, []);
  eq(k.state, 'open'); w.x = k.x; w.y = k.y; w.r = 10; const ev = []; EC.stepWaves(run, ev); eq(k.hp, 2);
});
t('boss: standing still gets Chip hit by the charge', () => {
  const r = primeFight(900, false); eq(r.evs.some(e => e.type === 'hurt' || (e.type === 'death' && e.cause === 'boss')), true);
});
t('boss: dodge the charge and pulse while open wins the fight', () => {
  const r = primeFight(60 * 60, true); eq(r.won, true, 'deaths ' + r.run.deaths); eq(r.run.deaths, 0, 'clean bot run');
});
// ---- D28: Crane Mech, the Scar boss ----
function craneRun() { return EC.createRun(EC.TOWER, { cp: 3, abil: { shard: true, servo: true } }); }
function craneFight(maxSteps, dodge) {
  const run = craneRun(), i = EC.createInput(), evs = []; let jumpT = 0;
  for (let k = 0; k < maxSteps; k++) {
    i.releaseAll(); const b = run.b, kb = bossOf(run), cx = b.x + b.w / 2, d = (kb.x + kb.w / 2) - cx;
    const threat = EC.bossHz(kb).some(h => h.kind === 'shock' && Math.abs((h.x + h.w / 2) - cx) < 34 && Math.sign(h.vx) === Math.sign(cx - (h.x + h.w / 2)))
      || (kb.state === 'sweepTell' && kb.t > kb.T.sweepTell - 8 && Math.abs(d) < kb.w / 2 + kb.T.reach + 10);
    if (dodge && threat && b.onGround && !jumpT) { i.press('jump'); jumpT = 1; }
    else if (jumpT) { jumpT++; if (jumpT !== 14) i.press('jump'); if (jumpT > 60 || (b.onGround && jumpT > 4)) jumpT = 0; }
    if (kb.state === 'hookTell' && Math.abs(cx - kb.tx) < 34) { i.press(cx < (kb.ax0 + kb.ax1) / 2 ? 'right' : 'left'); }   // step out from under the hook
    const open = kb.state === 'open' && kb.t > 12;   // let the shockwaves pass first
    if (open) { if (Math.abs(d) > 40) i.press(d > 0 ? 'right' : 'left'); else i.press('wave'); }
    else if (kb.state !== 'hookTell' && b.x > 150 && b.onGround && !jumpT) i.press('left');
    const ev = EC.stepRun(run, i, []); i.endStep(); evs.push(...ev);
    if (kb.state === 'down') return { run, evs, won: true };
  }
  return { run, evs, won: false };
}
t('crane: boss sheet has every action row', () => { global.window = global.window || {}; require('../assets/boss.js'); const B = window.EC_BOSS.crane;
  ['idle', 'slam', 'sweep', 'defeat', 'roar', 'hook', 'stuck', 'hurt', 'stomp', 'rage'].forEach(r => { if (B.rows[r] == null) throw new Error('missing ' + r); }); eq(B.cols, 6); });
t('crane: the Scar boss is the Crane Mech (D28), with a field-guide entry', () => { eq(EC.TOWER.bosses[0].type, 'crane'); eq(EC.BOSS_TYPES.crane.name, 'CRANE MECH'); eq(EC.GUIDE.crane.art, 'crane');
  const st = EC.createStory(); eq(EC.storyEvents(st, { level: 0 }, [{ type: 'boss_wake', boss: 'crane' }]).some(x => x.form === 'guide' && x.key === 'crane'), true); });
t('crane: SLAM sends a shockwave each way along the roof', () => {
  const run = craneRun(), k = bossOf(run); k.state = 'slamTell'; k.t = k.T.slamTell - 1; EC.stepBosses(run.L, run.b, []);
  eq(k.state, 'open'); eq(k.hz.length, 2); eq(k.hz.map(h => Math.sign(h.vx)).sort().join(), '-1,1');
  for (let n = 0; n < 120; n++) EC.stepBosses(run.L, { x: 0, y: 0, w: 1, h: 1 }, []); eq(k.hz.length, 0, 'gone past the roof edges');
});
t('crane: SWEEP hits low in front, not above it', () => {
  const run = craneRun(), k = bossOf(run); k.state = 'sweep'; k.t = 0; k.dir = -1; const h = EC.bossHz(k)[0];
  eq(h.kind, 'sweep'); eq(h.x + h.w, k.x); eq(EC.bossKills({ x: k.x - 40, y: k.surf - 30, w: 14, h: 30 }, run.L), true);
  eq(EC.bossKills({ x: k.x - 40, y: k.surf - 30 - 20, w: 14, h: 30 }, run.L), false);
});
t('crane: a wave hits anywhere on the visible mech while stuck, not only near the hammer (playtest)', () => {
  const run = craneRun(), k = bossOf(run), cx = k.x + k.w / 2;
  [-1, 1].forEach(side => { k.state = 'open'; k.hp = 3; const wx = cx + side * (38 + 50), w = { x: wx, y: k.surf - 15, r: 54, hit: [], refund: 0, max: 60 };
    run.waves = [w]; EC.stepWaves(run, []); eq(k.hp, 2, 'side ' + side); });
});
t('crane: a blocked wave says CLANG', () => { const run = craneRun(), k = bossOf(run); k.state = 'idle'; k.t = 1; run.waves = [{ x: k.x, y: k.y, r: 30, hit: [], refund: 0, max: 60 }]; EC.stepWaves(run, []); eq(k.clang > 0, true); });
t('crane: PUSH during a wind-up jams it open', () => {
  const run = craneRun(), k = bossOf(run); k.state = 'sweepTell'; k.t = 5; k.jam = 1; EC.stepBosses(run.L, run.b, []); eq(k.state, 'open');
});
t('chip vs boss: a hit costs 1 of 3 HP, knocks back and grants 1 s of safety', () => {
  const run = craneRun(), k = bossOf(run); k.state = 'idle'; k.t = 50; Object.assign(run.b, { x: k.x - 6, y: k.surf - run.b.h, onGround: true });
  const ev = EC.stepRun(run, EC.createInput(), []); eq(ev.some(e => e.type === 'hurt'), true); eq(run.hp, EC.CHIP_HP - 1); eq(run.inv > 0, true); eq(run.b.ext < 0, true, 'knocked away');
  eq(EC.stepRun(run, EC.createInput(), []).some(e => e.type === 'hurt'), false, 'invulnerable');
});
t('chip vs boss: the third hit shuts Chip down; respawn restores HP', () => {
  const run = craneRun(), k = bossOf(run); run.hp = 1; k.state = 'idle'; k.t = 50; Object.assign(run.b, { x: k.x - 6, y: k.surf - run.b.h });
  eq(EC.stepRun(run, EC.createInput(), []).some(e => e.type === 'death' && e.cause === 'boss'), true); EC.spawn(run); eq(run.hp, EC.CHIP_HP);
});
t('chip vs boss: the arena is locked while the boss is awake', () => {
  const run = craneRun(), k = bossOf(run); k.state = 'open'; k.t = 0; Object.assign(run.b, { x: k.ax0 - 20, y: k.surf - run.b.h });
  EC.stepRun(run, EC.createInput(), []); eq(run.b.x >= k.ax0, true);
});
t('crane: attacks are random but never the same three times running', () => {
  const run = craneRun(), k = bossOf(run), seq = []; for (let n = 0; n < 60; n++) seq.push(EC.BOSS_TYPES && (function () { k.state = 'idle'; k.t = 999; k.wait = 1; EC.stepBosses(run.L, run.b, []); return k.next; })());
  eq(new Set(seq).size, 3); for (let n = 2; n < seq.length; n++) if (seq[n] === seq[n - 1] && seq[n] === seq[n - 2]) throw new Error('triple ' + seq[n]);
  eq(seq.join().includes('slam,sweep,slam,sweep,slam,sweep'), false, 'not a fixed loop');
});
t('crane: HOOK locks onto Chip, then drops there', () => {
  const run = craneRun(), k = bossOf(run); k.state = 'hookTell'; k.t = 0; run.b.x = 150;
  for (let n = 0; n < 60 && k.state === 'hookTell'; n++) EC.stepBosses(run.L, run.b, []);
  eq(k.state, 'hook'); near(k.tx, 157, 1); for (let n = 0; n < 12; n++) EC.stepBosses(run.L, run.b, []);
  const h = EC.bossHz(k).find(z => z.kind === 'hook'); eq(h.y + h.h, k.surf);
});
t('crane: standing still gets Chip killed', () => { eq(craneFight(3000, false).evs.some(e => e.type === 'death' && e.cause === 'boss'), true); });
t('crane: jumping the attacks and pulsing while stuck wins', () => { const r = craneFight(60 * 90, true); eq(r.won, true, 'deaths ' + r.run.deaths); eq(r.run.deaths, 0, 'clean bot run'); });
t('boss: wake and down give the guide and canon thoughts', () => {
  const st = EC.createStory(); const b1 = EC.storyEvents(st, { level: 0 }, [{ type: 'boss_wake', boss: 'prime' }]);
  eq(b1.some(x => x.form === 'guide' && x.key === 'prime'), true); eq(b1.some(x => x.lines && x.lines[0] === EC.STORY.mono.enemy[0]), true);
  const b2 = EC.storyEvents(st, { level: 0 }, [{ type: 'boss_down', boss: 'prime' }]);
  eq(b2.map(x => x.lines[0]).join('|'), "I won't end like them.|I can't.");
});
t('Scar decor: every cone/barrier stands on a platform, nothing on the street', () => {
  eq(EC.TOWER.props, undefined); EC.TOWER.decor.forEach(o => { global.window = global.window || {}; require('../assets/props.js'); const w = window.EC_PROPS[o.k].w; const ok = EC.TOWER.plats.some(p => p.y === o.y && o.x >= p.x && o.x + w <= p.x + p.w); if (!ok) throw new Error('floating ' + o.k + ' ' + o.x + ',' + o.y); });
});
t('Phase 5: The Scar has its hints, servo hint gated on the part', () => { eq(EC.TOWER.hints.length, 4); eq(EC.TOWER.hints.filter(h => h.need === 'servo').length, 1); });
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
  L.frags[1].got = true; eq(EC.shardTarget(b, L), L.frags[2]);
  L.frags[2].got = true; eq(EC.shardTarget(b, L), null);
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
// ---- Phase 3: husks, wave, breakables, death loop, ghost, save ----
const ARENA = { name: 'ARENA', w: 560, h: 300, floor: 280, start: { x: 20 }, plats: [{ x: 300, y: 200, w: 120 }],
  husks: [{ x: 360, y: 200 }], checkpoints: [{ x: 100, y: 280 }, { x: 200, y: 280 }], blocks: [{ x: 500, y: 240, w: 20, h: 40 }] };
function runSteps(run, n, script) { const i = EC.createInput(); const all = [];
  for (let k = 0; k < n; k++) { i.releaseAll(); if (script) script(k, i, run); all.push(...EC.stepRun(run, i, [])); i.endStep(); } return all; }
t('husk: hitbox is inset from the art (corner of the art is safe, body kills)', () => {
  const L = EC.instLevel(ARENA), h = L.husks[0], b = EC.createBox(L);
  eq(h.w, 18); eq(h.h, 14); eq(EC.HUSK_ART_W - h.w, 8); eq(EC.HUSK_ART_H - h.h, 7);
  b.x = h.x - 4 - b.w + 3; b.y = h.y + h.h - b.h; eq(EC.huskKills(b, L), false, 'touching the art edge');   // overlaps the art's 4 px margin only
  b.x = h.x + 2; eq(EC.huskKills(b, L), true, 'overlapping the body');
});
t('husk: patrols its platform, turns at edges, never leaves it', () => {
  const L = EC.instLevel(ARENA), h = L.husks[0], far = EC.createBox(L); far.x = 20;
  let minX = 1e9, maxX = -1e9, turns = 0, d = h.dir;
  for (let k = 0; k < 900; k++) { EC.stepHusks(L, far); minX = Math.min(minX, h.x); maxX = Math.max(maxX, h.x); if (h.dir !== d) { turns++; d = h.dir; } }
  eq(minX, 300); eq(maxX, 420 - h.w); if (turns < 2) throw new Error('did not turn: ' + turns);
});
t('husk: charges when Chip is in sight on its level', () => {
  const L = EC.instLevel(ARENA), h = L.husks[0], b = EC.createBox(L); b.x = 410; b.y = 200 - b.h;
  const x0 = h.x; EC.stepHusks(L, b); eq(h.sees, true); near(h.x - x0, 64 / 60, 1e-6);
});
t('wave: costs 34, has a 1.2 s cooldown, refuses without energy', () => {
  const r = EC.createRun(ARENA); const w = EC.fireWave(r); if (!w || w === 'empty') throw new Error('no wave');
  eq(r.b.energy, 66); eq(EC.fireWave(r), null, 'cooldown'); r.waveCd = 0; r.b.energy = 20; eq(EC.fireWave(r), 'empty');
  eq(w.max, EC.WAVE_R_WEAK, 'weak pulse without the Capacitor Lattice');
});
t('wave: stuns a husk for 1.5 s; a stunned husk is harmless', () => {
  const r = EC.createRun(ARENA), h = r.L.husks[0]; r.b.x = h.x; r.b.y = 200 - r.b.h - 20;
  EC.fireWave(r); for (let k = 0; k < 10; k++) EC.stepWaves(r, []); eq(h.stun, EC.STUN_STEPS);
  r.b.y = h.y + h.h - r.b.h; eq(EC.huskKills(r.b, r.L), false, 'stunned');
  for (let k = 0; k < EC.STUN_STEPS; k++) EC.stepHusks(r.L, r.b); eq(h.stun, 0); eq(EC.huskKills(r.b, r.L), true, 'awake again');
});
t('wave: refunds 12 per hit, capped at 34 per wave', () => {
  const L = Object.assign({}, ARENA, { husks: [{ x: 320, y: 200 }, { x: 340, y: 200 }, { x: 360, y: 200 }, { x: 380, y: 200 }] });
  const r = EC.createRun(L); r.b.x = 343; r.b.y = 200 - r.b.h; r.b.energy = 50;
  const w = EC.fireWave(r); for (let k = 0; k < 20; k++) EC.stepWaves(r, []);
  eq(w.refund, 34); near(r.b.energy, 50 - 34 + 34, 1e-9);
});
t('wave: breaks a cracked block (refund applies), broken block is no longer solid', () => {
  const r = EC.createRun(ARENA); r.b.x = 470; r.b.energy = 50; const ev = []; EC.fireWave(r);
  for (let k = 0; k < 20; k++) EC.stepWaves(r, ev);
  eq(r.L.blocks[0].broken, true); eq(ev.some(e => e.type === 'break'), true); eq(EC.solidsFor(r, []).includes(r.L.blocks[0]), false);
});
t('death: husk kills → freeze → respawn at last checkpoint, husks reset, deaths +1', () => {
  const r = EC.createRun(ARENA); r.cp = 1; const h = r.L.husks[0];
  r.b.x = h.x; r.b.y = h.y + h.h - r.b.h; h.x += 5;
  let ev = EC.stepRun(r, EC.createInput(), []); eq(ev[ev.length - 1].type, 'death'); eq(r.deaths, 1);
  ev = runSteps(r, EC.DEATH_STEPS); eq(ev.some(e => e.type === 'respawn'), true);
  near(r.b.x + r.b.w / 2, 200, 1e-9); eq(r.b.y + r.b.h, 280); eq(h.x, h.hx, 'husk back home'); eq(r.b.energy, 100);
});
t('death: hazard floor kills; collected fragments stay collected', () => {
  const L = Object.assign({}, ARENA, { hazard: 'LAVA', husks: [], frags: [{ x: 30, y: 270 }] });
  const r = EC.createRun(L); r.b.y = 100; r.b.onGround = false;
  const ev = runSteps(r, 120); eq(ev.some(e => e.type === 'frag'), true); eq(ev.some(e => e.type === 'death'), true); eq(r.L.frags[0].got, true);
});
t('checkpoints: activate only going forward', () => {
  const r = EC.createRun(ARENA); r.b.x = 193; r.b.y = 280 - r.b.h; eq(EC.touchCheckpoint(r), 1);
  r.b.x = 93; eq(EC.touchCheckpoint(r), -1, 'earlier checkpoint ignored'); eq(r.cp, 1);
});
t('ghost: the last failed run only', () => {
  const L = Object.assign({}, ARENA, { hazard: 'LAVA', husks: [], checkpoints: [], start: { x: 330, y: 200 } });   // respawn on a ledge, not in the lava
  const r = EC.createRun(L); r.b.x = 20; r.b.y = 150; r.b.onGround = false; runSteps(r, 40);   // fall into lava (1st death)
  const first = r.ghost.length; if (!first) throw new Error('no ghost');
  runSteps(r, EC.DEATH_STEPS + 5); r.b.x = 20; r.b.y = 100; r.b.onGround = false; runSteps(r, 60);   // 2nd death, longer fall
  if (r.ghost.length === first) throw new Error('ghost not replaced'); eq(r.deaths, 2);
});
t('save: round-trip restores level, checkpoint, abilities, deaths, fragments', () => {
  const r = EC.createRun(EC.TOWER, { abil: { servo: true } }); r.cp = 1; r.deaths = 7; r.L.frags[2].got = true;
  const d = EC.parseSave(JSON.stringify(EC.makeSave(0, r, { 1: [0] })));
  eq(d.level, 0); eq(d.checkpoint, 1); eq(d.deaths, 7); eq(d.abil.servo, true); eq(d.frags[0].join(), '2'); eq(d.frags[1].join(), '0');
  const r2 = EC.createRun(EC.LEVELS[d.level], { abil: d.abil, deaths: d.deaths, cp: d.checkpoint, fragsGot: d.frags[d.level] });
  eq(r2.cp, 1); eq(r2.L.frags[2].got, true); eq(r2.abil.servo, true);
  eq(r2.L.parts.find(p => p.kind === 'servo').got, true, 'owned part not re-placed');
  near(r2.b.x + r2.b.w / 2, EC.TOWER.checkpoints[1].x, 1e-9);
});
t('save: corrupt or wrong-version data is ignored', () => {
  eq(EC.parseSave('not json'), null); eq(EC.parseSave('{"v":2}'), null); eq(EC.parseSave(null), null);
  eq(EC.parseSave(JSON.stringify({ v: 1, level: 99, checkpoint: 0, abil: {}, deaths: 0, frags: {} })), null);
});
t('critique 05: push picks the nearest target (husk beats a far anchor)', () => {
  const L = EC.instLevel({ w: 560, h: 300, floor: 280, plats: [], anchors: [{ x: 250, y: 140 }], husks: [{ x: 140, y: 280 }] });
  const b = EC.createBox(L); b.abil.servo = true; b.x = 110; const i = EC.createInput(); i.press('push');
  EC.stepMagnet(b, i, L); eq(b.mag.kind, 'husk');
});
t('critique 05: a checkpoint restarts the ghost recording', () => {
  const r = EC.createRun(ARENA); r.rec = [1, 2, 3]; r.ghost = [1]; r.b.x = 93; r.b.y = 280 - r.b.h;
  eq(EC.touchCheckpoint(r), 0); eq(r.rec.length, 0); eq(r.ghost.length, 0);
});
t('critique 05: checkpoint triggers when falling past the beacon fast', () => {
  const r = EC.createRun(ARENA); r.b.x = 193; r.b.y = 280 - r.b.h - 10; eq(EC.touchCheckpoint(r), 1);
});
t('critique 05: save with null abil/frags is rejected', () => {
  eq(EC.parseSave(JSON.stringify({ v: 1, level: 0, checkpoint: 0, abil: null, deaths: 0, frags: {} })), null);
  eq(EC.parseSave(JSON.stringify({ v: 1, level: 0, checkpoint: 0, abil: {}, deaths: 0, frags: null })), null);
});
t('critique 05: re-stunning a stunned husk gives no refund', () => {
  const r = EC.createRun(ARENA), h = r.L.husks[0]; h.stun = 50; r.b.x = h.x; r.b.y = 200 - r.b.h; r.b.energy = 50;
  const w = EC.fireWave(r), ev = []; for (let k = 0; k < 20; k++) EC.stepWaves(r, ev);
  eq(w.refund, 0); eq(h.stun, EC.STUN_STEPS); eq(ev.filter(e => e.type === 'stun').length, 0);
});
t('wave plays the fight animation once, then clears', () => {
  const r = EC.createRun(ARENA); r.L.husks.length = 0; const i = EC.createInput(); i.press('wave');
  EC.stepRun(r, i, []); i.endStep(); i.releaseAll(); eq(r.b.act.name, 'fight');
  eq(EC.chipFrame(r.b, fakeIn([]), ALL, 0).name, 'fight');
  for (let k = 0; k < 40; k++) { EC.stepRun(r, i, []); i.endStep(); } eq(r.b.act, null);
});
t('death plays the down animation, holding the last frame', () => {
  const r = EC.createRun(ARENA), h = r.L.husks[0]; r.b.x = h.x; r.b.y = h.y + h.h - r.b.h; h.x += 5;
  EC.stepRun(r, EC.createInput(), []); eq(r.b.act.name, 'down');
  r.b.act.t = 1000; eq(EC.chipFrame(r.b, fakeIn([]), ALL, 0).index, CHIP.anims.down.start + CHIP.anims.down.n - 1);
});
require('../assets/chip3.js'); const CHIP3 = window.EC_CHIP3;
const ALL3 = {}; [CHIP.anims, CHIP2.anims, CHIP3.anims].forEach(A => Object.entries(A).forEach(([n, a]) => { ALL3[n] = a; }));
t('chip3 sheet has run, air, land, fight, guard, down', () => { ['run','air','land','fight','guard','down'].forEach(n => { if (!CHIP3.anims[n]) throw new Error(n); }); });
t('chip3: rising and falling use different air frames', () => {
  const b = EC.createBox(ARENA); b.onGround = false; b.vy = -300; const up = EC.chipFrame(b, fakeIn([]), ALL3, 0);
  b.vy = 300; const dn = EC.chipFrame(b, fakeIn([]), ALL3, 0);
  eq(up.name, 'air'); eq(dn.name, 'air'); if (up.index === dn.index) throw new Error('same frame'); });
t('chip3: landing plays land, running skips it', () => {
  const run = EC.createRun(ARENA), sol = []; run.b.y -= 40; run.b.onGround = false;
  let landed = false; for (let i = 0; i < 60 && !landed; i++) { EC.stepRun(run, EC.createInput(), sol); if (run.b.act && run.b.act.name === 'land') landed = true; }
  if (!landed) throw new Error('no land act'); eq(EC.chipFrame(run.b, fakeIn([]), ALL3, 0).name, 'land');
  run.b.vx = 100; if (EC.chipFrame(run.b, fakeIn([]), ALL3, 0).name === 'land') throw new Error('land while running'); });
t('chip3: magnet uses the guard glow frames', () => {
  const b = EC.createBox(ARENA); b.mag = { mode: 'pull' }; const f = EC.chipFrame(b, fakeIn([]), ALL3, 0);
  eq(f.name, 'guard'); if (f.index < CHIP3.anims.guard.start + 2) throw new Error('not glow'); });
t('levels: every husk stands on a surface; every checkpoint on a platform or floor', () => {
  EC.LEVELS.concat([EC.TESTROOM]).forEach(L => {
    (L.husks || []).forEach(h => { const ok = h.y === L.floor || L.plats.some(p => p.y === h.y && h.x >= p.x && h.x <= p.x + p.w); if (!ok) throw new Error(L.name + ' husk ' + h.x + ',' + h.y); });
    (L.checkpoints || []).forEach(c => { const ok = c.y === L.floor || L.plats.some(p => p.y === c.y && c.x >= p.x && c.x <= p.x + p.w); if (!ok) throw new Error(L.name + ' cp ' + c.x + ',' + c.y); });
  });
});
t('noteHz: A4 = 440, A5 = 880', () => { near(EC.noteHz(69), 440, 1e-9); near(EC.noteHz(81), 880, 1e-9); });


// ---- Phase 4: atmosphere ----
t('contrast: WCAG ratio sanity', () => { eq(Math.round(EC.contrast('#000000', '#ffffff')), 21); eq(EC.contrast('#3a4452', '#3a4452'), 1); });
EC.LEVELS.concat([EC.TESTROOM]).forEach(L => t('contrast: ' + L.name + ' fragments, beacon, HUD and hazard read on the background (>= 3:1)', () => {
  const need = { frag: EC.PAL.frag, amber: EC.PAL.amber, hud: EC.PAL.rain, pale: EC.PAL.pale, lost: EC.PAL.alarm };
  if (L.hazard) need.hazard = EC.HAZ_COLOR[L.hazard];
  Object.entries(need).forEach(([k, c]) => { const r = EC.contrast(c, L.bgAvg); if (r < 3) throw new Error(k + ' ' + r.toFixed(2)); }); }));
t('levels: every level has weather and ambience', () => { EC.LEVELS.forEach(L => { if (!L.weather || !L.amb || !L.bgAvg) throw new Error(L.name); }); });
t('weather: seeded, so two runs match', () => {
  const a = EC.makeWeather('rain', 50, 3), b = EC.makeWeather('rain', 50, 3);
  for (let i = 0; i < 100; i++) { EC.stepWeather(a, i); EC.stepWeather(b, i); } eq(JSON.stringify(a), JSON.stringify(b)); });
t('weather: particles wrap and stay on screen, count kept', () => { ['rain', 'embers', 'wind'].forEach(k => {
  const w = EC.makeWeather(k, 80, 9); for (let i = 0; i < 2000; i++) EC.stepWeather(w, i); eq(w.ps.length, 80);
  w.ps.forEach(p => { if (p.x < -12 || p.x > EC.W + 12 || p.y < -4 || p.y > EC.H + 4) throw new Error(k + ' escaped'); }); }); });
t('weather: rain falls, embers rise, wind blows left', () => {
  const r = EC.makeWeather('rain', 1, 1), e = EC.makeWeather('embers', 1, 1), w = EC.makeWeather('wind', 1, 1);
  const ry = r.ps[0].y = 100, ey = e.ps[0].y = 100, wxx = w.ps[0].x = 300; EC.stepWeather(r, 0); EC.stepWeather(e, 0); EC.stepWeather(w, 0);
  if (!(r.ps[0].y > ry && e.ps[0].y < ey && w.ps[0].x < wxx)) throw new Error('direction'); });
t('flicker: stays in 0.2..1 and actually flickers', () => { const v = new Set();
  for (let i = 0; i < 2000; i++) { const f = EC.flicker(i, 3); if (f < 0.2 || f > 1) throw new Error(f); v.add(f < 0.6 ? 'low' : 'high'); } eq(v.size, 2); });
t('lightning: one strike per window, flash in 0..1', () => { let strikes = 0, prev = 0;
  for (let i = 0; i < EC.LIGHTNING_PERIOD * 10; i++) { const f = EC.lightning(i); if (f < 0 || f > 1) throw new Error(f); if (f === 1 && prev !== 1) strikes++; prev = f; }
  eq(strikes, 10); });
t('touch v2: small drags are dead, sideways drags move, steep drags climb', () => {
  eq(EC.swipeDirs(5, 3).length, 0); eq(EC.swipeDirs(30, 4).join(), 'right'); eq(EC.swipeDirs(-30, 10).join(), 'left');
  eq(EC.swipeDirs(3, -40).join(), 'up'); eq(EC.swipeDirs(-2, 40).join(), 'down'); });
t('touch v2: the origin follows the finger so reversing is quick', () => { eq(EC.swipeLeash(0, 30), 0); eq(EC.swipeLeash(0, 200), 200 - EC.SWIPE_LEASH); eq(EC.swipeLeash(100, 0), EC.SWIPE_LEASH); });
t('touch v2: a tap is short and still', () => { eq(EC.isTap(120, 4), true); eq(EC.isTap(400, 4), false); eq(EC.isTap(120, 30), false); });
t('settings: ABILITY BUTTONS AUTO puts them bottom right on tablets, top right on phones', () => { eq(EC.defaultSettings().abl, 0); eq(EC.parseSettings('{"abl":9}').abl, 4);
  eq(EC.menuRows('options', { settings: EC.defaultSettings() }).find(x => x.id === 'abl').names.join(), 'AUTO,TOP RIGHT,TOP LEFT,BOTTOM RIGHT,BOTTOM LEFT');
  eq(EC.ablCorner(0, 1180, 820), 'br'); eq(EC.ablCorner(0, 844, 390), 'tr'); eq(EC.ablCorner(2, 1180, 820), 'tl'); eq(EC.ablCorner(4, 844, 390), 'bl'); });
t('dpad: centre is dead, cardinals single, diagonals double', () => {
  eq(EC.dpadDirs(3, 2, 60).length, 0); eq(EC.dpadDirs(50, 0, 60).join(), 'right'); eq(EC.dpadDirs(-50, 3, 60).join(), 'left');
  eq(EC.dpadDirs(0, -50, 60).join(), 'up'); eq(EC.dpadDirs(2, 50, 60).join(), 'down'); eq(EC.dpadDirs(40, -40, 60).sort().join(), 'right,up'); });

// ---- Phase 4.5: menus ----
function keyIn(a){ const i = EC.createInput(); if (a) i.press(a); return i; }
const SV = { v: 1, level: 1, checkpoint: 0, abil: {}, deaths: 3, frags: {}, reached: 1 };
t('menu: title hides CONTINUE and locks LEVEL SELECT without a save', () => {
  const r = EC.menuRows('title', { hasSave: false }); eq(r[0].id, 'new'); eq(r.find(x => x.id === 'levels').disabled, true); });
t('menu: title shows CONTINUE with level info when saved', () => { const r = EC.menuRows('title', { hasSave: true, save: SV }); eq(r[0].id, 'continue'); eq(r[0].info, 'L2 CP1'); });
t('menu: cursor wraps and skips disabled rows', () => { const ctx = { hasSave: false }, m = EC.createMenu('title', ctx);
  eq(m.i, 0); EC.stepMenu(m, keyIn('down'), ctx); eq(EC.menuRows('title', ctx)[m.i].id, 'options');   // skipped LEVEL SELECT
  EC.stepMenu(m, keyIn('up'), ctx); eq(m.i, 0); EC.stepMenu(m, keyIn('up'), ctx); eq(EC.menuRows('title', ctx)[m.i].id, 'credits'); });
t('menu: move resets the blink so the cursor shows', () => { const ctx = {}, m = EC.createMenu('pause', ctx); m.blink = 33; EC.stepMenu(m, keyIn('down'), ctx); eq(m.blink, 0); });
t('menu: OK returns the row id, back returns back', () => { const ctx = {}, m = EC.createMenu('pause', ctx);
  eq(EC.stepMenu(m, keyIn('jump'), ctx).act, 'resume'); eq(EC.stepMenu(m, keyIn('pause'), ctx).act, 'back'); });
t('menu: confirms default to NO', () => { ['erase', 'quit', 'restart'].forEach(id => { const m = EC.createMenu(id, {}); eq(EC.stepMenu(m, keyIn('jump'), {}).act, 'no'); }); });
t('menu: options left/right change and clamp a value', () => { const ctx = { settings: EC.defaultSettings() }, m = EC.createMenu('options', ctx);
  for (let i = 0; i < 20; i++) EC.stepMenu(m, keyIn('right'), ctx); eq(ctx.settings.music, 10);
  for (let i = 0; i < 20; i++) EC.stepMenu(m, keyIn('left'), ctx); eq(ctx.settings.music, 0); });
t('menu: OK on a toggle flips it', () => { const ctx = { settings: EC.defaultSettings() }, m = EC.createMenu('options', ctx); m.i = EC.menuRows('options', ctx).findIndex(r => r.id === 'scan');
  const r = EC.stepMenu(m, keyIn('jump'), ctx); eq(r.act, 'set'); eq(ctx.settings.scan, 0); });
t('menu: level select locks levels not reached, shows fragments', () => {
  const r = EC.menuRows('levels', { hasSave: true, save: SV, frags: [[2, 3], [0, 3], [0, 3]] });
  eq(r[0].disabled, false); eq(r[1].disabled, false); eq(r[2].disabled, true); eq(r[2].label, '3 ????????'); eq(r[0].info, '\u25c6' + '2/3'); eq(r[3].info, 'SOON');
  const m = EC.createMenu('levels', { save: SV }); m.i = 1; eq(EC.stepMenu(m, keyIn('jump'), { save: SV }).value, 1); });
t('menu: tap moves first, second tap chooses; value arrows set directly', () => { const ctx = { settings: EC.defaultSettings() }, m = EC.createMenu('pause', ctx);
  eq(EC.tapMenu(m, 3, 0, ctx).act, 'move'); eq(EC.tapMenu(m, 3, 0, ctx).act, 'options');
  const o = EC.createMenu('options', ctx); eq(EC.tapMenu(o, 1, -1, ctx).value, 7); });
t('settings: ANIMATED BG is AUTO/ON/OFF and clamps', () => { eq(EC.defaultSettings().vid, 0); eq(EC.parseSettings('{"vid":9}').vid, 2);
  const r = EC.menuRows('options', { settings: EC.defaultSettings() }).find(x => x.id === 'vid'); eq(r.names.join(), 'AUTO,ON,OFF'); });
t('settings: corrupt or out-of-range data is clamped to defaults', () => {
  eq(JSON.stringify(EC.parseSettings('nope')), JSON.stringify(EC.defaultSettings()));
  const s = EC.parseSettings('{"music":99,"sfx":-3,"scan":"x"}'); eq(s.music, 10); eq(s.sfx, 0); eq(s.scan, 1); });
t('save: reached keeps the highest level', () => { const r = EC.createRun(EC.TOWER);
  eq(EC.makeSave(0, r, {}, { reached: 2 }).reached, 2); eq(EC.makeSave(1, r, {}, null).reached, 1);
  eq(EC.parseSave(JSON.stringify({ v: 1, level: 1, checkpoint: 0, abil: {}, deaths: 0, frags: {} })).reached, 1); });

// ---- Phase 4.6: story in play ----
const SE = (...a) => EC.storyEvents(...a).filter(b => b.form !== 'guide');   // field-guide beats tested separately
{ const lore = require('fs').readFileSync(require('path').join(__dirname, '..', 'lore', 'LORE_SNIPPETS.md'), 'utf8').replace(/\r/g, '');
  t('story: every line is verbatim from lore/LORE_SNIPPETS.md', () => {
    const all = [].concat(...EC.STORY.intro, ...EC.STORY.frags, EC.STORY.deaths, [EC.STORY.husk], ...Object.values(EC.STORY.mono),
      ...Object.values(EC.STORY.logs).map(l => l.lines), ...EC.STORY.cards).filter(l => l.trim());
    all.forEach(l => { if (!lore.includes(l)) throw new Error('not in lore: ' + l); }); }); }
const ctx0 = () => ({ level: 0, run: EC.createRun(EC.TOWER) });
t('story: level start gives the two intro thoughts once', () => { const st = EC.createStory(), c = ctx0();
  const a = SE(st, c, [{ type: 'levelstart' }]).filter(b => b.form === 'thought'); eq(a.length, 2);
  eq(SE(st, c, [{ type: 'levelstart' }]).filter(b => b.form === 'thought').length, 0); });
t('Phase 5: every Chapter 1 line appears (intro x4, fragments x3, card, start memory)', () => {
  const lore = require('fs').readFileSync(require('path').join(__dirname, '..', 'lore', 'LORE_SNIPPETS.md'), 'utf8').replace(/\r/g, '');
  const ch1 = lore.slice(lore.indexOf('Chapter 1: The Scar', lore.indexOf('Chapter Intro Lines')), lore.indexOf('Chapter 2: The Deeps', lore.indexOf('Chapter Intro Lines')));
  const intro = ch1.split('\n').filter(l => /^".*"$/.test(l.trim())).map(l => l.trim().slice(1, -1));
  const have = EC.STORY.intro[0].concat(EC.STORY.zones[0].map(z => z.line));
  intro.forEach(l => { if (l.length < 40 && !have.includes(l)) throw new Error('missing: ' + l); });
  eq(EC.STORY.frags[0].length, 3); eq(EC.STORY.cards[0][0], 'THE SCAR'); if (EC.STORY.mono.start.length < 5) throw new Error('start memory'); });
t('Phase 5: height thoughts fire once each, start memory is offered', () => { const st = EC.createStory(), c = ctx0();
  eq(SE(st, c, [{ type: 'height', feet: 1200 }])[0].lines[0], 'No uplink. No command chain.'); eq(SE(st, c, [{ type: 'height', feet: 1100 }]).length, 0);
  const o = SE(st, c, [{ type: 'levelstart' }]).find(b => b.form === 'offer'); eq(o.cp, 'start'); });
t('story: each fragment gives its own line, once', () => { const st = EC.createStory(), c = ctx0();
  eq(SE(st, c, [{ type: 'frag', index: 1 }])[0].lines[0], EC.STORY.frags[0][1]); eq(SE(st, c, [{ type: 'frag', index: 1 }]).length, 0); });
t('story: checkpoints offer the checkpoint memory, then queued ones in order, marked seen only when taken', () => { const st = EC.createStory(), c = ctx0();
  SE(st, c, [{ type: 'wave' }, { type: 'frag', index: 0 }]);
  let a = SE(st, c, [{ type: 'checkpoint', index: 0 }]); eq(a[0].form, 'offer'); eq(a[0].beat.id, 'mono:checkpoint');
  a = SE(st, c, [{ type: 'checkpoint', index: 1 }]); eq(a[0].beat.id, 'mono:checkpoint');   // not taken yet: offered again
  EC.storyTake(st, a[0].beat); eq(SE(st, c, [{ type: 'checkpoint', index: 1 }])[0].beat.id, 'mono:firstFrag'); });
t('story: a Voss log offer comes before a queued memory', () => { const st = EC.createStory(), c = ctx0();
  SE(st, c, [{ type: 'frag', index: 0 }]);
  const a = SE(st, c, [{ type: 'checkpoint', index: 3 }]); eq(a[0].beat.form, 'log'); eq(a[0].beat.id, 'log:log03'); EC.storyTake(st, a[0].beat);
  eq(SE(st, c, [{ type: 'checkpoint', index: 3 }])[0].beat.id, 'mono:checkpoint'); });
t('story: after a log plays, the same beacon offers the next memory', () => { const st = EC.createStory(), c = ctx0();
  SE(st, c, [{ type: 'wave' }]); const a = SE(st, c, [{ type: 'checkpoint', index: 3 }]); EC.storyTake(st, a[0].beat);
  const n = EC.storyNextOffer(st, 3); eq(n.cp, 3); eq(n.beat.id, 'mono:checkpoint'); EC.storyTake(st, n.beat); eq(EC.storyNextOffer(st, 2).beat.id, 'mono:wave'); });
t('story: all fragments plays its memory at level end, before the card', () => { const st = EC.createStory(), c = ctx0();
  c.run.L.frags.forEach(f => f.got = true); SE(st, c, [{ type: 'frag', index: 2 }]);
  const a = SE(st, c, [{ type: 'goal' }]); eq(a.map(b => b.form).join(), 'memory,card'); eq(a[0].id, 'mono:allFrags'); });
t('story: deaths give a thought every second death, rotating', () => { const st = EC.createStory(), c = ctx0();
  eq(SE(st, c, [{ type: 'death' }]).length, 0); const a = SE(st, c, [{ type: 'death' }]);
  SE(st, c, [{ type: 'death' }]); const b = SE(st, c, [{ type: 'death' }]);
  eq(a.length, 1); if (a[0].lines[0] === b[0].lines[0]) throw new Error('repeat'); });
t('story: first husk spot thought once, queues the enemy memory', () => { const st = EC.createStory(), c = ctx0();
  eq(SE(st, c, [{ type: 'spot' }])[0].lines[0], EC.STORY.husk); eq(SE(st, c, [{ type: 'spot' }]).length, 0); eq(st.queue.join(), 'enemy'); });
t('story: level complete plays its card; test room has no story', () => { const st = EC.createStory();
  eq(SE(st, ctx0(), [{ type: 'goal' }])[0].form, 'card'); eq(SE(st, { level: -1 }, [{ type: 'levelstart' }]).length, 0); });
t('story: seen beats survive a save round-trip', () => { const st = EC.createStory(), c = ctx0(); SE(st, c, [{ type: 'levelstart' }]);
  c.run.story = st.seen; const sv = EC.parseSave(JSON.stringify(EC.makeSave(0, c.run, {}, null)));
  eq(SE(EC.createStory(sv.story), c, [{ type: 'levelstart' }]).filter(b => b.form === 'thought').length, 0); });
t('story: spot event fires when a husk first sees Chip', () => { const r = EC.createRun(ARENA), h = r.L.husks[0];
  r.b.x = h.x - 30; r.b.y = h.y + h.h - r.b.h; const ev = EC.stepRun(r, EC.createInput(), []);
  if (!ev.some(e => e.type === 'spot')) throw new Error('no spot'); if (EC.stepRun(r, EC.createInput(), []).some(e => e.type === 'spot')) throw new Error('spot twice'); });

// ---- Field guide (D24) ----
t('guide: each entry shows once, on its first trigger', () => { const st = EC.createStory(), c = { level: 0, run: EC.createRun(EC.TOWER) };
  const g = evs => EC.storyEvents(st, c, evs).filter(b => b.form === 'guide').map(b => b.key).join();
  eq(g([{ type: 'levelstart' }]), 'move'); eq(g([{ type: 'spot' }]), 'husk'); eq(g([{ type: 'part', kind: 'servo' }]), 'servo');
  eq(g([{ type: 'checkpoint', index: 0 }]), 'beacon'); eq(g([{ type: 'spot' }, { type: 'levelstart' }, { type: 'checkpoint', index: 1 }]), ''); });
t('guide: keyboard and touch wording', () => { eq(EC.guideText('[PULL] / [WAVE]', false), 'C / Z'); eq(EC.guideText('[PULL] / [WAVE]', true), 'PULL / WAVE'); });
t('guide: every entry has art, name, body and a survival tip', () => { Object.values(EC.GUIDE).forEach(g => { if (!g.art || !g.name || !g.body.length || !g.tip) throw new Error(g.name); }); });
t('guide: pause menu FIELD GUIDE lists only entries already met', () => {
  const r = EC.menuRows('guide', { guideSeen: ['husk', 'move'] }); eq(r.map(x => x.label).join(), 'MOVEMENT,HUSK,BACK');
  const m = EC.createMenu('guide', { guideSeen: ['husk'] }); const a = EC.stepMenu(m, keyIn('jump'), { guideSeen: ['husk'] }); eq(a.act, 'guideEntry'); eq(a.value, 'husk'); });
t('governor: slow frames drop quality, fast frames restore it', () => { let g;
  for (let i = 0; i < 200; i++) g = EC.governor(g, 33); eq(g.level, 0);
  for (let i = 0; i < 700; i++) g = EC.governor(g, 16.7); eq(g.level, 2); });   // 60 Hz vsync must recover

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
