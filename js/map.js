/* 눈덩이 대작전 — 맵 장애물·울타리·충돌 */
const OBS = [], DECOR = [], RING = [];
const TREES = ['t32','t34','t36','t31','t33','t35'];
let treeI = 0;
function addOb(kind, x, y, flip){
  if (kind === 'tree'){ OBS.push({ img: TREES[treeI++ % TREES.length], x, y, w: 128, h: 128, r: 46, tree: true, rot: rnd(0, 6.28) }); return; }
  const f = FR[kind], s = f[2] < 60 ? 1.3 : 1.05, w = f[2] * s, h = f[3] * s;
  OBS.push({ img: kind, x, y, w, h, r: (f[2] < 60 ? Math.max(w, h) * .42 : Math.min(w, h) * .46), flip });
}
const HALF = [['tree',560,250],['tree',540,1250],['tree',860,560],['tree',860,940],['tree',1010,150],['tree',1010,1350],
  ['t37',330,560],['t38',330,940],['t39',640,750],['t42',1010,640],['t50',1010,860],['t44',720,385],['t48',720,1115],['t43',200,300],['t47',200,1200]];
for (const [k, x, y] of HALF){ addOb(k, x, y, false); addOb(k, W - x, y, true); }
addOb('t40', 1200, 750); addOb('tree', 1200, 330); addOb('tree', 1200, 1170);
for (const [x, y, k] of [[110,420,'rts05'],[110,1080,'rts05'],[420,120,'rts10'],[420,1380,'rts10']]){ DECOR.push({ img: k, x, y, flip: false }); DECOR.push({ img: k, x: W - x, y, flip: true }); }
/*ring*/ if (0) for (let x = -60; x <= W + 60; x += 105){ RING.push({ x: x + rnd(-15, 15), y: -55 + rnd(-12, 12), img: pick(TREES) }); RING.push({ x: x + rnd(-15, 15), y: H + 55 + rnd(-12, 12), img: pick(TREES) }); }
if (0) for (let y = 50; y <= H - 50; y += 105){ RING.push({ x: -55 + rnd(-12, 12), y: y + rnd(-15, 15), img: pick(TREES) }); RING.push({ x: W + 55 + rnd(-12, 12), y: y + rnd(-15, 15), img: pick(TREES) }); }
for (const t of RING) t.rot = rnd(0, 6.28);
const SPAWN = { r: { x: 150, y: 750 }, b: { x: W - 150, y: 750 } };

function collide(p, rad){
  for (const o of OBS){ const dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy), m = o.r + rad; if (d < m){ if (d < .01){ p.x += m; continue; } p.x = o.x + dx / d * m; p.y = o.y + dy / d * m; } }
  p.x = clamp(p.x, rad, W - rad); p.y = clamp(p.y, rad, H - rad);
}
function rayDist(x, y, dx, dy, s){
  let best = 1e9;
  for (const o of OBS){ const fx = x - o.x, fy = y - o.y, R = o.r + s * .7, b = fx * dx + fy * dy, c = fx * fx + fy * fy - R * R; if (c < 0) return 0; const disc = b * b - c; if (disc < 0) continue; const t = -b - Math.sqrt(disc); if (t > 0 && t < best) best = t; }
  if (dx > 1e-6) best = Math.min(best, (W - s - x) / dx); if (dx < -1e-6) best = Math.min(best, (s - x) / dx);
  if (dy > 1e-6) best = Math.min(best, (H - s - y) / dy); if (dy < -1e-6) best = Math.min(best, (s - y) / dy);
  return Math.max(0, best);
}
