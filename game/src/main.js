// main.js — Aurora Postal game state and loop. One red ski-plane, three legs
// of polar night, eighteen ice rings, and a frozen lake to land on. Fully
// deterministic for a given seed; ?shot= stages exact frames for screenshots.

import { LEGS, buildLeg, buildScenery, makeRng } from './world.js';
import { draw, W, H } from './render.js';
import { startAudio, enginePitch, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const G = {
  mode: 'title', t: 0, dist: 0, time: 0, seed,
  scenery: buildScenery(seed),
  leg: 0, legName: LEGS[0].name, objects: [], nextRingId: -1,
  plane: { x: 0, y: 0.5, bank: 0 }, speed: 118, alt: 1450, heading: 352,
  score: 0, combo: 0, bestCombo: 0, ringsGot: 0, ringsNeed: LEGS[0].rings, ringsTotal: 0,
  hull: 100, fuel: 100, wind: 0, msg: '', msgT: 0, msgCol: '#ffe9b0',
  shake: 0, flash: 0, landing: false, runwayZ: 999, help: false,
  keys: new Set(), mouse: null, boosting: false,
};

function say(msg, col = '#ffe9b0', secs = 2.4) { G.msg = msg; G.msgCol = col; G.msgT = secs; }

function loadLeg(i, keepScore = true) {
  G.leg = i;
  G.legName = LEGS[i].name;
  G.objects = buildLeg(i, seed).objects;
  G.ringsGot = 0; G.ringsNeed = LEGS[i].rings;
  G.landing = false; G.runwayZ = 999;
  G.wind = LEGS[i].wind;
  if (!keepScore) { G.score = 0; G.ringsTotal = 0; G.bestCombo = 0; }
  refreshNextRing();
}

function refreshNextRing() {
  const next = G.objects.filter(o => o.kind === 'ring' && !o.done).sort((a, b) => a.z - b.z)[0];
  G.nextRingId = next ? next.id : -1;
}

function startRun() {
  G.mode = 'play'; G.time = 0; G.dist = 0;
  G.plane = { x: 0, y: 0.5, bank: 0 };
  G.speed = 118; G.hull = 100; G.fuel = 100; G.combo = 0; G.heading = 352;
  loadLeg(0, false);
  say('LEG 1 · THE FJORD — THREAD THE GOLD RINGS!', '#37ff8b', 3);
  status.textContent = 'Aurora Postal: leg 1, thread the gold rings.';
  startAudio();
}

function finishLeg() {
  G.score += 400 + Math.round(G.hull) * 2;
  if (G.leg < 2) {
    loadLeg(G.leg + 1);
    G.fuel = Math.min(100, G.fuel + 34);
    say(`${LEGS[G.leg].name} — ${LEGS[G.leg].note}`, '#37ff8b', 3.4);
    sfx.leg();
  } else if (!G.landing) {
    G.landing = true; G.runwayZ = 330;
    G.legName = 'FINAL · FROZEN LAKE LANDING';
    say('RUNWAY AHEAD — CENTRE · SLOW · LOW!', '#ffd24d', 3.6);
    sfx.leg();
  }
}

function endRun(won, why) {
  G.mode = won ? 'win' : 'loss';
  if (won) { G.score += 1000 + Math.round(G.hull) * 5 + Math.round(G.fuel) * 3; sfx.win(); }
  else sfx.loss();
  status.textContent = won ? `Mail delivered. Final score ${G.score}.` : `Forced landing: ${why}. Score ${G.score}.`;
}

function crossObject(o) {
  o.done = true;
  const dx = Math.abs(o.x - G.plane.x), dy = Math.abs(o.y - G.plane.y);
  if (o.kind === 'ring') {
    if (dx < 0.4 && dy < 0.34) {
      G.combo += 1; G.bestCombo = Math.max(G.bestCombo, G.combo);
      const pts = 150 * Math.max(1, G.combo);
      G.score += pts; G.ringsGot += 1; G.ringsTotal += 1;
      say(`◎ RING ${o.n} THREADED! +${pts}${G.combo > 1 ? ` · COMBO ×${G.combo}` : ''}`, '#37ff8b');
      sfx.ring(G.combo);
      if (G.ringsGot >= G.ringsNeed) finishLeg();
    } else {
      G.combo = 0;
      say(`◎ RING ${o.n} MISSED — THE MAIL WAITS FOR NO ONE`, '#ffb042');
      sfx.miss();
      // A missed ring is re-flown: it reappears further ahead so a leg can
      // always be finished, at the cost of time and fuel.
      o.done = false; o.z = Math.max(...G.objects.map(q => q.z), 260) + 150;
    }
    refreshNextRing();
  } else if (o.kind === 'spire') {
    if (dx < 0.24 && G.plane.y < o.h + 0.1) {
      G.hull -= 19; G.combo = 0; G.shake = 13; G.flash = 1;
      say('▲ ICE SPIRE! HULL −19%', '#ff5a4e');
      sfx.hit();
      if (G.hull <= 0) endRun(false, 'the ridge won');
    }
  } else if (o.kind === 'parcel') {
    if (dx < 0.34 && dy < 0.3) {
      G.fuel = Math.min(100, G.fuel + 30); G.hull = Math.min(100, G.hull + 6);
      G.score += 120;
      say('✉ PARCEL SNAGGED! FUEL +30 · HULL +6 · +120', '#ffd24d');
      sfx.parcel();
    }
  }
}

function update(dt) {
  G.t += dt;
  if (G.msgT > 0) G.msgT -= dt;
  G.shake = Math.max(0, G.shake - dt * 34);
  G.flash = Math.max(0, G.flash - dt * 2.4);
  if (G.mode === 'title') {
    G.plane.x = Math.sin(G.t * 0.35) * 0.42;
    G.plane.y = 0.52 + Math.sin(G.t * 0.6) * 0.1;
    G.plane.bank = Math.cos(G.t * 0.35) * 0.3;
    G.dist += dt * 46;
    return;
  }
  if (G.mode !== 'play') return;
  G.time += dt;
  const k = G.keys;
  let steerX = (k.has('ArrowRight') || k.has('d') ? 1 : 0) - (k.has('ArrowLeft') || k.has('a') ? 1 : 0);
  let steerY = (k.has('ArrowUp') || k.has('w') ? 1 : 0) - (k.has('ArrowDown') || k.has('s') ? 1 : 0);
  if (G.mouse && steerX === 0 && steerY === 0) {
    const tx = (G.mouse.x / W) * 2 - 1, ty = 1 - (G.mouse.y / H) * 1.35;
    steerX = Math.max(-1, Math.min(1, (tx - G.plane.x) * 2.6));
    steerY = Math.max(-1, Math.min(1, (ty - G.plane.y) * 2.6));
  }
  // Crosswind pushes her sideways; banking into it is the whole job.
  G.plane.x += (steerX * 1.05 + G.wind * 0.32) * dt;
  G.plane.y += steerY * 0.72 * dt;
  G.plane.x = Math.max(-1, Math.min(1, G.plane.x));
  G.plane.y = Math.max(0.04, Math.min(0.96, G.plane.y));
  G.plane.bank += ((steerX * 0.52) - G.plane.bank) * Math.min(1, dt * 7);
  G.heading = (352 + G.plane.x * 26 + Math.sin(G.t * 0.4) * 2 + 360) % 360;
  G.boosting = k.has(' ') && G.fuel > 0;
  if (k.has('Shift')) G.speed += 42 * dt;
  if (k.has('Control')) G.speed -= 52 * dt;
  G.speed += ((G.boosting ? 196 : 122) - G.speed) * dt * (G.boosting ? 1.5 : 0.32);
  G.speed = Math.max(64, Math.min(215, G.speed));
  G.alt = 240 + G.plane.y * 2900;
  G.fuel -= dt * (G.boosting ? 3.4 : 1.15);
  if (G.fuel <= 0) { G.fuel = 0; endRun(false, 'the tanks ran dry'); return; }
  const dz = G.speed * dt * 0.92;
  G.dist += dz;
  for (const o of G.objects) {
    if (o.done) continue;
    const before = o.z;
    o.z -= dz;
    if (before > 6 && o.z <= 6) crossObject(o);
    if (G.mode !== 'play') return;
  }
  if (G.landing) {
    G.runwayZ -= dz;
    if (G.runwayZ <= 0) {
      const centred = Math.abs(G.plane.x) < 0.3, low = G.plane.y < 0.34, slow = G.speed < 148;
      if (centred && low && slow) { G.plane.x *= 0.3; G.plane.bank = 0; endRun(true); }
      else {
        G.hull -= 14; G.shake = 11; G.flash = 1; G.runwayZ = 330;
        say(`GO AROUND! ${!centred ? 'NOT CENTRED' : !low ? 'TOO HIGH' : 'TOO FAST'} — HULL −14%`, '#ff5a4e', 3);
        sfx.hit();
        if (G.hull <= 0) endRun(false, 'one go-around too many');
      }
    }
  }
  enginePitch(G.speed, G.boosting);
}

// --- Input ---------------------------------------------------------------
addEventListener('keydown', e => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  G.keys.add(key);
  if (key === 'm') { setMuted(!isMuted()); say(isMuted() ? 'SOUND OFF' : 'SOUND ON'); }
  if (key === 'h') G.help = !G.help;
  if (key === 'p' && (G.mode === 'play' || G.mode === 'pause')) G.mode = G.mode === 'play' ? 'pause' : 'play';
  if (key === 'Enter') {
    if (G.mode === 'title' || G.mode === 'win' || G.mode === 'loss') startRun();
    else if (G.mode === 'pause') G.mode = 'play';
  }
});
addEventListener('keyup', e => G.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  G.mouse = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
});
canvas.addEventListener('pointerdown', () => {
  startAudio();
  if (G.mode === 'title' || G.mode === 'win' || G.mode === 'loss') startRun();
  else G.keys.add(' ');
});
addEventListener('pointerup', () => G.keys.delete(' '));

// --- Deterministic screenshot staging ------------------------------------
// Each shot pins every value the renderer reads, so the same seed always
// produces the same frame, byte for byte.
function stageShot(name) {
  loadLeg(0, false);
  G.t = 12.4; G.dist = 940; G.time = 74;
  if (name === 'title') {
    G.mode = 'title'; G.plane = { x: 0.46, y: 0.56, bank: -0.24 };
    G.objects = buildLeg(0, seed).objects.map(o => ({ ...o, z: o.z + 60 }));
    refreshNextRing();
  } else if (name === 'play') {
    G.mode = 'play'; G.score = 1350; G.combo = 3; G.bestCombo = 3;
    G.ringsGot = 3; G.ringsTotal = 3; G.hull = 88; G.fuel = 76;
    G.speed = 134; G.plane = { x: -0.14, y: 0.52, bank: 0.3 }; G.alt = 1750; G.heading = 348;
    G.objects = [
      { kind: 'ring', id: 90, n: 4, x: -0.04, y: 0.54, z: 30, done: false },
      { kind: 'ring', id: 91, n: 5, x: 0.42, y: 0.68, z: 235, done: false },
      { kind: 'spire', id: 92, x: 0.78, y: 0, h: 0.52, z: 150, done: false },
      { kind: 'spire', id: 93, x: -0.86, y: 0, h: 0.4, z: 205, done: false },
      { kind: 'parcel', id: 94, x: 0.3, y: 0.34, z: 185, done: false },
    ];
    G.nextRingId = 90;
    say('◎ RING 3 THREADED! +450 · COMBO ×3', '#37ff8b', 9);
  } else if (name === 'intense') {
    loadLeg(1); G.mode = 'play'; G.t = 31.7; G.dist = 2600; G.time = 168;
    G.score = 4920; G.combo = 5; G.bestCombo = 5;
    G.ringsGot = 5; G.ringsTotal = 11; G.hull = 23; G.fuel = 31;
    G.speed = 191; G.plane = { x: 0.3, y: 0.4, bank: -0.48 }; G.alt = 1400; G.heading = 9;
    G.objects = [
      { kind: 'ring', id: 90, n: 6, x: 0.4, y: 0.46, z: 34, done: false },
      { kind: 'spire', id: 91, x: -0.42, y: 0, h: 0.62, z: 84, done: false },
      { kind: 'spire', id: 92, x: 0.92, y: 0, h: 0.55, z: 118, done: false },
      { kind: 'ring', id: 93, n: 7, x: -0.3, y: 0.72, z: 210, done: false },
      { kind: 'parcel', id: 94, x: -0.62, y: 0.3, z: 160, done: false },
    ];
    G.nextRingId = 90;
    say('◎ RING 5 THREADED! +750 · COMBO ×5', '#37ff8b', 9);
  } else if (name === 'win') {
    loadLeg(2); G.mode = 'win'; G.t = 48.2; G.dist = 4300; G.time = 243;
    G.score = 9840; G.combo = 6; G.bestCombo = 6;
    G.ringsGot = 4; G.ringsTotal = 18; G.hull = 71; G.fuel = 44;
    G.speed = 0; G.plane = { x: 0, y: 0.1, bank: 0 }; G.alt = 240; G.heading = 352;
    G.objects = []; G.landing = true; G.runwayZ = 0;
  } else if (name === 'loss') {
    G.mode = 'loss'; G.score = 3210; G.ringsTotal = 9; G.bestCombo = 4;
    G.hull = 0; G.plane = { x: -0.2, y: 0.3, bank: 0.4 }; G.objects = [];
  }
}

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${W * scale}px`; canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fit);
fit();

if (shot) {
  stageShot(shot);
  draw(ctx, G);
} else {
  loadLeg(0, false);
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw(ctx, G);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
