/* 눈덩이 대작전 — 이동·굴리기·던지기·아이템·피격 판정 */
function stepActor(p, inp, dt){
  const now = srvNow();
  if (!p.alive){ if (now >= p.respawnAt && STATE.ph !== 'end'){ respawn(p); if (p === me) play('ok', .6); } return; }
  p.cd -= dt; p.flash = Math.max(0, p.flash - dt);
  let mx = inp.mx, my = inp.my; const ml = hyp(mx, my); if (ml > 1){ mx /= ml; my /= ml; }
  const stunned = now < p.stun; if (stunned){ mx = my = 0; }
  p.a = inp.look ?? inp.aim; p.aimA = inp.aim;
  if (p.scoopT > 0){ p.scoopT -= dt; if (p.scoopT <= 0){ p.ammo = Math.min(MAXAMMO, p.ammo + 3); const sx = p.x + cos(p.a) * 16, sy = p.y + sin(p.a) * 16; dig(sx, sy, 24, .75); puff(sx, sy, 6); } }
  if (!stunned && (inp.scoop || (inp.fire && p.ammo <= 0)) && !p.rolling && p.scoopT <= 0 && p.ammo < MAXAMMO && p.cd <= 0){
    if (depthAt(p.x + cos(p.a) * 16, p.y + sin(p.a) * 16) > .18){ p.scoopT = .42; playAt('scoop', p.x, p.y, .7); } else if (p === me) noSnowT = .9;
  }
  if (!stunned && inp.roll && !p.rolling && p.scoopT <= 0 && p.cd <= 0){ p.rolling = true; p.ballR = SR + 3; p.f = ml > .1 ? Math.atan2(my, mx) : p.a; p.rollAcc = 0; }
  if (p.rolling && (!inp.roll || inp.fire) && !stunned) launch(p);
  const t = p.rolling ? (p.ballR - SR) / (MAXR - SR) : 0;
  if (inp.use && p.item && !stunned) useItem(p);
  const sp = 250 * (p.rolling ? 1 - .55 * t : 1) * (p.scoopT > 0 ? .3 : 1) * (now < p.fast ? 1.35 : 1);
  const k = Math.min(1, dt * 12); p.vx = lerp(p.vx, mx * sp, k); p.vy = lerp(p.vy, my * sp, k);
  const ox = p.x, oy = p.y;
  p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt; const kd = Math.exp(-dt * 7); p.kx *= kd; p.ky *= kd;
  collide(p, PR);
  if (p.rolling){
    if (ml > .1) p.f = angLerp(p.f, Math.atan2(my, mx), Math.min(1, dt * 7));
    const b = ballPos(p), q = { x: b.x, y: b.y }; collide(q, p.ballR); p.x += q.x - b.x; p.y += q.y - b.y; collide(p, PR);
  }
  const moved = hyp(p.x - ox, p.y - oy);
  if (p.rolling && moved > .05){
    const b = ballPos(p), dp = depthAt(b.x, b.y);
    p.ballR = Math.min(MAXR, p.ballR + moved * .024 * dp); p.ballRot += moved / p.ballR; p.rollAcc += moved;
    if (p.rollAcc > 6){ p.rollAcc = 0; dig(b.x, b.y, p.ballR * .9, .38); }
  }
  if (!stunned && inp.fire && !p.rolling && p.cd <= 0 && p.scoopT <= 0 && p.ammo > 0) throwSmall(p);
  if (!p.item) for (const it of ITEMS.values()){ if (!it.busy && hyp(it.x - p.x, it.y - p.y) < PR + 26){ tryPick(p, it); break; } }
  if (now < p.fast && Math.random() < dt * 14) part({ img: PUFF2, x: p.x - cos(p.a) * 14, y: p.y - sin(p.a) * 14, size: 14, life: .4, grow: 1.2, alpha: .7 });
  if (p.hp < 100 && now - p.hurtAt > 5000) p.hp = Math.min(100, p.hp + 7 * dt);
  steps(p, moved);
}
function steps(p, moved){
  p.stepAcc += moved;
  if (p.stepAcc > 30){ p.stepAcc = 0; p.stepSide *= -1; footprint(p.x, p.y, p.rolling ? p.f : p.a, p.stepSide);
    if (depthAt(p.x, p.y) > .2) playAt('step', p.x, p.y, p === me ? .35 : .22); }
}
function fireShot(p, x, y, a, s){
  const sh = { id: uid(), x: Math.round(x), y: Math.round(y), a: +a.toFixed(3), s: +s.toFixed(1), o: p.id, tm: p.team, t0: srvNow() };
  addShot(sh); emit({ k: 'shot', ...sh }, true);
  playAt(s > 20 ? 'big' : 'pop', x, y, s > 20 ? .5 : .35, s > 20 ? .7 : 1.4);
}
function throwSmall(p){
  const mit = srvNow() < p.mitten; if (!mit) p.ammo--; p.cd = mit ? .12 : .28;
  const hx = p.x + cos(p.a) * (PR + 6) + cos(p.a + PI / 2) * 6, hy = p.y + sin(p.a) * (PR + 6) + sin(p.a + PI / 2) * 6;
  const sa = p.aimA ?? p.a; if (p.triple > 0){ p.triple--; for (const da of [-.2, 0, .2]) fireShot(p, hx, hy, sa + da, SR); } else fireShot(p, hx, hy, sa, SR);
}
function useItem(p){
  const k = p.item; p.item = null; const now = srvNow();
  if (k === 'giant'){ if (p.rolling) p.ballR = MAXR; else { p.f = p.a; p.rolling = true; p.ballR = MAXR; p.rollAcc = 0; launch(p); } }
  else if (k === 'triple') p.triple = 8;
  else if (k === 'mitten'){ p.mitten = now + 7000; p.ammo = MAXAMMO; }
  else if (k === 'cocoa'){ p.hp = 100; p.fast = now + 6000; }
  emit({ k: 'use', p: p.id, it: k });
}
function tryPick(p, it){
  it.busy = true;
  net.takeItem(it.id).then(ok => { it.busy = false; if (!ok || p.item || !p.alive) return; p.item = it.k; emit({ k: 'pick', p: p.id, x: it.x, y: it.y }); });
}
function launch(p){ const b = ballPos(p); const s = p.ballR; p.rolling = false; p.ballR = 0; p.cd = .45; fireShot(p, b.x, b.y, p.aimA ?? p.a, Math.max(SR, s)); }
function addShot(e){
  if (SHOTS.has(e.id)) return;
  const P = shotP(e.s), dx = cos(e.a), dy = sin(e.a);
  SHOTS.set(e.id, { ...e, P, dx, dy, maxD: Math.min(P.range, rayDist(e.x, e.y, dx, dy, e.s)), prevD: 0, cx: e.x, cy: e.y, rot: 0 });
}
const isLocalId = id => (me && mode === 'play' && id === me.id) || BOTS.has(id);
const PUFFED = new Set();
function updShots(dt){
  const now = srvNow(), A = actors();
  for (const s of SHOTS.values()){
    const d = clamp((now - s.t0) / 1000 * s.P.speed, 0, s.maxD);
    const px = s.x + s.dx * s.prevD, py = s.y + s.dy * s.prevD, nx = s.x + s.dx * d, ny = s.y + s.dy * d;
    const own = isLocalId(s.o);
    let hit = false;
    for (const v of A){
      if (!v.alive || v.team === s.tm) continue;
      if (v.rolling){ const b = ballPos(v); if (segDist(px, py, nx, ny, b.x, b.y) < v.ballR + s.s * .8){
        hit = true; SHOTS.delete(s.id);
        if (own) emit({ k: 'blk', sid: s.id, v: v.id, x: Math.round(b.x), y: Math.round(b.y), s: s.s });
        else { PUFFED.add(s.id); puff(b.x, b.y, s.s * .8); }
        break; } }
      if (segDist(px, py, nx, ny, v.x, v.y) < PR + s.s + 6){
        hit = true; SHOTS.delete(s.id);
        if (own){ resolveHit(v, s, nx, ny, false); if (s.s >= 26) splashFrom(s, nx, ny, v.id); }
        else { PUFFED.add(s.id); puff(nx, ny, Math.max(8, s.s), s.s > 22); playAt(s.s > 22 ? 'big' : 'hit', nx, ny, s.s > 22 ? 1 : .7, s.s > 22 ? .75 : 1); }
        break; }
    }
    if (s.P.roll){ for (let q = s.prevD; q < d; q += 8) dig(s.x + s.dx * q, s.y + s.dy * q, s.s * .85, .45); s.rot += (d - s.prevD) / s.s; }
    s.prevD = d; s.cx = nx; s.cy = ny;
    if (hit) continue;
    if (d >= s.maxD - .01){ SHOTS.delete(s.id); impact(s, nx, ny, own); }
  }
}
function impact(s, x, y, own){
  puff(x, y, s.s, s.s > 22);
  playAt(s.s > 22 ? 'big' : 'hit', x, y, s.s > 22 ? .9 : .4, s.s > 22 ? .8 : 1.2);
  if (own && s.s >= 26) splashFrom(s, x, y, null);
}
function splashFrom(s, x, y, skip){
  for (const v of actors()){ if (v.id !== skip && v.alive && v.team !== s.tm && hyp(v.x - x, v.y - y) < s.s * 2.4) resolveHit(v, { ...s, id: s.id + 's' + v.id }, x, y, true); }
}
// thrower decides the hit (what you see is what you hit); victim applies the damage
function resolveHit(v, s, x, y, splash){
  const P = shotP(s.s), sh = srvNow() < v.shield ? 1 : 0, dmg = sh ? 0 : Math.round(P.dmg * (splash ? .45 : 1));
  const ang = splash ? Math.atan2(v.y - y, v.x - x) : s.a;
  emit({ k: 'hit', sid: s.id, v: v.id, o: s.o, otm: s.tm, x: Math.round(x), y: Math.round(y), s: s.s, dmg, sp: splash ? 1 : 0, sh, a: +ang.toFixed(2) });
}
function applyDamage(v, e){
  if (!v.alive || e.dmg <= 0 || srvNow() < v.shield) return;
  const P = shotP(e.s);
  v.hp -= e.dmg; v.hurtAt = srvNow(); v.flash = .18;
  const kb = (e.sp ? .55 : 1) * (70 + 540 * P.t); v.kx += cos(e.a) * kb; v.ky += sin(e.a) * kb;
  if (P.t >= .45) v.stun = srvNow() + (e.sp ? 250 : 600);
  if (v.rolling && e.dmg >= 25){ const b = ballPos(v); puff(b.x, b.y, v.ballR * .7); v.rolling = false; v.ballR = 0; }
  if (v.hp <= 0){
    v.hp = 0; v.alive = false; v.respawnAt = srvNow() + RESPAWN; v.deadAt = srvNow(); v.d++; v.rolling = false; v.ballR = 0; v.scoopT = 0;
    if (STATE.ph === 'play') net.score(e.otm);
    emit({ k: 'ko', v: v.id, o: e.o, otm: e.otm, x: Math.round(v.x), y: Math.round(v.y), big: e.s > 22 ? 1 : 0 });
  }
}
