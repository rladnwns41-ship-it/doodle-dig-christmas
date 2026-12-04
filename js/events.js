/* 눈덩이 대작전 — 네트워크 이벤트 처리 */
const seen = new Set();
function emit(e, skipLocal){ e.id = e.id && e.k === 'shot' ? 'e' + e.id : uid(); e.t = srvNow(); seen.add(e.id); if (!skipLocal) handle(e); net.ev(e); }
function handle(e){
  if (e.k === 'shot'){ addShot({ ...e, id: e.id.startsWith('e') ? e.id.slice(1) : e.id }); return; }
  if (e.k === 'pick'){ ITEMS.forEach((it, id) => { if (it.x === e.x && it.y === e.y) ITEMS.delete(id); }); for (let i = 0; i < 8; i++) part({ img: SPARK, x: e.x, y: e.y, vx: rnd(-120, 120), vy: rnd(-120, 120), size: rnd(14, 22), life: .5, grow: .5 }); playAt('ok', e.x, e.y, .5, 1.2); return; }
  if (e.k === 'use'){ const a = findActor(e.p); if (a){ a.useK = e.it; a.useT = 1.2; if (e.it === 'cocoa') a.hp = 100; playAt(e.it === 'giant' ? 'big' : 'confirm' in SFX ? 'confirm' : 'ok', a.x, a.y, .5, e.it === 'giant' ? .6 : 1.4); for (let i = 0; i < 10; i++) part({ img: e.it === 'cocoa' ? PUFF2 : SPARK, x: a.x, y: a.y, vx: rnd(-90, 90), vy: rnd(-90, 90), size: rnd(12, 20), life: .5, grow: 1 }); } return; }
  if (e.k === 'emo'){ const a = findActor(e.p); if (a){ a.emo = e.e; a.emoT = 2.4; playAt('click', a.x, a.y, .4, 1.3); } return; }
  if (e.k === 'blk'){ SHOTS.delete(e.sid); if (!PUFFED.has(e.sid)){ puff(e.x, e.y, e.s * .8); playAt('hit', e.x, e.y, .5, .8); } const a = findActor(e.v); if (a && isLocalId(a.id) && a.rolling) a.ballR = Math.max(SR + 2, a.ballR - e.s * .5); return; }
  if (e.k === 'ko'){
    const o = findActor(e.o), v = findActor(e.v); if (o && isLocalId(o.id)) o.k++;
    if (v && !isLocalId(v.id)){ v.alive = false; v.deadAt = srvNow(); v.rolling = false; }
    FEED.unshift({ a: o ? o.n : '?', at: e.otm, b: v ? v.n : '?', bt: e.otm === 'r' ? 'b' : 'r', big: !!e.big, t: 5 }); FEED.length = Math.min(FEED.length, 5);
    playAt('ko', e.x, e.y, .55, 1.1);
    for (let i = 0; i < 10; i++) part({ img: STAR, x: e.x, y: e.y, vx: rnd(-160, 160), vy: rnd(-160, 160), size: rnd(10, 18), life: rnd(.4, .8), grow: 0 });
    if (me && e.o === me.id && mode === 'play'){ hitMark = .35; hitMarkBig = true; play('tick', .9, .8); }
    return;
  }
  if (e.k !== 'hit') return;
  SHOTS.delete(e.sid);
  const big = e.s > 22, pre = PUFFED.has(e.sid);
  if (!pre || e.sp){ puff(e.x, e.y, Math.max(8, e.s * (e.sp ? .6 : 1)), big && !e.sp); if (!e.sp) playAt(big ? 'big' : 'hit', e.x, e.y, big ? 1 : .7, big ? .75 : 1); }
  const v = findActor(e.v);
  if (v) v.flash = .18;
  if (e.sh){ part({ img: SPARK, x: e.x, y: e.y, size: 50, life: .3, grow: 1.5, vr: 0 }); return; }
  if (e.dmg > 0) NUMS.push({ x: e.x + rnd(-8, 8), y: e.y - 20, v: e.dmg, t: 0, big: e.dmg >= 40 });
  if (me && e.o === me.id && mode === 'play'){ hitMark = .3; hitMarkBig = false; play('tick', .5, 1.3); }
  if (me && e.v === me.id) shake = Math.max(shake, 4 + e.dmg * .12);
  if (v && isLocalId(v.id)) applyDamage(v, e);
}
function emote(n){ if (!me || !me.alive) return; emit({ k: 'emo', p: me.id, e: EMO[n] }); }
