/* 눈덩이 대작전 — 눈 지형(파임·발자국·재생) */
const SW = W / 2, SH = H / 2, snowCv = document.createElement('canvas'); snowCv.width = SW; snowCv.height = SH;
const sc = snowCv.getContext('2d');
const GS = 20, GW = W / GS, GH = H / GS, depth = new Float32Array(GW * GH);
const snowPat = sc.createPattern(IMG.rts01, 'repeat'); snowPat.setTransform(new DOMMatrix().scale(.5));
let grassPat = null;
function resetSnow(){ depth.fill(1); sc.globalCompositeOperation = 'source-over'; sc.globalAlpha = 1; sc.fillStyle = snowPat; sc.fillRect(0, 0, SW, SH); }
function depthAt(x, y){ return depth[clamp(y / GS | 0, 0, GH - 1) * GW + clamp(x / GS | 0, 0, GW - 1)]; }
const BRUSH = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#000'); g.addColorStop(.55, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
function dig(x, y, r, amt){
  const i0 = clamp((x - r) / GS | 0, 0, GW - 1), i1 = clamp((x + r) / GS | 0, 0, GW - 1), j0 = clamp((y - r) / GS | 0, 0, GH - 1), j1 = clamp((y + r) / GS | 0, 0, GH - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){ const d = hyp((i + .5) * GS - x, (j + .5) * GS - y); if (d < r){ depth[j * GW + i] *= 1 - amt * Math.min(1, (1 - d / r) * 1.7); } }
  sc.globalCompositeOperation = 'destination-out'; sc.globalAlpha = amt;
  sc.drawImage(BRUSH, x / 2 - r / 2, y / 2 - r / 2, r, r);
  sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over';
}
function footprint(x, y, a, side){
  const px = x + cos(a + PI / 2) * 6 * side, py = y + sin(a + PI / 2) * 6 * side;
  sc.globalCompositeOperation = 'source-atop'; sc.fillStyle = 'rgba(122,168,208,.42)';
  sc.beginPath(); sc.ellipse(px / 2, py / 2, 3.4, 2, a, 0, 7); sc.fill();
  sc.globalCompositeOperation = 'source-over';
}
let regrowT = 0;
function regrow(dt){
  regrowT += dt;
  while (regrowT > .5){ regrowT -= .5;
    for (let i = 0; i < depth.length; i++) depth[i] += (1 - depth[i]) * .03;
    sc.globalAlpha = .03; sc.fillStyle = snowPat; sc.fillRect(0, 0, SW, SH); sc.globalAlpha = 1;
  }
}
