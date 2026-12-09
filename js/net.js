/* 눈덩이 대작전 — Firebase 실시간 동기화·위치 예측 */
const net = {
  joined: false, F: null, db: null, base: '', status: 'wait', url: '',
  ev(e){ if (!this.joined) return; const r = this.F.ref(this.db, `${this.base}/ev/${e.id}`); this.F.set(r, e).catch(() => {}); setTimeout(() => this.F.remove(r).catch(() => {}), 5000); },
  writeActor(p){ if (!this.joined) return; const r = this.F.ref(this.db, `${this.base}/players/${p.id}`); this.F.set(r, ser(p)).catch(() => {}); if (p.isBot && !p._od){ p._od = 1; this.F.onDisconnect(r).remove(); } },
  writeAll(list){ if (!this.joined) return; const up = {}; for (const p of list){ up[`players/${p.id}`] = ser(p); if (p.isBot && !p._od){ p._od = 1; this.F.onDisconnect(this.F.ref(this.db, `${this.base}/players/${p.id}`)).remove(); } } this.F.update(this.F.ref(this.db, this.base), up).catch(() => {}); },
  removeActor(id){ if (!this.joined) return; this.F.remove(this.F.ref(this.db, `${this.base}/players/${id}`)).catch(() => {}); },
  score(tm){ if (!this.joined){ STATE[tm === 'r' ? 'sr' : 'sb']++; return; } this.F.runTransaction(this.F.ref(this.db, `${this.base}/state/${tm === 'r' ? 'sr' : 'sb'}`), v => (v || 0) + 1).catch(() => {}); },
  spawnItem(it){ if (!this.joined){ ITEMS.set(it.id, it); return; } this.F.set(this.F.ref(this.db, `${this.base}/items/${it.id}`), { x: it.x, y: it.y, k: it.k, b: it.b }).catch(() => {}); },
  clearItems(){ if (!this.joined){ ITEMS.clear(); return; } this.F.remove(this.F.ref(this.db, `${this.base}/items`)).catch(() => {}); },
  async takeItem(id){
    if (!this.joined){ const ok = ITEMS.has(id); ITEMS.delete(id); return ok; }
    let got = false;
    try { await this.F.runTransaction(this.F.ref(this.db, `${this.base}/items/${id}`), cur => { if (cur === null){ got = false; return; } got = true; return null; }); } catch(e){ return false; }
    if (got) ITEMS.delete(id); return got;
  },
  claimHost(){
    if (!this.joined) return; const now = srvNow();
    this.F.runTransaction(this.F.ref(this.db, `${this.base}/state`), cur => { cur = cur || { rd: 0 }; if (cur.host && cur.host !== me.id && now - (cur.hb || 0) < 3500) return; cur.host = me.id; cur.hb = now; return cur; }).catch(() => {});
  },
  soloCleanup(on){
    if (!this.joined) return;
    for (const p of ['state', 'items', 'ev']){ const od = this.F.onDisconnect(this.F.ref(this.db, `${this.base}/${p}`)); (on ? od.remove() : od.cancel()).catch(() => {}); }
  },
  setState(o){ if (!this.joined){ Object.assign(STATE, o); onState(); return; } this.F.update(this.F.ref(this.db, `${this.base}/state`), o).catch(() => {}); }
};
const ser = p => ({ n: p.n, s: p.skin, tm: p.team, x: Math.round(p.x), y: Math.round(p.y), a: +p.a.toFixed(2), f: +p.f.toFixed(2), hp: Math.round(p.hp), r: p.rolling ? +p.ballR.toFixed(1) : 0, al: p.alive ? 1 : 0, k: p.k, d: p.d, sh: p.shield, j: p.j, b: p.isBot ? 1 : 0, am: p.ammo, sc: p.scoopT > 0 ? 1 : 0, st: p.stun, mt: p.mitten || 0, fs: p.fast || 0, it: p.item || null, tr: p.triple | 0, nb: !p.isBot && p === me && !wantBots ? 1 : 0, vx: Math.round(p.alive ? p.vx + p.kx : 0), vy: Math.round(p.alive ? p.vy + p.ky : 0), t: srvNow() });
function setNet(cls, txt){ const el = $('#net'); el.className = cls; el.querySelector('span').textContent = txt; }
async function connect(){
  try {
    const [A, D] = await Promise.all([import(`https://www.gstatic.com/firebasejs/${FBV}/firebase-app.js`), import(`https://www.gstatic.com/firebasejs/${FBV}/firebase-database.js`)]);
    const app = A.initializeApp(FB);
    for (const url of DB_URLS){
      try {
        const db = D.getDatabase(app, url);
        const ok = await new Promise(res => { let un = () => {}; const t = setTimeout(() => { un(); res(false); }, 4500); un = D.onValue(D.ref(db, '.info/connected'), s => { if (s.val()){ clearTimeout(t); un(); res(true); } }); });
        if (!ok){ D.goOffline(db); continue; }
        const pr = D.ref(db, `${ROOT}/_ping/${uid()}`);
        await Promise.race([D.set(pr, 1), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 4000))]); await D.remove(pr);
        D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { OFF = s.val() || 0; });
        net.F = D; net.db = db; net.url = url; net.status = 'on'; setNet('on', '온라인 · 친구와 같은 방 코드로 만나요'); return;
      } catch(e){ if (String(e).includes('PERMISSION')){ net.status = 'rules'; } }
    }
  } catch(e){}
  if (net.status !== 'rules') net.status = 'off';
  setNet('off', net.status === 'rules' ? 'DB 규칙 설정 필요 · 오프라인 봇전' : '오프라인 · 봇과 연습 모드');
}
const connecting = connect();

async function joinOnline(code){
  const D = net.F, db = net.db; net.base = `${ROOT}/${code}`;
  const ps = (await D.get(D.ref(db, `${net.base}/players`))).val() || {};
  let st = (await D.get(D.ref(db, `${net.base}/state`))).val();
  const now = srvNow();
  soloOD = null;
  const live = Object.values(ps).filter(p => p && p.al !== undefined && typeof p.t === 'number' && now - p.t < 10000);
  // leftover data from a room everyone abandoned: wipe it and start fresh
  if (st && !live.length && !roomAlive(st) && st.own !== CLIENT){ await D.remove(D.ref(db, `${net.base}/state`)).catch(() => {}); await D.remove(D.ref(db, `${net.base}/items`)).catch(() => {}); st = null; }
  const cnt = t => live.filter(p => p.tm === t && !p.b).length * 10 + live.filter(p => p.tm === t).length;
  me.team = cnt('r') <= cnt('b') ? 'r' : 'b'; me.j = now;
  if (st){ STATE = { ...STATE, ...st }; } else { STATE = { ph: 'play', end: 0, sr: 0, sb: 0, rd: 0, bots: wantBots }; }
  lastRd = STATE.rd || 0; lastPh = '';
  net.joined = true;
  respawn(me);
  const meRef = D.ref(db, `${net.base}/players/${me.id}`);
  D.onDisconnect(meRef).remove(); await D.set(meRef, ser(me));
  const pRef = D.ref(db, `${net.base}/players`);
  const up = (s) => onPlayer(s.key, s.val());
  D.onChildAdded(pRef, up); D.onChildChanged(pRef, up);
  D.onChildRemoved(pRef, s => { if (s.key === me.id && net.joined){ D.set(meRef, ser(me)); D.onDisconnect(meRef).remove(); return; } const gone = REMOTES.get(s.key); if (gone && !gone.isBot && mode === 'play') toast(`${gone.n} 님이 나갔어요`); REMOTES.delete(s.key); });
  D.onValue(D.ref(db, `${net.base}/items`), s => { const v = s.val() || {}; for (const id of [...ITEMS.keys()]) if (!(id in v)) ITEMS.delete(id); for (const id in v){ const o = v[id]; if (!o || typeof o.x !== 'number') continue; if (!ITEMS.has(id)) ITEMS.set(id, { id, x: o.x, y: o.y, k: ITEMK.includes(o.k) ? o.k : 'triple', b: ['t42','t46','t50'].includes(o.b) ? o.b : 't42' }); } });
  D.onValue(D.ref(db, `${net.base}/state`), s => { const v = s.val(); if (v){ STATE = { ...STATE, ...v }; onState(); } else if (net.joined){ STATE.host = null; STATE.hb = 0; STATE.rd = 0; } });
  D.onChildAdded(D.query(D.ref(db, `${net.base}/ev`), D.orderByChild('t'), D.startAt(now - 1500)), s => { const e = s.val(); if (!e || seen.has(e.id)) return; seen.add(e.id); handle(e); });
  setInterval(async () => { if (!isHost()) return; try { const old = await D.get(D.query(D.ref(db, `${net.base}/ev`), D.orderByChild('t'), D.endAt(srvNow() - 20000))); old.forEach(c => { D.remove(c.ref); }); } catch(e){} }, 20000);
}
const INTERP = 100;
function onPlayer(id, v){
  if (!v || (me && id === me.id) || BOTS.has(id)) return;
  let r = REMOTES.get(id);
  if (!r){ r = newActor({ id }); REMOTES.set(id, r); r.x = v.x; r.y = v.y; r.a = v.a || 0; r.f = v.f || 0; if (!v.b && mode === 'play' && typeof joinedAt === 'number' && joinedAt && performance.now() - joinedAt > 1500){ toast(`${clean(v.n) || '친구'} 님이 들어왔어요`); play('ok', .5, 1.2); } }
  const wasAlive = r.alive;
  r.seen = performance.now();
  Object.assign(r, { n: clean(v.n) || '눈사람', skin: clamp(v.s | 0, 0, SKINS.length - 1), team: v.tm === 'b' ? 'b' : 'r', hp: v.hp, alive: !!v.al, k: v.k | 0, d: v.d | 0, shield: v.sh || 0, j: v.j || 0, isBot: !!v.b, ammo: v.am | 0, scoopT: v.sc ? .1 : 0, stun: v.st || 0, mitten: v.mt || 0, fast: v.fs || 0, item: ITEMK.includes(v.it) ? v.it : null, triple: v.tr | 0, nb: !!v.nb });
  if (!v.r && r.rolling){ r.rolling = false; r.ballR = 0; }
  if (v.r){ r.rolling = true; r.ballR = v.r; }
  const now = srvNow(), t = typeof v.t === 'number' ? v.t : now, b = r.buf, last = b[b.length - 1];
  if (last && t <= last.t) return;
  const lag = now - t; r.off = r.off === undefined ? lag : (lag < r.off ? lag : r.off + (lag - r.off) * .03);
  const snap = { t, x: v.x, y: v.y, vx: v.vx || 0, vy: v.vy || 0, a: v.a || 0, f: v.f || 0 };
  if ((!wasAlive && r.alive) || (last && hyp(v.x - last.x, v.y - last.y) > 260)){ b.length = 0; r.x = v.x; r.y = v.y; }
  b.push(snap); if (b.length > 24) b.shift();
}
function remoteTick(r, dt){
  r.flash = Math.max(0, r.flash - dt);
  const b = r.buf; if (!b.length) return;
  const st = srvNow() - (r.off || 0) - INTERP;
  let x, y, a, f, vx, vy;
  if (st <= b[0].t){ ({ x, y, a, f, vx, vy } = b[0]); }
  else if (st >= b[b.length - 1].t){
    const l = b[b.length - 1], e = Math.min(st - l.t, 160) / 1000; vx = l.vx; vy = l.vy; a = l.a; f = l.f;
    const q = { x: l.x + vx * e, y: l.y + vy * e }; if (e > 0) collide(q, PR); x = q.x; y = q.y;
  } else {
    let i = b.length - 2; while (i > 0 && b[i].t > st) i--;
    const p0 = b[i], p1 = b[i + 1], T = (p1.t - p0.t) / 1000, u = clamp((st - p0.t) / (p1.t - p0.t), 0, 1), u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    if (T > .4){ x = lerp(p0.x, p1.x, u); y = lerp(p0.y, p1.y, u); }
    else { x = h00 * p0.x + h10 * T * p0.vx + h01 * p1.x + h11 * T * p1.vx; y = h00 * p0.y + h10 * T * p0.vy + h01 * p1.y + h11 * T * p1.vy; }
    a = angLerp(p0.a, p1.a, u); f = angLerp(p0.f, p1.f, u); vx = lerp(p0.vx, p1.vx, u); vy = lerp(p0.vy, p1.vy, u);
  }
  const ox = r.x, oy = r.y, k = Math.min(1, dt * 30);
  r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.a = angLerp(r.a, a, Math.min(1, dt * 30)); r.f = angLerp(r.f, f, Math.min(1, dt * 30));
  r.pvx = vx; r.pvy = vy;
  const moved = hyp(r.x - ox, r.y - oy);
  if (!r.alive) return;
  if (r.rolling && moved > .05){ r.ballRot += moved / r.ballR; r.rollAcc += moved; if (r.rollAcc > 6){ r.rollAcc = 0; const bp = ballPos(r); dig(bp.x, bp.y, r.ballR * .9, .38); } }
  if (moved < 40) steps(r, moved);
}
let syncT = 0;
function netSync(dt){ if (!net.joined) return; syncT -= dt; if (syncT > 0) return; syncT = 1 / 20; net.writeAll([me, ...BOTS.values()]); }
