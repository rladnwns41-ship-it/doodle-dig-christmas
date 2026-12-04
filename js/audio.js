/* 눈덩이 대작전 — 효과음·배경음 */
const AC = new (window.AudioContext || window.webkitAudioContext)();
const SFX = {};
let muted = store.get('muted', false);
const master = AC.createGain(); master.gain.value = muted ? 0 : 1; master.connect(AC.destination);
(async () => { for (const [k, arr] of Object.entries(MANIFEST.sfx)) { try { SFX[k] = await Promise.all(arr.map(async u => AC.decodeAudioData(await (await fetch(u)).arrayBuffer()))); } catch(e){ SFX[k] = []; } } })();
function play(k, vol = 1, rate = 1){ const a = SFX[k]; if (!a || !a.length || vol <= .01) return; const s = AC.createBufferSource(); s.buffer = pick(a); s.playbackRate.value = rate * rnd(.94, 1.06); const g = AC.createGain(); g.gain.value = vol; s.connect(g); g.connect(master); s.start(); }
function playAt(k, x, y, vol = 1, rate = 1){ const d = hyp(x - cam.x, y - cam.y); play(k, vol * clamp(1.15 - d / 1100, 0, 1), rate); }
const music = new Audio(); music.loop = true; music.volume = .22; music.preload = 'none';
let musicTried = false;
function unlock(){ if (AC.state !== 'running') AC.resume(); if (!musicTried){ musicTried = true; music.src = MUSIC_URL; } if (!muted && music.paused) music.play().catch(() => {}); }
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
function setMute(m){ muted = m; store.set('muted', m); master.gain.value = m ? 0 : 1; music.muted = m; $('#mWave').style.display = m ? 'none' : ''; }
setMute(muted);
