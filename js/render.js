/* 눈덩이 대작전 — 월드·HUD 렌더링·카메라 */
let DPR = 1, qScale = 1, perfAcc = 0, perfN = 0; const dpr = () => DPR;
let VW = 0, VH = 0, vign = null;
function resize(){
  VW = innerWidth; VH = innerHeight; DPR = Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (VW * VH))) * qScale); cv.width = VW * dpr() | 0; cv.height = VH * dpr() | 0;
  vign = document.createElement('canvas'); vign.width = 256; vign.height = 256; const x = vign.getContext('2d');
  const g = x.createRadialGradient(128, 128, 70, 128, 128, 182); g.addColorStop(0, 'rgba(23,58,94,0)'); g.addColorStop(1, 'rgba(23,58,94,.38)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
}
addEventListener('resize', resize); resize();
const GRASS = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.drawImage(IMG.t17, 0, 0); x.fillStyle = 'rgba(214,236,226,.42)'; x.fillRect(0, 0, 128, 128); return c; })();
const GLOW = {}; for (const t of ['r', 'b']){ const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'), g = x.createRadialGradient(80, 80, 5, 80, 80, 80); g.addColorStop(0, TEAM[t].c + '30'); g.addColorStop(1, TEAM[t].c + '00'); x.fillStyle = g; x.fillRect(0, 0, 160, 160); GLOW[t] = c; }
grassPat = ctx.createPattern(GRASS, 'repeat'); const outerPat = ctx.createPattern(IMG.rts01, 'repeat');
function drawFence(vis){
  const o = -12, P = IMG.fence_p, Hh = IMG.fence_h, V = IMG.fence_v;
  ctx.globalAlpha = .16; ctx.fillStyle = '#14406a'; ctx.fillRect(o - 10, o + 6, W - 2 * o + 20, 18); ctx.fillRect(o + 6, o - 10, 18, H - 2 * o + 20); ctx.fillRect(o - 10, H - o + 6, W - 2 * o + 20, 12); ctx.fillRect(W - o + 6, o - 10, 12, H - 2 * o + 20); ctx.globalAlpha = 1;
  for (let x = o; x < W - o; x += 64){ const w = Math.min(64, W - o - x); if (vis(x + 32, o)) ctx.drawImage(Hh, 0, 0, w, 28, x, o - 14, w, 28); if (vis(x + 32, H - o)) ctx.drawImage(Hh, 0, 0, w, 28, x, H - o - 14, w, 28); }
  for (let y = o; y < H - o; y += 64){ const h = Math.min(64, H - o - y); if (vis(o, y + 32)) ctx.drawImage(V, 0, 0, 28, h, o - 14, y, 28, h); if (vis(W - o, y + 32)) ctx.drawImage(V, 0, 0, 28, h, W - o - 14, y, 28, h); }
  const posts = [];
  for (let x = o; x <= W - o + 1; x += (W - 2 * o) / 10){ posts.push([x, o], [x, H - o]); }
  for (let y = o + (H - 2 * o) / 6; y < H - o - 1; y += (H - 2 * o) / 6){ posts.push([o, y], [W - o, y]); }
  for (const [x, y] of posts) if (vis(x, y)){ ctx.drawImage(P, x - 20, y - 20, 40, 40); }
}
const FLAKES = Array.from({ length: innerWidth < 700 ? 70 : 120 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(.3, 1), p: rnd(0, 6.28) }));

function bakeRot(img, w, h, rot){ const s = Math.ceil(hyp(w, h)) * 2, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.translate(s / 2, s / 2); x.rotate(rot); x.drawImage(img, -w, -h, w * 2, h * 2); return c; }
function drawImg(img, x, y, w, h, rot, flip){ ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore(); }
function shadow(x, y, rx, ry, a){ ctx.globalAlpha = a; ctx.drawImage(SHADOW, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1; }
function drawBall(x, y, r, rot){ drawImg(BALL, x, y, r * 2, r * 2, rot); }
function drawActor(p, now){
  if (!p.alive){
    const t = clamp((now - (p.deadAt || now - 1000)) / 400, 0, 1);
    shadow(p.x + 3, p.y + 6, 26, 18, .18);
    ctx.globalAlpha = .9; drawImg(PUFF, p.x, p.y, 70 * t, 56 * t, .3); ctx.globalAlpha = 1;
    drawImg(BALL, p.x - 8, p.y - 4, 22 * t, 22 * t, 0); drawImg(BALL, p.x + 9, p.y + 3, 16 * t, 16 * t, 1);
    return;
  }
  const c = CH[p.skin] || CH[0], hold = p.rolling || p.ammo > 0, img = hold ? c.hold : c.stand, S = 1.32;
  const moving = hyp(p.vx, p.vy) > 20 || hyp(p.pvx, p.pvy) > 20; const bob = moving ? 1 + sin(now / 70) * .03 : 1;
  shadow(p.x + 4, p.y + 6, 24, 20, .2);
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.rotate(p.rolling ? p.f : p.a); ctx.scale(S * bob, S / bob);
  drawCh(ctx, img, -14, 0); if (p.flash > 0){ ctx.globalAlpha = Math.min(1, p.flash * 6); drawCh(ctx, hold ? c.fh : c.fs, -14, 0); ctx.globalAlpha = 1; }
  if (!p.rolling && p.ammo > 0 && p.scoopT <= 0) ctx.drawImage(BALL, 16, -1, 10, 10);
  ctx.restore();
  if (p.rolling){ const b = ballPos(p); shadow(b.x + p.ballR * .2, b.y + p.ballR * .35, p.ballR * 1.05, p.ballR * .8, .22); drawBall(b.x, b.y, p.ballR, p.ballRot); }
  if (now < p.shield){ ctx.globalAlpha = .45 + sin(now / 90) * .2; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, PR + 14, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (now < p.stun){ for (let i = 0; i < 3; i++){ const a = now / 160 + i * 2.1; drawImg(STAR, p.x + cos(a) * 18, p.y - 26 + sin(a) * 6, 16, 16, a); } }
  if (p.scoopT > 0){ ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(p.x, p.y, PR + 10, -PI / 2, -PI / 2 + (1 - p.scoopT / .42) * 2 * PI); ctx.stroke(); }
}
const LBL = new Map();
function nameTag(n, team){
  const key = n + '|' + team + '|' + (document.fonts && document.fonts.check ? document.fonts.check(`17px Jua`) : 0); let c = LBL.get(key); if (c) return c;
  const m = document.createElement('canvas').getContext('2d'); m.font = `34px ${FONT}`; const w = Math.ceil(m.measureText(n).width) + 20;
  c = document.createElement('canvas'); c.width = w; c.height = 50; const x = c.getContext('2d'); x.font = `34px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,.95)'; x.strokeText(n, w / 2, 26); x.fillStyle = TEAM[team].d; x.fillText(n, w / 2, 26);
  if (LBL.size > 80) LBL.clear(); LBL.set(key, c); return c;
}
function label(p, now){
  if (!p.alive) return;
  const y = p.y - 44;
  { const c = nameTag(p.n, p.team); ctx.drawImage(c, p.x - c.width / 4, y - 12.5, c.width / 2, 25); }
  const icons = []; if (p.item) icons.push([p.item, 1]); if (now < p.mitten) icons.push(['mitten', 0]); if (now < p.fast) icons.push(['cocoa', 0]); if (p.triple > 0) icons.push(['triple', 0]);
  if (icons.length){ const sz = 26, gap = 4, tw = icons.length * sz + (icons.length - 1) * gap; let ix = p.x - tw / 2 + sz / 2; const iy = y - 26 - (p.useT > 0 ? Math.sin(p.useT * 8) * 3 : 0);
    for (const [k, held] of icons){ ctx.fillStyle = held ? '#ffd54a' : 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(ix, iy, sz / 2 + 2, 0, 7); ctx.fill(); drawItemIcon(k, ix, iy, sz - 6); ix += sz + gap; } }
  if (p !== me){ const w = 40; ctx.fillStyle = 'rgba(23,58,94,.25)'; rr(p.x - w / 2, y + 11, w, 6, 3); ctx.fill(); ctx.fillStyle = p.hp > 35 ? TEAM[p.team].c : '#ffb020'; rr(p.x - w / 2, y + 11, w * clamp(p.hp / 100, 0, 1), 6, 3); ctx.fill(); }
  if (p.emoT > 0){ const s = Math.min(1, p.emoT * 5, (2.4 - p.emoT) * 8 + .4), ex = p.x + 30, ey = y - (icons.length ? 54 : 26);
    ctx.save(); ctx.translate(ex, ey); ctx.scale(s, s); ctx.fillStyle = '#fff'; rr(-22, -22, 44, 40, 12); ctx.fill(); ctx.beginPath(); ctx.moveTo(-12, 16); ctx.lineTo(-20, 26); ctx.lineTo(-2, 16); ctx.fill();
    ctx.imageSmoothingEnabled = false; ctx.drawImage(IMG[p.emo] || HEART, -16, -18, 32, 32); ctx.imageSmoothingEnabled = true; ctx.restore(); }
}
function drawItemIcon(k, x, y, s){
  if (k === 'mitten') drawImg(IMG.i_mitten, x, y, s, s, 0);
  else if (k === 'cocoa') drawImg(IMG.i_cocoa, x, y, s, s, 0);
  else if (k === 'giant'){ drawImg(BALL, x, y, s * 1.05, s * 1.05, 0); ctx.fillStyle = '#e8473d'; ctx.beginPath(); ctx.arc(x + s * .32, y - s * .32, s * .18, 0, 7); ctx.fill(); }
  else { drawImg(BALL, x - s * .28, y + s * .12, s * .5, s * .5, 0); drawImg(BALL, x + s * .28, y + s * .12, s * .5, s * .5, 0); drawImg(BALL, x, y - s * .2, s * .5, s * .5, 0); }
}
function rr(x, y, w, h, r){ ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function render(dt){
  const D = dpr(), now = srvNow();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sx = shake ? rnd(-shake, shake) : 0, sy = shake ? rnd(-shake, shake) : 0; shake = Math.max(0, shake - dt * 40);
  ctx.setTransform(D * cam.z, 0, 0, D * cam.z, D * (VW / 2 - cam.x * cam.z + sx), D * (VH / 2 - cam.y * cam.z + sy));
  const vx0 = cam.x - VW / 2 / cam.z - 140, vx1 = cam.x + VW / 2 / cam.z + 140, vy0 = cam.y - VH / 2 / cam.z - 140, vy1 = cam.y + VH / 2 / cam.z + 140;
  const vis = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
  if (vx0 + 140 < 0 || vy0 + 140 < 0 || vx1 - 140 > W || vy1 - 140 > H){ ctx.fillStyle = outerPat; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0); ctx.fillStyle = 'rgba(120,165,205,.16)'; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0); }
  const gx0 = Math.max(0, vx0 + 140), gy0 = Math.max(0, vy0 + 140), gx1 = Math.min(W, vx1 - 140), gy1 = Math.min(H, vy1 - 140);
  if (gx1 > gx0 && gy1 > gy0){ ctx.fillStyle = grassPat; ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    const sx0 = Math.floor(gx0 / 2), sy0 = Math.floor(gy0 / 2), sw = Math.min(SW - sx0, Math.ceil((gx1 - gx0) / 2) + 2), sh = Math.min(SH - sy0, Math.ceil((gy1 - gy0) / 2) + 2);
    ctx.drawImage(snowCv, sx0, sy0, sw, sh, sx0 * 2, sy0 * 2, sw * 2, sh * 2); }
  for (const t of ['r', 'b']){ const s = SPAWN[t]; if (vis(s.x, s.y) || hyp(s.x - cam.x, s.y - cam.y) < 1400) ctx.drawImage(GLOW[t], s.x - 320, s.y - 320, 640, 640); }
  for (const d of DECOR) if (vis(d.x, d.y)) drawImg(IMG[d.img], d.x, d.y, 90, 90, 0, d.flip);
  for (const it of ITEMS.values()){ if (!vis(it.x, it.y)) continue; const bob = sin(now / 260 + it.x) * 4, pu = .5 + sin(now / 220) * .5;
    shadow(it.x + 2, it.y + 12, 20, 10, .22); drawImg(IMG[it.b], it.x, it.y - 4 + bob * .5, 36, 36, sin(now / 400 + it.y) * .12);
    const iy = it.y - 46 + bob; ctx.fillStyle = 'rgba(23,58,94,.2)'; rr(it.x - 20, iy - 18, 40, 40, 14); ctx.fill(); ctx.fillStyle = '#fff'; rr(it.x - 20, iy - 21, 40, 40, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(it.x - 6, iy + 18); ctx.lineTo(it.x, iy + 26); ctx.lineTo(it.x + 6, iy + 18); ctx.fill();
    drawItemIcon(it.k, it.x, iy - 1, 28); }
  for (const s of SHOTS.values()){ if (!vis(s.cx, s.cy)) continue; if (s.P.roll){ shadow(s.cx + s.s * .2, s.cy + s.s * .35, s.s * 1.05, s.s * .8, .22); drawBall(s.cx, s.cy, s.s, s.rot); } else shadow(s.cx, s.cy + 4, s.s * 1.1, s.s * .8, .2); }
  const A = actors().sort((a, b) => a.y - b.y);
  for (const p of A) if (vis(p.x, p.y)) drawActor(p, now);
  for (const s of SHOTS.values()){ if (s.P.roll || !vis(s.cx, s.cy)) continue; const u = s.prevD / s.P.range, z = 4 * s.P.hmax * u * (1 - u) + 6; drawBall(s.cx, s.cy - z, s.s, 0); }
  for (const o of OBS){ if (!vis(o.x, o.y)) continue; if (o.tree){ shadow(o.x + 10, o.y + 14, 62, 54, .2); const c = o.baked || (o.baked = bakeRot(IMG[o.img], o.w, o.h, o.rot)); ctx.drawImage(c, o.x - c.width / 4, o.y - c.height / 4, c.width / 2, c.height / 2); } else { shadow(o.x + 6, o.y + 8, o.w * .55, o.h * .5, .18); drawImg(IMG[o.img], o.x, o.y, o.w, o.h, 0, o.flip); } }
  drawFence(vis);
  for (const p of PARTS){ if (!vis(p.x, p.y)) continue; const k = p.life / p.max, s = p.size * (1 + (1 - k) * p.grow); ctx.globalAlpha = p.alpha * Math.min(1, k * 2.2); if (p.g) shadow(p.x, p.y + 2, s * .6, s * .45, .15 * ctx.globalAlpha); ctx.drawImage(p.img, p.x - s / 2, p.y - p.z - s / 2, s, s); }
  ctx.globalAlpha = 1;
  for (const p of A) if (vis(p.x, p.y)) label(p, now);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const n of NUMS){ const k = n.t / .9, y = n.y - 34 * Math.sqrt(k); ctx.globalAlpha = 1 - Math.max(0, k - .6) * 2.5; ctx.font = `${n.big ? 30 : 21}px ${FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = '#174f9e'; ctx.strokeText(n.v, n.x, y); ctx.fillStyle = n.big ? '#ffe066' : '#fff'; ctx.fillText(n.v, n.x, y); }
  ctx.globalAlpha = 1;
  if (mode === 'play' && me && me.alive){ aimGuide(now); lockMark(now); }
  ctx.setTransform(D, 0, 0, D, 0, 0);
  for (const f of FLAKES){ f.p += dt; f.y += dt * .045 * f.z; f.x += dt * (.012 + sin(f.p * .8) * .01) * f.z; if (f.y > 1.02){ f.y = -.02; f.x = Math.random(); } if (f.x > 1.02) f.x = -.02;
    const s = 3 + f.z * 6; ctx.globalAlpha = .35 + f.z * .5; ctx.drawImage(DOT, f.x * VW - s / 2, f.y * VH - s / 2, s, s); }
  ctx.globalAlpha = 1;
  if (mode === 'play' && me) hud(now);
}
function lockMark(now){
  const o = me.lock; if (!o || !o.alive) return;
  const r = PR + 14 + sin(now / 120) * 2, a0 = now / 600;
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++){ const a = a0 + i * PI / 2; ctx.strokeStyle = 'rgba(23,58,94,.35)'; ctx.beginPath(); ctx.arc(o.x, o.y + 1, r, a, a + .7); ctx.stroke(); ctx.strokeStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(o.x, o.y, r, a, a + .7); ctx.stroke(); }
}
function aimGuide(now){
  if (me.rolling){
    const b = ballPos(me), P = shotP(me.ballR), t = P.t, dx = cos(me.aimA ?? me.a), dy = sin(me.aimA ?? me.a), L = Math.min(P.range, rayDist(b.x, b.y, dx, dy, me.ballR));
    ctx.strokeStyle = t >= .99 ? '#ffd54a' : 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.setLineDash([2, 12]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x + dx * me.ballR, b.y + dy * me.ballR); ctx.lineTo(b.x + dx * L, b.y + dy * L); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(23,58,94,.25)'; ctx.beginPath(); ctx.arc(b.x, b.y, me.ballR + 9, 0, 7); ctx.stroke();
    ctx.strokeStyle = t >= .99 ? '#ffd54a' : t >= .45 ? '#ff8a3d' : '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, me.ballR + 9, -PI / 2, -PI / 2 + t * 2 * PI); ctx.stroke();
    ctx.font = `${15 + t * 12}px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = '#174f9e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(P.dmg, b.x, b.y + 1); ctx.fillStyle = t >= .99 ? '#ffe066' : '#fff'; ctx.fillText(P.dmg, b.x, b.y + 1);
  }
  if (noSnowT > 0){ ctx.globalAlpha = Math.min(1, noSnowT * 3); ctx.font = `16px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText('눈이 없어요', me.x, me.y + 42); ctx.fillStyle = '#174f9e'; ctx.fillText('눈이 없어요', me.x, me.y + 42); ctx.globalAlpha = 1; }
}
function pill(x, y, w, h, fill, r = h / 2){ ctx.fillStyle = 'rgba(23,58,94,.18)'; rr(x, y + 4, w, h, r); ctx.fill(); ctx.fillStyle = fill; rr(x, y, w, h, r); ctx.fill(); }
let MINI = null, toolsR = 106, toolsN = 0;
function toolsRight(){ if (--toolsN <= 0){ toolsN = 30; const t = document.getElementById('tools'); if (t && !t.classList.contains('hide')) toolsR = t.getBoundingClientRect().right; } return toolsR; }
function hud(now){
  const sm = VW < 600, top = 12;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const xs = VW < 400, bw = xs ? 48 : sm ? 58 : 78, tw = xs ? 70 : sm ? 80 : 104, cx = Math.max(VW / 2, toolsRight() + 10 + tw / 2 + bw + 12);
  const gp = xs ? 6 : 12; pill(cx - tw / 2 - gp - bw, top, bw, 46, TEAM.r.c, 16); pill(cx + tw / 2 + gp, top, bw, 46, TEAM.b.c, 16); pill(cx - tw / 2, top - 2, tw, 50, '#fff', 18);
  ctx.font = `${xs ? 24 : 30}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(STATE.sr || 0, cx - tw / 2 - gp - bw / 2, top + 24); ctx.fillText(STATE.sb || 0, cx + tw / 2 + gp + bw / 2, top + 24);
  const left = Math.max(0, (STATE.end || 0) - now), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
  ctx.fillStyle = left < 30000 && STATE.ph === 'play' ? '#e8473d' : '#173a5e'; ctx.font = `26px ${FONT}`; ctx.fillText(STATE.ph === 'play' ? `${mm}:${String(ss).padStart(2, '0')}` : '끝!', cx, top + 22);
  ctx.globalAlpha = .55; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#173a5e'; ctx.fillText(`${TARGET}점 먼저`, cx, top + 62); ctx.globalAlpha = 1;
  const touchUI = touchMode, hk = sm ? .66 : 1;
  ctx.save(); if (touchUI) ctx.translate(12, 64); else ctx.translate(22, VH - 70 * hk - 2); ctx.scale(hk, hk);
  pill(0, 0, 236, 52, 'rgba(23,58,94,.78)', 18);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(HEART, 10, 10, 32, 32); ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(50, 18, 170, 16, 8); ctx.fill();
  ctx.fillStyle = me.hp > 35 ? '#3dbb6e' : '#ff8a3d'; rr(50, 18, Math.max(16, 170 * clamp(me.hp / 100, 0, 1)), 16, 8); ctx.fill();
  const ax = touchUI ? 0 : 248, ay = touchUI ? 60 : 0;
  pill(ax, ay, 24 + MAXAMMO * 26, 52, 'rgba(23,58,94,.78)', 18);
  for (let i = 0; i < MAXAMMO; i++){ ctx.globalAlpha = i < me.ammo ? 1 : .18; ctx.drawImage(BALL, ax + 12 + i * 26, ay + 14, 24, 24); }
  ctx.globalAlpha = 1;
  if (me.scoopT > 0){ ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ax + 24 + me.ammo * 26, ay + 26, 15, -PI / 2, -PI / 2 + (1 - me.scoopT / .42) * 2 * PI); ctx.stroke(); }
  if (!touchUI){ const ix = ax + 24 + MAXAMMO * 26 + 12;
    pill(ix, 0, 52, 52, me.item ? '#ffd54a' : 'rgba(23,58,94,.78)', 18);
    if (me.item){ drawItemIcon(me.item, ix + 26, 26, 34); ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#173a5e'; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix + 46, 46, 10, 0, 7); ctx.fill(); ctx.fillStyle = '#173a5e'; ctx.fillText('E', ix + 46, 47); }
    else { ctx.globalAlpha = .25; drawImg(IMG.t42, ix + 26, 26, 28, 28, 0); ctx.globalAlpha = 1; } }
  const bx2 = touchUI ? 0 : ax + 24 + MAXAMMO * 26 + 72; let bxx = bx2, byy = touchUI ? 120 : 0;
  for (const [on, k, left] of [[now < me.mitten, 'mitten', me.mitten - now], [now < me.fast, 'cocoa', me.fast - now], [me.triple > 0, 'triple', 0]]){ if (!on) continue; pill(bxx, byy + 6, 40, 40, 'rgba(255,255,255,.9)', 14); drawItemIcon(k, bxx + 20, byy + 26, 26); if (left){ ctx.strokeStyle = '#2d7fe3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bxx + 20, byy + 26, 18, -PI / 2, -PI / 2 + 2 * PI * clamp(left / 7000, 0, 1)); ctx.stroke(); } else { ctx.font = `14px ${FONT}`; ctx.fillStyle = '#173a5e'; ctx.textAlign = 'center'; ctx.fillText(me.triple, bxx + 32, byy + 40); } bxx += 46; }
  ctx.restore();
  { const ti = $('#tItem'); if (touchUI){ const want = me.item || ''; if (ti.dataset.k !== want){ ti.dataset.k = want; ti.classList.toggle('hide', !want); ti.innerHTML = ''; if (want){ const c = document.createElement('canvas'); c.width = c.height = 64; const s = ctx; ctx = c.getContext('2d'); drawItemIcon(want, 32, 32, 48); ctx = s; ti.appendChild(c); } } } }
  let fy = sm ? 120 : 14; ctx.font = `16px ${FONT}`; ctx.textAlign = 'left';
  for (const f of FEED){ f.t -= 1 / 60; if (f.t <= 0) continue; ctx.globalAlpha = Math.min(1, f.t); const wa = f.wa ?? (f.wa = ctx.measureText(f.a).width), wb = f.wb ?? (f.wb = ctx.measureText(f.b).width), w = wa + wb + 64, x = VW - w - 14;
    pill(x, fy, w, 32, 'rgba(255,255,255,.9)', 12); ctx.fillStyle = TEAM[f.at].d; ctx.fillText(f.a, x + 12, fy + 17); ctx.drawImage(BALL, x + 18 + wa, fy + 6 + (f.big ? -2 : 2), f.big ? 24 : 18, f.big ? 24 : 18); ctx.fillStyle = TEAM[f.bt].d; ctx.fillText(f.b, x + 52 + wa, fy + 17); fy += 38; }
  ctx.globalAlpha = 1;
  for (let i = FEED.length - 1; i >= 0; i--) if (FEED[i].t <= 0) FEED.splice(i, 1);
  if (!sm && !touchMode){ const mw = 200, mh = mw * H / W, mx = VW - mw - 16, my = VH - mh - 16;
    pill(mx - 6, my - 6, mw + 12, mh + 12, 'rgba(255,255,255,.85)', 14); ctx.fillStyle = '#eaf4fc'; rr(mx, my, mw, mh, 8); ctx.fill();
    const k = mw / W; if (!MINI){ MINI = document.createElement('canvas'); MINI.width = mw * 2; MINI.height = mh * 2; const x = MINI.getContext('2d'); x.scale(2, 2); x.fillStyle = '#8fc9a5'; for (const o of OBS){ x.beginPath(); x.arc(o.x * k, o.y * k, Math.max(2, o.r * k), 0, 7); x.fill(); } } ctx.drawImage(MINI, mx, my, mw, mh);
    for (const it of ITEMS.values()){ ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = '#173a5e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.rect(mx + it.x * k - 4, my + it.y * k - 4, 8, 8); ctx.fill(); ctx.stroke(); }
    for (const p of actors()){ if (!p.alive) continue; ctx.fillStyle = p === me ? '#ffd54a' : TEAM[p.team].c; ctx.beginPath(); ctx.arc(mx + p.x * k, my + p.y * k, p === me ? 5 : 3.5, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(23,58,94,.4)'; ctx.lineWidth = 1.5; ctx.strokeRect(mx + (cam.x - VW / 2 / cam.z) * k, my + (cam.y - VH / 2 / cam.z) * k, VW / cam.z * k, VH / cam.z * k); }
  if (!me.alive && STATE.ph === 'play'){ const s = Math.ceil((me.respawnAt - now) / 1000); ctx.fillStyle = 'rgba(23,58,94,.25)'; ctx.fillRect(0, 0, VW, VH); ctx.font = `92px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 10; ctx.strokeStyle = '#174f9e'; ctx.strokeText(Math.max(1, s), VW / 2, VH / 2); ctx.fillStyle = '#fff'; ctx.fillText(Math.max(1, s), VW / 2, VH / 2); }
  if (!touchMode){ const x = mouse.sx, y = mouse.sy;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(23,58,94,.35)'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill();
    if (hitMark > 0){ const s = 8 + (1 - hitMark / .3) * 6; ctx.strokeStyle = hitMarkBig ? '#ff5544' : '#fff'; ctx.lineWidth = 3.5; ctx.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]){ ctx.moveTo(x + a * s, y + b * s); ctx.lineTo(x + a * (s + 7), y + b * (s + 7)); } ctx.stroke(); } }
  else if (touch.id !== null){ ctx.globalAlpha = .5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 60, 0, 7); ctx.fill(); ctx.globalAlpha = .9; ctx.beginPath(); const dx = touch.x - touch.ox, dy = touch.y - touch.oy, l = Math.min(60, hyp(dx, dy)), a = Math.atan2(dy, dx); ctx.arc(touch.ox + cos(a) * l, touch.oy + sin(a) * l, 26, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
}

function updCam(dt){
  let tx, ty, z = clamp(Math.min(VW / 1180, VH / 760), VW < 600 ? .6 : .5, 1.25);
  if (mode === 'play' && me){ tx = me.x; ty = me.y;
    if (!touchMode){ const w = screenToWorld(mouse.sx, mouse.sy); tx += clamp(w.x - me.x, -420, 420) * .24; ty += clamp(w.y - me.y, -320, 320) * .24; }
  } else { const L = actors().filter(a => a.alive); if (L.length){ tx = L.reduce((s, a) => s + a.x, 0) / L.length; ty = L.reduce((s, a) => s + a.y, 0) / L.length; } else { tx = W / 2; ty = H / 2; } z *= .9; }
  cam.z = lerp(cam.z, z, Math.min(1, dt * 3));
  const hw = VW / 2 / cam.z, hh = VH / 2 / cam.z;
  tx = W < hw * 2 - 240 ? W / 2 : clamp(tx, hw - 120, W - hw + 120); ty = H < hh * 2 - 240 ? H / 2 : clamp(ty, hh - 120, H - hh + 120);
  const k = Math.min(1, dt * (mode === 'play' ? 8 : 1.2)); cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty, k);
}
