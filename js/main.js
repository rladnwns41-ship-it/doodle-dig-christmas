/* 눈덩이 대작전 — 게임 루프 */
STATE = { ph: 'play', end: Date.now() + 1e9, sr: 0, sb: 0, rd: 1, bots: true }; lastRd = 1; lastPh = 'play';
resetSnow();
let last = performance.now();
function loop(ts){
  const raw = ts - last, dt = Math.min(.05, raw / 1000); last = ts;
  if (raw < 250 && !document.hidden){ perfAcc += raw; perfN++; if (perfN >= 120){ const avg = perfAcc / perfN; perfAcc = perfN = 0; if (avg > 24 && DPR > 1.01){ qScale = Math.max(.5, qScale - .2); resize(); } } }
  ACT = [...locals(), ...REMOTES.values()];
  if (mode === 'play' && me) stepActor(me, readInput(), dt);
  for (const b of BOTS.values()){ botThink(b, dt); stepActor(b, b.inp, dt); }
  for (const r of REMOTES.values()) remoteTick(r, dt);
  ACT = null;
  for (const a of actors()){ if (a.emoT > 0) a.emoT -= dt; if (a.useT > 0) a.useT -= dt; }
  hitMark = Math.max(0, hitMark - dt); noSnowT = Math.max(0, noSnowT - dt);
  ACT = [...locals(), ...REMOTES.values()];
  updShots(dt); regrow(dt); updParts(dt); hostTick(dt); netSync(dt); updCam(dt); render(dt);
  ACT = null;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (QS.has('debug')) window.__game = { get me(){ return me; }, BOTS, REMOTES, ITEMS, SHOTS, get STATE(){ return STATE; }, get STATEo(){ return STATE; }, net, throwSmall, useItem };
