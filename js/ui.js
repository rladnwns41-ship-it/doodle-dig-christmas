/* 눈덩이 대작전 — 로비·점수판·결과 화면 */
let skin = clamp(store.get('skin', Math.random() * SKINS.length | 0), 0, SKINS.length - 1);
const sk = $('#skinCv').getContext('2d');
function frontCanvas(i, cheer, scale = 1){ const im = IMG[`f${i}${cheer ? 'c' : ''}`]; const c = document.createElement('canvas'); c.width = im.width * scale; c.height = im.height * scale; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c; }
function drawSkinFront(){ const im = IMG[`f${skin}`]; sk.clearRect(0, 0, 240, 240); sk.globalAlpha = .18; sk.drawImage(SHADOW, 60, 196, 120, 30); sk.globalAlpha = 1; const h = 200, w = im.width * h / im.height; sk.drawImage(im, 120 - w / 2, 16, w, h); }
let drawSkin = function(){ sk.clearRect(0, 0, 240, 240); sk.save(); sk.translate(120, 128); sk.globalAlpha = .18; sk.drawImage(SHADOW, -60, -40, 130, 110); sk.globalAlpha = 1; sk.rotate(-PI / 2); sk.scale(3.4, 3.4); drawCh(sk, CH[skin].hold, -14, 0); sk.drawImage(BALL, 16, -1, 10, 10); sk.restore(); }
drawSkin = drawSkinFront; drawSkin();
$('#sPrev').addEventListener('click', () => { skin = (skin + SKINS.length - 1) % SKINS.length; drawSkin(); play('click', .5); });
$('#sNext').addEventListener('click', () => { skin = (skin + 1) % SKINS.length; drawSkin(); play('click', .5); });
$('#nick').value = store.get('nick', '');
$('#room').value = (QS.get('room') || store.get('room', 'XMAS')).toUpperCase();
$('#bots').checked = store.get('bots', true);
if (isTouch && !matchMedia('(pointer:fine)').matches) $('#keysPc').innerHTML = '<span>왼쪽 화면 드래그 이동</span><span>큰 버튼 톡 던지기</span><span>꾹 누르면 굴리기</span><span>선물 줍고 아이템</span>';
$('#go').addEventListener('click', start);
$('#nick').addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
$('#bMute').addEventListener('click', () => setMute(!muted));
$('#bMenu').addEventListener('click', toggleMenu);
$('#mResume').addEventListener('click', toggleMenu);
$('#mLeave').addEventListener('click', () => location.reload());
function toggleMenu(){ const m = $('#menu'); m.classList.toggle('hide'); $('#menuRoom').textContent = `방 ${net.base.split('/')[1] || '연습'} · ${net.joined ? '온라인' : '오프라인'}`; mouse.down = false; }
function headCanvas(p){ const c = document.createElement('canvas'); c.width = c.height = 68; const x = c.getContext('2d'); x.fillStyle = TEAM[p.team].l; x.beginPath(); x.arc(34, 34, 33, 0, 7); x.fill(); x.save(); x.beginPath(); x.arc(34, 34, 33, 0, 7); x.clip(); const im = IMG[`f${p.skin}`], s = 74 / (im.width * .6); x.drawImage(im, 34 - im.width * s / 2, 6, im.width * s, im.height * s); x.restore(); return c; }
function rowsHTML(list){ return list.map((p, i) => `<div class="row${p === me ? ' me' : ''}" data-i="${i}"><span></span><span style="color:${TEAM[p.team].d}">${esc(p.n)}</span><span class="k">❄ ${p.k}</span><span class="dd">${p.d}</span></div>`).join(''); }
function fillRows(el, list){ el.innerHTML = rowsHTML(list); el.querySelectorAll('.row').forEach((r, i) => r.firstChild.replaceWith(headCanvas(list[i]))); }
function showBoard(on){ const b = $('#board'); if (!on || mode !== 'play'){ b.classList.add('hide'); return; } const L = actors().sort((a, b) => b.k - a.k || a.d - b.d); fillRows($('#bR'), L.filter(p => p.team === 'r')); fillRows($('#bB'), L.filter(p => p.team === 'b')); b.classList.remove('hide'); }
let endTimer = 0;
function showEnd(){
  if (mode !== 'play') return;
  const w = STATE.win || (STATE.sr > STATE.sb ? 'r' : STATE.sb > STATE.sr ? 'b' : 't'), h = $('#endT');
  h.textContent = w === 't' ? '무승부!' : `${TEAM[w].n} 팀 승리!`; h.style.background = w === 't' ? '#8aa4bb' : TEAM[w].c;
  const L = actors().sort((a, b) => b.k - a.k || a.d - b.d), pd = $('#podium'); pd.innerHTML = '';
  for (const [rank, cls] of [[1, 'p2'], [0, 'p1'], [2, 'p3']]){ const p = L[rank]; const d = document.createElement('div'); d.className = 'pd ' + cls; if (p){
      const cv2 = frontCanvas(p.skin, rank === 0 || (w !== 't' && p.team === w), 1); d.appendChild(cv2);
      const n = document.createElement('div'); n.className = 'nm'; n.textContent = p.n; n.style.color = TEAM[p.team].d; d.appendChild(n);
      const k = document.createElement('div'); k.className = 'kk'; k.textContent = `❄ ${p.k}  ·  ${p.d}`; d.appendChild(k); }
    const ped = document.createElement('div'); ped.className = 'ped'; ped.textContent = rank + 1; d.appendChild(ped); pd.appendChild(d); }
  fillRows($('#endRows'), L.slice(3, 8));
  $('#end').classList.remove('hide'); showBoard(false);
  play(w === me.team ? 'win' : w === 't' ? 'ok' : 'lose', .7);
  clearInterval(endTimer); endTimer = setInterval(() => { const s = Math.max(0, Math.ceil((STATE.end - srvNow()) / 1000)); $('#endNext').textContent = `다음 라운드 ${s}`; if (STATE.ph !== 'end') clearInterval(endTimer); }, 250);
}
async function start(){
  const btn = $('#go'); if (btn.disabled) return; btn.disabled = true; unlock();
  const name = clean($('#nick').value) || ('눈사람' + (Math.random() * 900 + 100 | 0)); $('#nick').value = name;
  const code = (($('#room').value || 'XMAS').toUpperCase().replace(/[^A-Z0-9가-힣]/g, '') || 'XMAS').slice(0, 12);
  wantBots = $('#bots').checked; store.set('nick', name); store.set('room', code); store.set('bots', wantBots); store.set('skin', skin);
  if (net.status === 'wait'){ btn.textContent = '연결 중…'; await Promise.race([connecting, new Promise(r => setTimeout(r, 6000))]); }
  for (const id of BOTS.keys()) net.removeActor(id);
  BOTS.clear(); REMOTES.clear(); SHOTS.clear(); PARTS.length = 0; FEED.length = 0; resetSnow();
  me = newActor({ id: uid(), n: name, skin, team: 'r', j: Date.now() });
  mode = 'play';
  if (net.status === 'on'){ try { await joinOnline(code); } catch(e){ net.joined = false; } }
  if (!net.joined){ STATE = { ph: 'play', end: srvNow() + ROUND, sr: 0, sb: 0, rd: 1, bots: wantBots }; lastRd = 1; lastPh = 'play'; me.team = 'r'; respawn(me); }
  $('#lobby').classList.add('hide'); $('#credit').classList.add('hide'); $('#tools').classList.remove('hide'); document.body.classList.add('playing');
  if (isTouch && !matchMedia('(pointer:fine)').matches) $('#touch').classList.remove('hide');
  play('start', .6);
}
