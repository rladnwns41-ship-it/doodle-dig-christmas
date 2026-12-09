/* 눈덩이 대작전 — 게임 상태·액터·파티클 */
let me = null, mode = 'demo';
const BOTS = new Map(), REMOTES = new Map(), SHOTS = new Map(), PARTS = [], NUMS = [], FEED = [];
let STATE = { ph: 'play', end: 0, sr: 0, sb: 0, rd: 0, bots: true };
let wantBots = true, lastRd = -1, lastPh = '';
let OFF = 0; const srvNow = () => Date.now() + OFF;
let shake = 0, hitMark = 0, hitMarkBig = false, noSnowT = 0;
const cam = { x: W / 2, y: H / 2, z: 1 };

function newActor(o){ return Object.assign({ id: '', n: '', skin: 0, team: 'r', x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, a: 0, f: 0, hp: 100, ammo: MAXAMMO, rolling: false, ballR: 0, ballRot: 0, rollAcc: 0, alive: true, respawnAt: 0, shield: 0, stun: 0, k: 0, d: 0, cd: 0, scoopT: 0, hurtAt: 0, flash: 0, stepAcc: 0, stepSide: 1, emo: null, emoT: 0, isBot: false, j: 0, buf: [], pvx: 0, pvy: 0, deadAt: 0, item: null, triple: 0, mitten: 0, fast: 0, lock: null }, o); }
const locals = () => me && mode === 'play' ? [me, ...BOTS.values()] : [...BOTS.values()];
// a remote that has not updated for 4s (closed tab, backgrounded phone) is treated as gone
const liveRemotes = () => { const t = performance.now(); return [...REMOTES.values()].filter(r => t - (r.seen || 0) < 4000); };
let ACT = null; const actors = () => ACT || [...locals(), ...liveRemotes()];
const findActor = id => (me && me.id === id) ? me : BOTS.get(id) || REMOTES.get(id);
const ballPos = p => ({ x: p.x + cos(p.f) * (PR + p.ballR), y: p.y + sin(p.f) * (PR + p.ballR) });
function shotP(s){ const t = clamp((s - SR) / (MAXR - SR), 0, 1), roll = t >= .45, small = s <= SR + .5;
  return { t, roll, speed: roll ? 560 - 190 * t : small ? 880 : 760 - 260 * t, range: roll ? 1050 : small ? 680 : 620, dmg: Math.round(12 + 88 * Math.pow(t, 1.25)), hmax: roll ? 0 : 16 + 34 * t }; }

function respawn(p){
  const s = SPAWN[p.team]; p.x = s.x + rnd(-30, 60) * (p.team === 'r' ? 1 : -1); p.y = s.y + rnd(-260, 260); collide(p, PR);
  Object.assign(p, { hp: 100, alive: true, ammo: MAXAMMO, triple: 0, mitten: 0, fast: 0, shield: srvNow() + 2000, rolling: false, ballR: 0, scoopT: 0, vx: 0, vy: 0, kx: 0, ky: 0, stun: 0, a: p.team === 'r' ? 0 : PI, f: p.team === 'r' ? 0 : PI, buf: [] });
  if (p === me){ cam.x = p.x; cam.y = p.y; }
}

function part(o){ PARTS.push(Object.assign({ img: PUFF, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: .5, max: .5, size: 20, grow: 1.6, rot: rnd(0, 6.28), vr: rnd(-2, 2), alpha: .9 }, o)); if (PARTS.length > 320) PARTS.splice(0, PARTS.length - 320); }
function puff(x, y, s, big){
  const n = Math.min(18, 3 + s / 3);
  for (let i = 0; i < n; i++){ const a = rnd(0, 6.28), v = rnd(30, 90 + s * 4); part({ img: Math.random() < .5 ? PUFF : PUFF2, x, y, vx: cos(a) * v, vy: sin(a) * v, size: s * rnd(1.4, 2.4), life: rnd(.35, .6) + s / 120, grow: 1.8, alpha: .95 }); }
  const m = Math.min(16, 2 + s / 2.5);
  for (let i = 0; i < m; i++){ const a = rnd(0, 6.28), v = rnd(60, 160 + s * 5); part({ img: BALL, x, y, z: 4, vx: cos(a) * v, vy: sin(a) * v, vz: rnd(120, 260 + s * 3), g: 700, size: rnd(4, 7 + s * .15), life: rnd(.4, .8), grow: 0, alpha: 1, vr: 0 }); }
  if (big){ part({ img: SPARK, x, y, size: s * 3, life: .25, grow: 2.2, alpha: .9, vr: 0 }); shake = Math.max(shake, Math.min(18, s * .35) * clamp(1.2 - hyp(x - cam.x, y - cam.y) / 900, 0, 1)); }
}
function updParts(dt){
  for (let i = PARTS.length - 1; i >= 0; i--){ const p = PARTS[i]; p.life -= dt; if (p.life <= 0){ PARTS.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 3); p.vy *= Math.exp(-dt * 3); p.rot += p.vr * dt;
    if (p.g){ p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0){ p.z = 0; p.vz *= -.3; p.vx *= .5; p.vy *= .5; } } }
  for (let i = NUMS.length - 1; i >= 0; i--){ NUMS[i].t += dt; if (NUMS[i].t > .9) NUMS.splice(i, 1); }
}
