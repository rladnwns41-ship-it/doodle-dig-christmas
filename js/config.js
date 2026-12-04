/* 눈덩이 대작전 — 설정·상수·공용 유틸 */
const FB = {
  apiKey: "AIzaSyDZwdRdwmMLCl_CNt84-I98K_7FalKtOYA",
  authDomain: "take-off-the-board.firebaseapp.com",
  projectId: "take-off-the-board",
  storageBucket: "take-off-the-board.firebasestorage.app",
  messagingSenderId: "24651250065",
  appId: "1:24651250065:web:0ce357e3de6b8b762f0230",
  measurementId: "G-Z37LZ0X8J8"
};
const QS = new URLSearchParams(location.search);
const DB_URLS = [QS.get('db'), FB.databaseURL,
  `https://${FB.projectId}-default-rtdb.firebaseio.com`,
  `https://${FB.projectId}-default-rtdb.asia-southeast1.firebasedatabase.app`,
  `https://${FB.projectId}-default-rtdb.europe-west1.firebasedatabase.app`].filter(Boolean);
const FBV = '10.12.2';
const ROOT = 'snowfight';
const MUSIC_URL = 'https://opengameart.org/sites/default/files/Christmas%20synths.ogg';

const W = 2400, H = 1500, PR = 18, SR = 7, MAXR = 46, TARGET = 15, ROUND = 180000, RESPAWN = 3000, MAXAMMO = 6, FILL = 6;
const SKINS = ['manBlue','womanGreen','manBrown','survivor1','manOld','soldier1','hitman1','robot1'];
const TEAM = {r:{c:'#e8473d',d:'#a92a22',l:'#ffd9d4',n:'레드'}, b:{c:'#2d7fe3',d:'#174f9e',l:'#d6e8ff',n:'블루'}};
const BOTN = ['루돌프','진저쿠키','눈사람','꼬마요정','썰매왕','호두까기','눈꽃','양말요정','종소리','방울이','펭귄','북극곰'];
const EMO = ['e_heart','e_laugh','e_anger','e_exclamation'];
const ITEMK = ['giant','triple','mitten','cocoa'];
const HOLD_MS = 200;
const ITEMS = new Map();
const BAD = ['시발','씨발','ㅅㅂ','ㅆㅂ','병신','ㅂㅅ','개새','좆','존나','지랄','니애미','느금','섹스','fuck','shit','bitch','sex','dick','nigg'];
const FONT = '"Jua",system-ui,sans-serif';

const $ = s => document.querySelector(s);
const cv = $('#cv'); let ctx = cv.getContext('2d', { alpha: false });
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot, cos = Math.cos, sin = Math.sin, PI = Math.PI;
const angLerp = (a, b, t) => { const d = ((b - a) % (2*PI) + 3*PI) % (2*PI) - PI; return a + d * t; };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pick = a => a[Math.random() * a.length | 0];
const segDist = (ax, ay, bx, by, px, py) => { const dx = bx-ax, dy = by-ay, l = dx*dx+dy*dy; let t = l ? ((px-ax)*dx + (py-ay)*dy) / l : 0; t = clamp(t, 0, 1); return hyp(ax + dx*t - px, ay + dy*t - py); };
const store = { get(k, d){ try { const v = localStorage.getItem('sbf_'+k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, set(k, v){ try { localStorage.setItem('sbf_'+k, JSON.stringify(v)); } catch(e){} } };
const clean = s => { s = (s || '').replace(/[<>&"'`]/g, '').trim().slice(0, 10); const low = s.toLowerCase().replace(/\s/g, ''); return (!s || BAD.some(b => low.includes(b))) ? '' : s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
