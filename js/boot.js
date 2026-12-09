/* 눈덩이 대작전 — 로더: 아틀라스·매니페스트를 받은 뒤 모듈을 순서대로 실행 */
(() => {
  const V = '3';
  const FILES = ["config", "assets", "audio", "snow", "map", "state", "input", "sim", "events", "bots", "net", "render", "ui", "main"];
  const fail = () => { const n = document.querySelector('#net span'); if (n) n.textContent = '리소스를 불러오지 못했어요 · 새로고침해 주세요'; };
  Promise.all([
    fetch('assets/manifest.json?v=' + V).then(r => r.json()),
    new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'assets/atlas.png?v=' + V; })
  ]).then(([m, img]) => {
    window.MANIFEST = m; window.ATLAS_IMG = img;
    for (const f of FILES){ const s = document.createElement('script'); s.src = `js/${f}.js?v=${V}`; s.async = false; s.onerror = fail; document.body.appendChild(s); }
  }).catch(fail);
})();
