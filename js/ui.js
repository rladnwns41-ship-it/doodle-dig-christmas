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
/* room code: a fresh, unused code per visit; an invite link (?room=) joins the friend's room */
const CODE_AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cleanCode = v => (v || '').toUpperCase().replace(/[^A-Z0-9가-힣]/g, '').slice(0, 12);
const makeCode = () => Array.from({ length: 5 }, () => CODE_AB[Math.random() * CODE_AB.length | 0]).join('');
let myCode = '', invitedCode = cleanCode(QS.get('room')), curRoom = '';
// rooms this browser created: coming back via ?room= to one of them is not an invite
const ownRooms = () => { const v = store.get('ownRooms', []); return Array.isArray(v) ? v : []; };
const isOwn = c => !!c && ownRooms().includes(c);
function markOwn(c){ store.set('ownRooms', [c, ...ownRooms().filter(x => x !== c)].slice(0, 10)); }
let ownReturn = isOwn(invitedCode); if (ownReturn) invitedCode = '';
const CLIENT = uid();
let reserved = '', claiming = null;
const stRef = c => net.F.ref(net.db, `${ROOT}/${c}/state`);
// a room is alive while its host heartbeat (hb) or the creator's lobby heartbeat (res) is recent
const roomAlive = st => !!st && srvNow() - Math.max(st.hb || 0, st.res || 0) < 15000;
// atomically claim a code: the transaction only commits if no live room is using it, so two people can never hold the same code
async function reserve(c, mine){
  let ok = false;
  try {
    const r = await net.F.runTransaction(stRef(c), cur => {
      if (cur && roomAlive(cur) && !(mine && cur.own === CLIENT)){ ok = false; return; }
      ok = true; return { rd: 0, own: CLIENT, res: srvNow() };
    });
    ok = ok && (!r || r.committed !== false);
  } catch(e){ ok = false; }
  if (ok){ reserved = c; net.F.onDisconnect(stRef(c)).remove().catch(() => {}); net.F.remove(net.F.ref(net.db, `${ROOT}/${c}/items`)).catch(() => {}); }
  return ok;
}
async function claimMyCode(){
  await connecting;
  if (net.status !== 'on') return;
  if (ownReturn){ try { if (roomAlive((await net.F.get(stRef(myCode))).val())) return; } catch(e){} if (await reserve(myCode, true)) return; }
  for (let i = 0; i < 30; i++){
    if (await reserve(myCode, false)) return;
    const old = myCode; myCode = makeCode(); if (cleanCode($('#room').value) === old) $('#room').value = myCode; roomUI();
  }
}
setInterval(() => { if (reserved && mode !== 'play' && net.status === 'on') net.F.update(stRef(reserved), { res: srvNow() }).catch(() => {}); }, 5000);
function roomUI(){
  const v = cleanCode($('#room').value), friend = !!v && v !== myCode, box = $('#roombox');
  box.classList.toggle('invited', friend);
  $('#rbLabel').textContent = friend ? (v === invitedCode ? '친구 방에 초대됐어요!' : '친구 방 코드') : '내 방 코드';
  $('#rbHint').innerHTML = friend ? '참가를 누르면 친구와 같은 방에 들어가요.<br>내 방을 만들려면 칸을 비우세요.' : '친구에게 이 코드를 알려주면 같이 놀 수 있어요.<br>친구 코드를 받았다면 여기에 입력하세요.';
  $('#invite').textContent = friend ? '이 방 초대 링크 보내기' : '친구 초대 링크 보내기';
}
myCode = ownReturn ? cleanCode(QS.get('room')) : makeCode(); $('#room').value = invitedCode || myCode; roomUI(); claiming = claimMyCode();
$('#room').addEventListener('input', () => { const p = $('#room').selectionStart; $('#room').value = cleanCode($('#room').value); try { $('#room').setSelectionRange(p, p); } catch(e){} roomUI(); });
$('#room').addEventListener('blur', () => { if (!cleanCode($('#room').value)){ $('#room').value = myCode; roomUI(); } });
$('#invite').addEventListener('click', () => invite(cleanCode($('#room').value) || myCode));
$('#bRoom').addEventListener('click', () => invite(curRoom));
function toast(msg, ms = 3200){
  const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.appendChild(t);
  while (box.children.length > 4) box.firstElementChild.remove();
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); t.classList.add('out'); setTimeout(() => t.remove(), 350); }, ms);
}
async function invite(code){
  if (!code) return;
  const url = location.origin + location.pathname + '?room=' + encodeURIComponent(code), text = `눈덩이 대작전 같이 하자! 방 코드: ${code}`;
  if (navigator.share && touchMode){ try { await navigator.share({ title: '눈덩이 대작전', text, url }); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('초대 링크를 복사했어요'); play('ok', .5); }
  catch(e){ toast(`방 코드 ${code} — 친구에게 알려주세요`, 4000); }
}
$('#bots').checked = store.get('bots', true);
applyInputUI();
$('#go').addEventListener('click', start);
$('#nick').addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
$('#bMute').addEventListener('click', () => setMute(!muted));
$('#bMenu').addEventListener('click', toggleMenu);
$('#mResume').addEventListener('click', toggleMenu);
$('#mLeave').addEventListener('click', () => location.reload());
function toggleMenu(){ const m = $('#menu'); m.classList.toggle('hide'); $('#menuRoom').textContent = net.joined ? `방 ${curRoom} · 친구에게 코드를 알려주면 같이 할 수 있어요` : '오프라인 연습 중'; mouse.down = false; }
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
  wantBots = $('#bots').checked; store.set('nick', name); store.set('bots', wantBots); store.set('skin', skin);
  if (net.status === 'wait'){ btn.textContent = '연결 중…'; await Promise.race([connecting, new Promise(r => setTimeout(r, 6000))]); }
  let code = cleanCode($('#room').value) || myCode;
  if (net.status === 'on'){
    if (code === myCode){ await Promise.race([claiming, new Promise(r => setTimeout(r, 6000))]); code = myCode; $('#room').value = code; }
    else if (reserved){ const r = reserved; reserved = ''; net.F.onDisconnect(stRef(r)).cancel().catch(() => {}); net.F.remove(stRef(r)).catch(() => {}); }
  }
  curRoom = code;
  for (const id of BOTS.keys()) net.removeActor(id);
  BOTS.clear(); REMOTES.clear(); SHOTS.clear(); PARTS.length = 0; FEED.length = 0; resetSnow();
  me = newActor({ id: uid(), n: name, skin, team: 'r', j: Date.now() });
  mode = 'play';
  if (net.status === 'on'){ try { await joinOnline(code); } catch(e){ net.joined = false; } }
  if (!net.joined){ STATE = { ph: 'play', end: srvNow() + ROUND, sr: 0, sb: 0, rd: 1, bots: wantBots }; lastRd = 1; lastPh = 'play'; me.team = 'r'; respawn(me); }
  $('#lobby').classList.add('hide'); $('#credit').classList.add('hide'); $('#tools').classList.remove('hide'); document.body.classList.add('playing');
  applyInputUI();
  play('start', .6);
  if (net.joined){
    if (code === myCode) markOwn(code);
    try { history.replaceState(null, '', location.pathname + '?room=' + encodeURIComponent(code)); } catch(e){}
    $('#bRoomCode').textContent = code; $('#bRoom').classList.remove('hide');
    joinedAt = performance.now();
    setTimeout(() => { const others = liveRemotes().filter(r => !r.isBot).length; toast(others ? `방 ${code} · ${others}명과 함께 시작해요` : `방 ${code} · 위의 방 코드를 눌러 친구를 초대하세요`, 4200); }, 900);
  }
}
let joinedAt = 0;
