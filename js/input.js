/* 눈덩이 대작전 — 키보드·마우스·터치 입력, 조준 보조 */
const KEY = {}; const mouse = { sx: innerWidth / 2, sy: innerHeight / 2, down: false, rdown: false, downAt: 0, tap: false };
const isTouch = matchMedia('(pointer:coarse)').matches || matchMedia('(any-pointer:coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
// 2-in-1 laptops report a fine pointer even in tablet mode, so the mode follows the last input device used
let touchMode = matchMedia('(pointer:coarse)').matches || (isTouch && !matchMedia('(any-pointer:fine)').matches);
let keysPcHTML = null;
function setTouchMode(on){
  if (touchMode === on) return; touchMode = on;
  if (on){ touch.id = null; mouse.down = mouse.rdown = false; } else { touch.id = null; touch.tDown = touch.roll = false; }
  applyInputUI();
}
function applyInputUI(){
  const k = $('#keysPc'); if (k){ if (keysPcHTML === null) keysPcHTML = k.innerHTML; k.innerHTML = touchMode ? '<span>왼쪽 화면 드래그 이동</span><span>큰 버튼 톡 던지기</span><span>꾹 누르면 굴리기</span><span>선물 줍고 아이템</span>' : keysPcHTML; }
  $('#touch').classList.toggle('hide', !(touchMode && mode === 'play'));
  document.body.classList.toggle('touchmode', touchMode);
}
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouchMode(true); else if (e.pointerType === 'mouse') setTouchMode(false); }, true);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) setTouchMode(false); }, true);
addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT' && /^(Key[WASDER]|Arrow|Space|Digit[1-4])/.test(e.code)) setTouchMode(false); }, true);
const touch = { id: null, ox: 0, oy: 0, x: 0, y: 0, fire: false, roll: false };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  KEY[e.code] = true;
  if (mode !== 'play') return;
  if (e.code === 'Tab'){ e.preventDefault(); showBoard(true); }
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'Escape') toggleMenu();
  if (e.code === 'KeyM') setMute(!muted);
  if ((e.code === 'KeyE' || e.code === 'KeyQ') && !e.repeat) mouse.use = true;
  const n = ['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code); if (n >= 0 && !e.repeat) emote(n);
});
addEventListener('keyup', e => { KEY[e.code] = false; if (e.code === 'Tab') showBoard(false); });
addEventListener('blur', () => { for (const k in KEY) KEY[k] = false; mouse.down = mouse.rdown = false; showBoard(false); });
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse'){ mouse.sx = e.clientX; mouse.sy = e.clientY; } });
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse'){ mouse.sx = e.clientX; mouse.sy = e.clientY; if (e.button === 0){ mouse.down = true; mouse.downAt = performance.now(); } if (e.button === 2) mouse.rdown = true; return; }
  if (touch.id === null && e.clientX < innerWidth * .55){ touch.id = e.pointerId; touch.ox = touch.x = e.clientX; touch.oy = touch.y = e.clientY; cv.setPointerCapture(e.pointerId); }
});
cv.addEventListener('pointerup', e => { if (e.pointerType === 'mouse'){ if (e.button === 0){ if (mouse.down && performance.now() - mouse.downAt < HOLD_MS) mouse.tap = true; mouse.down = false; } if (e.button === 2) mouse.rdown = false; } if (e.pointerId === touch.id) touch.id = null; });
cv.addEventListener('pointercancel', e => { if (e.pointerId === touch.id) touch.id = null; });
cv.addEventListener('pointermove', e => { if (e.pointerId === touch.id){ touch.x = e.clientX; touch.y = e.clientY; } });
cv.addEventListener('contextmenu', e => e.preventDefault());
function holdBtn(el, key){ el.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); touch[key] = true; el.classList.add('on'); el.setPointerCapture(e.pointerId); }); const up = () => { touch[key] = false; el.classList.remove('on'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
holdBtn($('#tRoll'), 'roll');
{ const el = $('#tThrow'); el.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); touch.tDown = true; touch.tAt = performance.now(); el.classList.add('on'); el.setPointerCapture(e.pointerId); });
  const up = () => { if (touch.tDown && performance.now() - touch.tAt < HOLD_MS) touch.tap = true; touch.tDown = false; el.classList.remove('on'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
$('#tItem').addEventListener('pointerdown', e => { e.preventDefault(); touch.use = true; });
let emoI = 0; $('#tEmo').addEventListener('pointerdown', e => { e.preventDefault(); emote(emoI++ % 4); });
for (const [id, img, s] of [['#tThrow', BALL, 1], ['#tRoll', BALL, 1], ['#tEmo', HEART, 1]]){ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.imageSmoothingEnabled = img !== HEART; x.drawImage(img, 8, 8, 48, 48); $(id).appendChild(c); }
$('#tRoll').querySelector('canvas').style.cssText = 'width:42%;height:42%;filter:drop-shadow(10px 0 0 rgba(255,255,255,.6))';

function readInput(){
  const inp = { mx: 0, my: 0, aim: me.a, fire: false, roll: false, scoop: false };
  if (KEY.KeyW || KEY.ArrowUp) inp.my -= 1; if (KEY.KeyS || KEY.ArrowDown) inp.my += 1;
  if (KEY.KeyA || KEY.ArrowLeft) inp.mx -= 1; if (KEY.KeyD || KEY.ArrowRight) inp.mx += 1;
  if (touch.id !== null){ const dx = touch.x - touch.ox, dy = touch.y - touch.oy, l = hyp(dx, dy); if (l > 8){ const m = Math.min(1, l / 60); inp.mx = dx / l * m; inp.my = dy / l * m; } }
  const pn = performance.now(), mit = srvNow() < me.mitten;
  const mHold = mouse.down && pn - mouse.downAt >= HOLD_MS, tHold = touch.tDown && pn - touch.tAt >= HOLD_MS;
  inp.fire = mouse.tap || touch.tap || (mit && (mouse.down || touch.tDown)); mouse.tap = touch.tap = false;
  inp.roll = !!(KEY.Space || mouse.rdown || touch.roll || (!mit && (mHold || tHold))); inp.scoop = !!KEY.KeyR;
  inp.use = !!(mouse.use || touch.use); mouse.use = touch.use = false;
  const from = me.rolling ? ballPos(me) : me, spd = shotP(me.rolling ? me.ballR : SR).speed, rng = shotP(me.rolling ? me.ballR : SR).range + 60;
  const touchAim = touchMode;
  let raw = me.a, cur = null;
  if (touchAim){ raw = hyp(inp.mx, inp.my) > .2 ? Math.atan2(inp.my, inp.mx) : me.a; }
  else { cur = screenToWorld(mouse.sx, mouse.sy); raw = Math.atan2(cur.y - from.y, cur.x - from.x); }
  let best = null, bs = 1e9;
  for (const o of actors()){
    if (!o.alive || o.team === me.team) continue;
    const dx = o.x - from.x, dy = o.y - from.y, d = hyp(dx, dy); if (d > rng || d < 1) continue;
    if (rayDist(from.x, from.y, dx / d, dy / d, 4) < d - PR - 6) continue;
    const da = Math.abs(angLerp(0, Math.atan2(dy, dx) - raw, 1));
    let sc;
    if (touchAim) sc = d + da * 260;
    else { const cd = hyp(o.x - cur.x, o.y - cur.y); if (da > .42 && cd > 170) continue; sc = Math.min(da * 500, cd); }
    if (sc < bs){ bs = sc; best = o; }
  }
  me.lock = best;
  inp.aim = best ? leadAim(from, best, spd) : raw; inp.look = touchAim ? inp.aim : raw;
  return inp;
}
function leadAim(from, o, spd){
  const v = velOf(o); let tx = o.x, ty = o.y;
  for (let i = 0; i < 3; i++){ const t = hyp(tx - from.x, ty - from.y) / spd; tx = clamp(o.x + v.x * t, PR, W - PR); ty = clamp(o.y + v.y * t, PR, H - PR); }
  return Math.atan2(ty - from.y, tx - from.x);
}
function screenToWorld(sx, sy){ return { x: (sx - innerWidth / 2) / cam.z + cam.x, y: (sy - innerHeight / 2) / cam.z + cam.y }; }
