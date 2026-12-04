/* 눈덩이 대작전 — 스프라이트 아틀라스·캐릭터·눈덩이 이미지 준비 */
const atlas = ATLAS_IMG;
const FR = MANIFEST.frames;
function cut(n){ const f = FR[n], c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; c.getContext('2d').drawImage(atlas, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); return c; }
function tint(src, col){ const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; }
function softDot(rgb, a){ const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.55, `rgba(${rgb},${a * .7})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
const IMG = {};
for (const n in FR) IMG[n] = cut(n);
const CHS = 3;
const CH = SKINS.map(s => ({ stand: IMG[`c_${s}_stand`], hold: IMG[`c_${s}_hold`], fs: tint(IMG[`c_${s}_stand`], '#fff'), fh: tint(IMG[`c_${s}_hold`], '#fff') }));
const drawCh = (c, img, x, y) => c.drawImage(img, x, y - img.height / CHS / 2, img.width / CHS, img.height / CHS);
const PUFF = tint(IMG.p_smoke_01, '#ffffff'), PUFF2 = tint(IMG.p_smoke_04, '#f3f9ff'), DOT = softDot('255,255,255', 1), STAR = tint(IMG.p_star_06, '#ffe066'), SPARK = tint(IMG.p_star_06, '#ffffff'), SHADOW = softDot('20,60,100', .9);
const BALL = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fillStyle = '#fff'; x.fill();
  x.save(); x.clip(); x.globalAlpha = .55; x.drawImage(IMG.rts02, 0, 0, 128, 128); x.globalAlpha = 1;
  const g = x.createRadialGradient(46, 42, 6, 70, 76, 70); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(200,225,245,.25)'); g.addColorStop(1, 'rgba(110,160,205,.7)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.restore();
  x.lineWidth = 6; x.strokeStyle = '#9cc2df'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(44, 40, 13, 9, -.6, 0, 7); x.fill();
  return c;
})();
const HEART = IMG.e_heart;
