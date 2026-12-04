/* 눈덩이 대작전 — Firebase 실시간 동기화·위치 예측 */
const net = {
  joined: false, F: null, db: null, base: '', status: 'wait', url: '',
  ev(e){ if (!this.joined) return; const r = this.F.ref(this.db, `${this.base}/ev/${e.id}`); this.F.set(r, e).catch(() => {}); setTimeout(() => this.F.remove(r).catch(() => {}), 5000); },
  writeActor(p){ if (!this.joined) return; const r = this.F.ref(this.db, `${this.base}/players/${p.id}`); this.F.set(r, ser(p)).catch(() => {}); if (p.isBot && !p._od){ p._od = 1; this.F.onDisconnect(r).remove(); } },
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
  setState(o){ if (!this.joined){ Object.assign(STATE, o); onState(); return; } this.F.update(this.F.ref(this.db, `${this.base}/state`), o).catch(() => {}); }
};
const ser = p => ({ n: p.n, s: p.skin, tm: p.team, x: Math.round(p.x), y: Math.round(p.y), a: +p.a.toFixed(2), f: +p.f.toFixed(2), hp: Math.round(p.hp), r: p.rolling ? +p.ballR.toFixed(1) : 0, al: p.alive ? 1 : 0, k: p.k, d: p.d, sh: p.shield, j: p.j, b: p.isBot ? 1 : 0, am: p.ammo, sc: p.scoopT > 0 ? 1 : 0, st: p.stun, mt: p.mitten || 0, fs: p.fast || 0, it: p.item || null, tr: p.triple | 0, vx: Math.round(p.alive ? p.vx + p.kx : 0), vy: Math.round(p.alive ? p.vy + p.ky : 0), t: srvNow() });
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
  const st = (await D.get(D.ref(db, `${net.base}/state`))).val();
  const now = srvNow();
  const live = Object.values(ps).filter(p => p && p.al !== undefined);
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
  D.onChildRemoved(pRef, s => { if (s.key === me.id && net.joined){ D.set(meRef, ser(me)); D.onDisconnect(meRef).remove(); return; } REMOTES.delete(s.key); });
  D.onValue(D.ref(db, `${net.base}/items`), s => { const v = s.val() || {}; for (const id of [...ITEMS.keys()]) if (!(id in v)) ITEMS.delete(id); for (const id in v){ const o = v[id]; if (!o || typeof o.x !== 'number') continue; if (!ITEMS.has(id)) ITEMS.set(id, { id, x: o.x, y: o.y, k: ITEMK.includes(o.k) ? o.k : 'triple', b: ['t42','t46','t50'].includes(o.b) ? o.b : 't42' }); } });
  D.onValue(D.ref(db, `${net.base}/state`), s => { const v = s.val(); if (v){ STATE = { ...STATE, ...v }; onState(); } });
  D.onChildAdded(D.query(D.ref(db, `${net.base}/ev`), D.orderByChild('t'), D.startAt(now - 1500)), s => { const e = s.val(); if (!e || seen.has(e.id)) return; seen.add(e.id); handle(e); });
  setInterval(async () => { if (!isHost()) return; try { const old = await D.get(D.query(D.ref(db, `${net.base}/ev`), D.orderByChild('t'), D.endAt(srvNow() - 20000))); old.forEach(c => { D.remove(c.ref); }); } catch(e){} }, 20000);
}
function onPlayer(id, v){
  if (!v || (me && id === me.id) || BOTS.has(id)) return;
  let r = REMOTES.get(id);
  if (!r){ r = newActor({ id }); REMOTES.set(id, r); r.x = v.x; r.y = v.y; }
  const wasAlive = r.alive;
  Object.assign(r, { n: clean(v.n) || '눈사람', skin: clamp(v.s | 0, 0, SKINS.length - 1), team: v.tm === 'b' ? 'b' : 'r', hp: v.hp, alive: !!v.al, k: v.k | 0, d: v.d | 0, shield: v.sh || 0, j: v.j || 0, isBot: !!v.b, ammo: v.am | 0, scoopT: v.sc ? .1 : 0, stun: v.st || 0, mitten: v.mt || 0, fast: v.fs || 0, item: ITEMK.includes(v.it) ? v.it : null, triple: v.tr | 0 });
  if (!v.r && r.rolling){ r.rolling = false; r.ballR = 0; }
  if (v.r){ r.rolling = true; r.ballR = v.r; }
  const t = typeof v.t === 'number' ? Math.min(v.t, srvNow()) : srvNow();
  if (r.net && t < r.net.t) return;
  r.net = { t, x: v.x, y: v.y, vx: v.vx || 0, vy: v.vy || 0, a: v.a || 0, f: v.f || 0 };
  if ((!wasAlive && r.alive) || hyp(v.x - r.x, v.y - r.y) > 220){ r.x = v.x; r.y = v.y; r.a = v.a; r.f = v.f; }
}
// dead reckoning: extrapolate from the newest snapshot with its velocity, then glide the drawn position onto it
function remoteTick(r, dt){
  r.flash = Math.max(0, r.flash - dt);
  const n = r.net; if (!n) return;
  const age = clamp((srvNow() - n.t) / 1000, 0, .3);
  const q = { x: n.x + n.vx * age, y: n.y + n.vy * age }; if (age > 0) collide(q, PR);
  const ox = r.x, oy = r.y, k = Math.min(1, dt * 16);
  r.x += (q.x - r.x) * k; r.y += (q.y - r.y) * k;
  r.a = angLerp(r.a, n.a, Math.min(1, dt * 20)); r.f = angLerp(r.f, n.f, Math.min(1, dt * 20));
  r.pvx = n.vx; r.pvy = n.vy;
  const moved = hyp(r.x - ox, r.y - oy);
  if (!r.alive) return;
  if (r.rolling && moved > .05){ r.ballRot += moved / r.ballR; r.rollAcc += moved; if (r.rollAcc > 6){ r.rollAcc = 0; const bp = ballPos(r); dig(bp.x, bp.y, r.ballR * .9, .38); } }
  if (moved < 40) steps(r, moved);
}
let syncT = 0;
function netSync(dt){ if (!net.joined) return; syncT -= dt; if (syncT > 0) return; syncT = 1 / 20; net.writeActor(me); for (const b of BOTS.values()) net.writeActor(b); }
