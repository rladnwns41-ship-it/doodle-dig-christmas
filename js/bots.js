/* 눈덩이 대작전 — 봇 AI·호스트(라운드·봇·아이템 생성) */
function makeBot(team){
  const used = new Set(actors().map(a => a.n)), n = BOTN.find(x => !used.has(x) && Math.random() < .5) || BOTN.find(x => !used.has(x)) || '봇';
  const b = newActor({ id: 'bot_' + uid(), n, skin: Math.random() * SKINS.length | 0, team, isBot: true, j: 0, inp: { mx: 0, my: 0, aim: 0, fire: false, roll: false }, ai: { t: 0, str: 1, want: 380, goal: 30, cd: 1, dodge: 0, wx: W / 2, wy: H / 2 } });
  respawn(b); return b;
}
function velOf(o){ return o.buf && o.buf.length ? { x: o.pvx, y: o.pvy } : { x: o.vx + o.kx * .3, y: o.vy + o.ky * .3 }; }
function botThink(b, dt){
  const ai = b.ai, inp = b.inp; inp.fire = false;
  if (!b.alive){ inp.roll = false; return; }
  ai.t -= dt; ai.cd -= dt;
  if (ai.t <= 0){ ai.t = rnd(1.1, 2.6); ai.str = Math.random() < .5 ? -1 : 1; ai.want = rnd(250, 420); ai.goal = rnd(20, 40); ai.wx = rnd(400, W - 400); ai.wy = rnd(200, H - 200); }
  let tgt = null, td = 1e9;
  for (const o of actors()){ if (!o.alive || o.team === b.team) continue; const d = hyp(o.x - b.x, o.y - b.y); if (d < td){ td = d; tgt = o; } }
  let mx = 0, my = 0;
  if (tgt){ const dx = (tgt.x - b.x) / td, dy = (tgt.y - b.y) / td, rad = td > ai.want + 60 ? 1 : td < ai.want - 80 ? -1 : 0; mx = dx * rad - dy * ai.str * .85; my = dy * rad + dx * ai.str * .85; }
  else { mx = ai.wx - b.x; my = ai.wy - b.y; }
  for (const s of SHOTS.values()){ if (s.tm === b.team || ((s.id.charCodeAt(1) + b.id.charCodeAt(5) + s.id.charCodeAt(3)) % 100) > (s.s > 20 ? 70 : 38)) continue; const rx = b.x - s.cx, ry = b.y - s.cy, along = rx * s.dx + ry * s.dy; if (along < 0 || along > 260) continue; const perp = rx * -s.dy + ry * s.dx; if (Math.abs(perp) < PR + s.s + 22){ const sgn = perp >= 0 ? 1 : -1; mx += -s.dy * sgn * 1.6; my += s.dx * sgn * 1.6; } }
  for (const o of OBS){ const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy); if (d < o.r + 60){ mx += dx / d * 1.3; my += dy / d * 1.3; } }
  if (b.x < 80) mx += 1; if (b.x > W - 80) mx -= 1; if (b.y < 80) my += 1; if (b.y > H - 80) my -= 1;
  const ml = hyp(mx, my) || 1; inp.mx = mx / ml; inp.my = my / ml;
  if (tgt){
    const v = velOf(tgt), sp = shotP(b.rolling ? b.ballR : SR).speed, tt = td / sp;
    const ax = tgt.x + v.x * tt * .8, ay = tgt.y + v.y * tt * .8; inp.aim = Math.atan2(ay - b.y, ax - b.x) + rnd(-.08, .08);
    const los = rayDist(b.x, b.y, (tgt.x - b.x) / td, (tgt.y - b.y) / td, 4) >= td - PR;
    if (b.rolling){ if ((b.ballR >= ai.goal || td < 380) && los && td < 900) inp.roll = false; else { inp.mx = cos(inp.aim) * .3 + inp.mx * .7; } }
    else if (td > 760 && depthAt(b.x, b.y) > .6 && Math.random() < dt * .25) inp.roll = true;
    else if (td < 660 && los && ai.cd <= 0){ inp.fire = true; ai.cd = rnd(.28, .7); }
    if (!b.rolling && b.ammo === 0 && td > 420) inp.fire = true;
  } else { inp.aim = Math.atan2(inp.my, inp.mx); if (!b.rolling && depthAt(b.x, b.y) > .6 && Math.random() < dt * .15) inp.roll = true; if (b.rolling && b.ballR > ai.goal) inp.roll = false; }
  if (b.rolling && !tgt && b.ballR >= MAXR - 1) inp.roll = false;
  inp.use = false;
  if (b.item){ if (b.item === 'giant'){ if (tgt && td < 620 && rayDist(b.x, b.y, (tgt.x - b.x) / td, (tgt.y - b.y) / td, 20) >= td - PR) inp.use = true; } else if (b.item !== 'cocoa' || b.hp < 55) inp.use = !!tgt || b.item === 'cocoa'; }
  if (!b.item && !tgt && ITEMS.size){ let bi = null, bd = 900; for (const it of ITEMS.values()){ const d = hyp(it.x - b.x, it.y - b.y); if (d < bd){ bd = d; bi = it; } } if (bi){ const l = Math.max(1, bd); inp.mx = (bi.x - b.x) / l; inp.my = (bi.y - b.y) / l; } }
}
function fillBots(){
  ACT = null;
  const pn = performance.now();
  for (const r of [...REMOTES.values()]) if (r.isBot && pn - (r.seen || 0) > 5000){ net.removeActor(r.id); REMOTES.delete(r.id); }
  const humans = actors().filter(a => !a.isBot).length;
  const off = mode === 'play' && (!wantBots || liveRemotes().some(r => !r.isBot && r.nb));
  const target = off ? 0 : Math.max(0, FILL - humans);
  const cnt = t => actors().filter(a => a.team === t).length;
  let guard = 12;
  while (BOTS.size < target && guard--){ const t = cnt('r') <= cnt('b') ? 'r' : 'b'; const b = makeBot(t); BOTS.set(b.id, b); }
  while (BOTS.size > target && guard--){ const t = cnt('r') >= cnt('b') ? 'r' : 'b'; const b = [...BOTS.values()].find(x => x.team === t) || [...BOTS.values()][0]; BOTS.delete(b.id); net.removeActor(b.id); }
  const r = cnt('r'), bl = cnt('b');
  if (Math.abs(r - bl) >= 2){ const big = r > bl ? 'r' : 'b', b = [...BOTS.values()].find(x => x.team === big); if (b){ b.team = big === 'r' ? 'b' : 'r'; respawn(b); } }
}
function isHost(){ return !net.joined || STATE.host === me.id; }
let lastHb = 0, lastClaim = 0, soloOD = null;
// host keeps a 1s heartbeat in state; if it stops for 3.5s (left, crashed, tab in background) anyone takes over atomically
function hostWatch(){
  const now = srvNow(), pn = performance.now();
  if (STATE.host === me.id){ if (pn - lastHb > 1000){ lastHb = pn; net.setState({ hb: now }); } }
  else if ((!STATE.host || now - (STATE.hb || 0) > 3500) && pn - lastClaim > 1000){ lastClaim = pn; net.claimHost(); }
  // whoever is last in the room arranges for the room data to be deleted when they disconnect
  const solo = !liveRemotes().some(r => !r.isBot);
  if (solo !== soloOD){ soloOD = solo; net.soloCleanup(solo); }
}
let hostT = 0;
function hostTick(dt){
  hostT -= dt; if (hostT > 0) return; hostT = .25;
  if (net.joined) hostWatch();
  if (!isHost()){ if (BOTS.size){ for (const id of BOTS.keys()) net.removeActor(id); BOTS.clear(); } return; }
  const now = srvNow();
  if (!STATE.rd){ net.setState({ ph: 'play', end: now + ROUND, sr: 0, sb: 0, rd: 1, bots: wantBots, win: null }); return; }
  if (STATE.ph === 'play' && (now >= STATE.end || STATE.sr >= TARGET || STATE.sb >= TARGET)) net.setState({ ph: 'end', end: now + 9000, win: STATE.sr > STATE.sb ? 'r' : STATE.sb > STATE.sr ? 'b' : 't' });
  else if (STATE.ph === 'end' && now >= STATE.end) net.setState({ ph: 'play', end: now + ROUND, sr: 0, sb: 0, rd: (STATE.rd || 0) + 1, win: null });
  fillBots();
  itemT -= .25; if (itemT <= 0 && STATE.ph === 'play'){ itemT = 7; if (ITEMS.size < 5) spawnItem(); }
}
let itemT = 2;
function spawnItem(){
  for (let tries = 0; tries < 30; tries++){
    const x = Math.round(rnd(420, W - 420)), y = Math.round(rnd(140, H - 140));
    if (OBS.some(o => hyp(o.x - x, o.y - y) < o.r + 50) || [...ITEMS.values()].some(i => hyp(i.x - x, i.y - y) < 260)) continue;
    net.spawnItem({ id: uid(), x, y, k: pick(ITEMK), b: pick(['t42', 't46', 't50']) }); return;
  }
}
function onState(){
  if (STATE.rd !== lastRd){ const first = lastRd === -1; lastRd = STATE.rd; if (!first || mode === 'demo') roundReset(); }
  if (STATE.ph !== lastPh){ lastPh = STATE.ph; if (STATE.ph === 'end') showEnd(); else { $('#end').classList.add('hide'); if (mode === 'play' && STATE.rd > 1) play('start', .6); } }
}
function roundReset(){ SHOTS.clear(); resetSnow(); FEED.length = 0; for (const p of locals()){ p.k = p.d = 0; p.item = null; respawn(p); } if (isHost()){ net.clearItems(); itemT = 3; } }
