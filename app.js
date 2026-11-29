/* =========================================================
   دَرْب ١٤٤٨ — ثلاث مهام كل يوم، والباص يمشي
   The whole idea: each finished task moves the bus a few km.
   Doing all three every day reaches 1448 km on the last day of 1448 AH.
   ========================================================= */
'use strict';

const STORE_KEY = 'darb1448:v1';
const TARGET_YEAR = 1448;
const TOTAL_KM = 1448;
const MAP_W = 3200, MAP_H = 540;
const COLORS = { b: '#E0703F', f: '#1FA08A', s: '#8063D8', bus: '#F5B83D' };
const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const TASKS = [
  { k: 'b', icon: '🏃‍♀️', title: 'الرياضة', sub: 'جسدي أولويتي' },
  { k: 'f', icon: '🥗', title: 'الأكل الصحي', sub: 'غذائي أسلوب حياة' },
  { k: 's', icon: '📚', title: 'الدراسة', sub: 'حلمي يستحق' }
];

const DESK = window.darbDesktop || null; // Electron desktop app
const HOST = window.darbHost || null;    // hosted page adapter (cloud save, notify, export)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('ar-EG', { maximumFractionDigits: d });
const yr = n => Number(n).toLocaleString('ar-EG', { useGrouping: false });
const km = n => Number(n || 0).toLocaleString('ar-EG', { maximumFractionDigits: n >= 100 ? 0 : 1, useGrouping: false });

/* ---------------- dates & hijri ---------------- */
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); x.setHours(12, 0, 0, 0); return x; };
const diffDays = (a, b) => Math.round((parseKey(keyOf(b)) - parseKey(keyOf(a))) / 864e5);
const todayDate = () => parseKey(keyOf(new Date()));
const weekStart = d => addDays(d, -d.getDay());

const CAL = (() => {
  for (const c of ['islamic-umalqura', 'islamic', 'islamic-civil']) {
    try { if (new Intl.DateTimeFormat('en-u-ca-' + c).resolvedOptions().calendar === c) return c; } catch (e) { /* next */ }
  }
  return null;
})();
const hFmt = CAL ? new Intl.DateTimeFormat(`en-u-ca-${CAL}-nu-latn`, { day: 'numeric', month: 'numeric', year: 'numeric' }) : null;
const hCache = new Map();
function hijri(d) {
  const k = keyOf(d);
  if (hCache.has(k)) return hCache.get(k);
  let r;
  if (hFmt) { const p = {}; hFmt.formatToParts(d).forEach(x => { p[x.type] = x.value; }); r = { y: +p.year, m: +p.month, d: +p.day }; }
  else { // tabular fallback for very old browsers
    const jd = Math.floor(d.getTime() / 864e5 + 2440587.5) + 0.5, l0 = Math.floor(jd - 1948439.5) + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
    const j = Math.floor((10985 - l1) / 5316) * Math.floor(50 * l1 / 17719) + Math.floor(l1 / 5670) * Math.floor(43 * l1 / 15238);
    const l2 = l1 - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29, m = Math.floor(24 * l2 / 709);
    r = { y: 30 * n + j - 30, m, d: l2 - Math.floor(709 * m / 24) };
  }
  hCache.set(k, r); return r;
}
const H_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const hijriStr = (d, withYear = true) => { const h = hijri(d); return `${fmt(h.d)} ${H_MONTHS[h.m - 1]}${withYear ? ' ' + yr(h.y) + ' هـ' : ''}`; };
const gregStr = d => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });

/** Last Gregorian day of Hijri year 1448 — computed from the calendar, never hard-coded. */
const END = (() => {
  let d = todayDate(), g = 0;
  if (hijri(d).y <= TARGET_YEAR) { while (hijri(d).y <= TARGET_YEAR && g++ < 900) d = addDays(d, 1); return addDays(d, -1); }
  while (hijri(d).y > TARGET_YEAR && g++ < 4000) d = addDays(d, -1);
  return d;
})();

/* ---------------- state & saving ---------------- */
const defaultState = () => ({
  v: 2, start: null, name: '', days: {}, istGoal: 100, sound: true,
  reminder: true, reminderHour: 20, lastReminder: null, passed: {}, finaleShown: null, savedAt: 0
});
let S = load();
let storageOK = true, backupTimer;
function load() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) return Object.assign(defaultState(), JSON.parse(raw)); } catch (e) { storageOK = false; }
  try { const b = DESK && DESK.readBackup(); if (b) { const d = JSON.parse(b); if (d && d.start) return Object.assign(defaultState(), d); } } catch (e) { /* ignore */ }
  return defaultState();
}
const touch = () => { S.savedAt = Date.now(); }; // a real change by the user: the newest copy wins across devices
function save() {
  if (HOST && HOST.persist && S.start) HOST.persist(JSON.stringify(S));
  if (DESK && S.start) { clearTimeout(backupTimer); backupTimer = setTimeout(() => DESK.writeBackup(JSON.stringify(S)).catch(() => {}), 800); }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { if (storageOK) toast('⚠️ تعذّر الحفظ على هذا المتصفح'); storageOK = false; }
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* optional */ }

const rec = k => S.days[k] || { b: 0, f: 0, s: 0, i: 0 };
const isDone = (r, k) => k === 's' ? r.s > 0 : !!r[k];
const countOf = r => TASKS.filter(t => isDone(r, t.k)).length;

/* ---------------- numbers ---------------- */
function compute() {
  const today = todayDate();
  const start = parseKey(S.start || keyOf(today));
  const end = END, ended = today > end, eff = ended ? end : today;
  const totalDays = Math.max(1, diffDays(start, end) + 1);
  const perTask = TOTAL_KM / (totalDays * 3);
  let tasks = 0, full = 0, run = 0, best = 0, prevRun = 0, weekTasks = 0, ist = 0;
  const wk = keyOf(weekStart(eff)), effKey = keyOf(eff);
  for (let d = new Date(start), i = 0; d <= eff && i < 1000; d = addDays(d, 1), i++) {
    if (keyOf(d) === effKey) prevRun = run;
    const r = rec(keyOf(d)), c = countOf(r);
    tasks += c; ist += r.i || 0;
    if (c === 3) full++;
    if (keyOf(weekStart(d)) === wk) weekTasks += c;
    if (c > 0) { run++; best = Math.max(best, run); } else run = 0;
  }
  const todayCount = countOf(rec(effKey));
  const dist = Math.min(TOTAL_KM, tasks * perTask);
  return {
    today, start, end, ended, eff, totalDays, perTask, tasks, full, ist, todayCount,
    streak: todayCount > 0 ? run : prevRun, best,
    km: dist, progress: dist / TOTAL_KM, todayKm: todayCount * perTask, weekKm: weekTasks * perTask,
    daysLeft: Math.max(0, diffDays(today, end)), elapsed: clamp(diffDays(start, eff) + 1, 1, totalDays)
  };
}

/* ---------------- stations along the road (milestones) ---------------- */
const STATIONS = [
  { id: 's0', name: 'الانطلاق', emoji: '🚩', at: 0 },
  { id: 's1', name: 'العادات الأولى', emoji: '🌱', at: 0.1 },
  { id: 's2', name: 'الاستمرارية', emoji: '🌉', at: 0.25 },
  { id: 's3', name: 'الإنجازات', emoji: '🏆', at: 0.45 },
  { id: 's4', name: 'المفاجآت', emoji: '🎈', at: 0.65 },
  { id: 's5', name: 'التغيير', emoji: '🦋', at: 0.85 },
  { id: 's6', name: 'الوصول ١٤٤٨', emoji: '🌙', at: 1 }
];

/* ---------------- sound, confetti, toasts ---------------- */
let actx;
function chime(big) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    (big ? [523, 659, 784, 1046] : [587, 880]).forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.09;
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.5);
    });
  } catch (e) { /* audio optional */ }
}
const cv = $('#confetti'), cx = cv.getContext('2d');
let parts = [], rafOn = false;
const sizeCanvas = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; };
sizeCanvas(); addEventListener('resize', sizeCanvas);
function burst(x, y, n = 60) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dpr = devicePixelRatio, pal = [COLORS.bus, COLORS.b, COLORS.f, COLORS.s, '#F7A9C4', '#9FD8F0'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 7;
    parts.push({ x: x * dpr, y: y * dpr, vx: Math.cos(a) * v * dpr, vy: (Math.sin(a) * v - 4) * dpr, g: 0.25 * dpr, s: (4 + Math.random() * 5) * dpr, c: pal[i % pal.length], r: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 90 + Math.random() * 40 });
  }
  if (!rafOn) { rafOn = true; requestAnimationFrame(tick); }
}
function tick() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter(p => p.life > 0);
  for (const p of parts) {
    p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
    cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore();
  }
  if (parts.length) requestAnimationFrame(tick); else { rafOn = false; cx.clearRect(0, 0, cv.width, cv.height); }
}
function floater(x, y, text) {
  const el = document.createElement('div'); el.className = 'floater'; el.textContent = text;
  el.style.left = (x - 30) + 'px'; el.style.top = (y - 20) + 'px'; document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
function toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('#toasts').appendChild(el); setTimeout(() => el.remove(), 3700); }

/* ---------------- modal ---------------- */
function showModal(html, onOpen, locked) {
  $('#modalBody').innerHTML = html;
  $('#modal').hidden = false; $('#modal').dataset.locked = locked ? '1' : '';
  $('.modal-x').hidden = !!locked;
  onOpen && onOpen($('#modalBody'));
}
function closeModal(force) { if ($('#modal').dataset.locked && !force) return; $('#modal').hidden = true; }
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ---------------- the map ---------------- */
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="gBus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset=".55" stop-color="#F5B83D"/><stop offset="1" stop-color="#E39A2A"/></linearGradient>
  <linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9F8FF"/><stop offset=".5" stop-color="#AEDDF3"/><stop offset="1" stop-color="#7FC3E6"/></linearGradient>
  <radialGradient id="gTree" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#B9E4AE"/><stop offset="1" stop-color="#5FAF73"/></radialGradient>
  <radialGradient id="gTree2" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#CFEAB0"/><stop offset="1" stop-color="#86BF6A"/></radialGradient>
  <radialGradient id="gBlossom" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFE0EA"/><stop offset="1" stop-color="#F29BB8"/></radialGradient>
  <linearGradient id="gPine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FCB95"/><stop offset="1" stop-color="#3E8F62"/></linearGradient>
  <radialGradient id="gGold" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".6" stop-color="#F5C84C"/><stop offset="1" stop-color="#D99A1E"/></radialGradient>
  <linearGradient id="gRiver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE8F7"/><stop offset="1" stop-color="#6CBEE3"/></linearGradient>
  <radialGradient id="gSun" cx=".4" cy=".35"><stop offset="0" stop-color="#FFF6C9"/><stop offset="1" stop-color="#FFC44D"/></radialGradient>
  <radialGradient id="gGlow"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".9"/><stop offset="1" stop-color="#FFE7A0" stop-opacity="0"/></radialGradient>
  <filter id="fSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="fDrop" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#5b3f2a" flood-opacity=".22"/></filter>
</defs></svg>`);

const rnd = (() => { let s = 1448; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function busSVG() {
  return `<g class="bus-body">
    <ellipse cx="0" cy="2" rx="86" ry="9" fill="#3a2e39" opacity=".22" filter="url(#fSoft)"/>
    <rect x="-66" y="-100" width="34" height="14" rx="4" fill="#8063D8"/><rect x="-28" y="-98" width="28" height="12" rx="4" fill="#1FA08A"/><rect x="4" y="-96" width="24" height="10" rx="3" fill="#E0703F"/>
    <rect x="-72" y="-88" width="120" height="6" rx="3" fill="#C98A2B"/>
    <rect x="-84" y="-84" width="168" height="72" rx="22" fill="url(#gBus)"/>
    <path d="M-84 -40 H84 V-26 H-84Z" fill="#E9873F"/>
    <text x="10" y="-29.5" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" font-family="Tajawal,sans-serif" direction="rtl">دَرْب ١٤٤٨</text>
    <path d="M-84 -56 Q-84 -78 -62 -78 H-54 V-44 H-84Z" fill="url(#gGlass)"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${-46 + i * 30}" y="-74" width="24" height="26" rx="7" fill="url(#gGlass)"/>`).join('')}
    <circle cx="-34" cy="-58" r="9" fill="#B9A6EE"/><circle cx="-34" cy="-56" r="6" fill="#F6CFAE"/>
    <circle cx="-81" cy="-30" r="5" fill="#FFF6C2" stroke="#D9932A" stroke-width="1.5"/>
    <rect x="78" y="-44" width="6" height="12" rx="3" fill="#E86A5B"/>
    <rect x="-88" y="-16" width="176" height="9" rx="4.5" fill="#C98A2B"/>
    <g transform="translate(34,-104)"><circle r="8" fill="#FFD56B"/><circle cx="-3" cy="-2" r="1.6" fill="#3A2E39"/><path d="M-8 0 l-5 1.5 5 1.5z" fill="#E0703F"/></g>
  </g>
  ${[-50, 52].map(x => `<g transform="translate(${x},-8)"><g class="wheel"><circle r="15" fill="#3A2E39"/><circle r="7.5" fill="#EDE6DA"/><path d="M-7 0H7M0 -7V7" stroke="#B8AD9C" stroke-width="2"/></g></g>`).join('')}`;
}
const cloud = (x, y, s, dur, delay) => `<g class="cloud" style="animation-duration:${dur}s;animation-delay:-${delay}s"><g transform="translate(${x},${y}) scale(${s})"><ellipse cx="-30" cy="0" rx="34" ry="22" fill="#fff"/><ellipse cx="8" cy="-12" rx="38" ry="30" fill="#fff"/><ellipse cx="42" cy="2" rx="28" ry="20" fill="#fff"/><ellipse cx="0" cy="6" rx="64" ry="14" fill="#fff"/></g></g>`;
const bird = (x, y, dur, delay) => `<g class="bird" style="animation-duration:${dur}s;animation-delay:-${delay}s"><path transform="translate(${x},${y})" d="M0 0 q7 -7 13 0 q6 -7 13 0" stroke="#5B4E5A" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
const tree = (x, y, s = 1, grad = 'gTree') => `<g class="sway" style="animation-delay:-${(rnd() * 4).toFixed(2)}s"><g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="26" ry="6" fill="#2f5a3a" opacity=".18"/><rect x="-5" y="-34" width="10" height="36" rx="4" fill="#9C6B4A"/><circle cx="-14" cy="-44" r="20" fill="url(#${grad})"/><circle cx="14" cy="-46" r="19" fill="url(#${grad})"/><circle cx="0" cy="-64" r="22" fill="url(#${grad})"/></g></g>`;
const pine = (x, y, s = 1) => `<g class="sway" style="animation-delay:-${(rnd() * 4).toFixed(2)}s"><g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="22" ry="5" fill="#2f5a3a" opacity=".18"/><rect x="-4" y="-16" width="8" height="18" fill="#8A5C3E"/><path d="M0 -92 L22 -46 H-22Z M0 -72 L28 -26 H-28Z M0 -52 L32 -12 H-32Z" fill="url(#gPine)"/></g></g>`;
const house = (x, y, w, h, wall, roof) => `<g transform="translate(${x},${y})" filter="url(#fDrop)"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="6" fill="${wall}"/><path d="M${-w / 2 - 8} ${-h + 4} L0 ${-h - w * 0.45} L${w / 2 + 8} ${-h + 4}Z" fill="${roof}"/><rect x="${-w / 4 - 7}" y="${-h + 14}" width="14" height="14" rx="3" fill="#FFE8A3"/><rect x="${w / 4 - 7}" y="${-h + 14}" width="14" height="14" rx="3" fill="#FFE8A3"/><rect x="-7" y="-22" width="14" height="22" rx="4" fill="#B97A55"/></g>`;
const balloon = (x, y, c1, c2, d) => `<g class="balloon" style="animation-delay:-${d}s"><g transform="translate(${x},${y})"><path d="M0 -60 C34 -60 40 -26 22 -2 L8 14 H-8 L-22 -2 C-40 -26 -34 -60 0 -60Z" fill="${c1}"/><path d="M0 -60 C12 -60 14 -26 6 -2 L3 14 H-3 L-6 -2 C-14 -26 -12 -60 0 -60Z" fill="${c2}"/><path d="M-8 14 L-7 26 M8 14 L7 26" stroke="#8A6A50" stroke-width="1.5"/><rect x="-9" y="26" width="18" height="12" rx="3" fill="#B97A55"/></g></g>`;
const butterfly = (x, y, c, d) => `<g class="butterfly" style="animation-delay:-${d}s"><g transform="translate(${x},${y})"><ellipse cx="-5" cy="-3" rx="6" ry="8" fill="${c}"/><ellipse cx="5" cy="-3" rx="6" ry="8" fill="${c}"/><ellipse cx="-4" cy="6" rx="4" ry="5" fill="${c}" opacity=".8"/><ellipse cx="4" cy="6" rx="4" ry="5" fill="${c}" opacity=".8"/><rect x="-1" y="-8" width="2" height="16" rx="1" fill="#3A2E39"/></g></g>`;
function catmull(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
const ROAD_D = catmull([[3080, 430], [2870, 470], [2620, 395], [2370, 455], [2110, 385], [1860, 460], [1610, 400], [1360, 468], [1110, 392], [860, 452], [610, 398], [360, 455], [120, 415]]);
let roadPath, roadLen, busEl, busFrac = 0, mapBuilt = false;

function pointAt(f) {
  const L = clamp(f, 0, 1) * roadLen, p = roadPath.getPointAtLength(L);
  const p2 = roadPath.getPointAtLength(clamp(L + 2, 0, roadLen)), p1 = roadPath.getPointAtLength(clamp(L - 2, 0, roadLen));
  let ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI - 180;
  while (ang < -180) ang += 360; while (ang > 180) ang -= 360;
  return { x: p.x, y: p.y, ang };
}

function buildMap() {
  const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  tmp.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  const tp = document.createElementNS('http://www.w3.org/2000/svg', 'path'); tp.setAttribute('d', ROAD_D);
  tmp.appendChild(tp); document.body.appendChild(tmp);
  roadPath = tp; roadLen = tp.getTotalLength();
  const P = STATIONS.map(s => pointAt(s.at)), F = pointAt;

  let g = `<svg viewBox="0 0 ${MAP_W} ${MAP_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="الطريق من الانطلاق حتى نهاية ١٤٤٨" font-family="Tajawal,sans-serif"><defs>
    <linearGradient id="gSky" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#D3EEFB"/><stop offset=".4" stop-color="#BFE2F5"/><stop offset=".7" stop-color="#F6DCC2"/><stop offset=".88" stop-color="#E7B8B8"/><stop offset="1" stop-color="#9F8CD0"/></linearGradient>
    <linearGradient id="gGround" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#B7E1B0"/><stop offset=".55" stop-color="#A9D9A3"/><stop offset=".8" stop-color="#C6CFA0"/><stop offset="1" stop-color="#B8A9C9"/></linearGradient>
    <linearGradient id="gMount" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7AEE0"/><stop offset="1" stop-color="#D8D2F0"/></linearGradient>
    <linearGradient id="gHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED2A0"/><stop offset="1" stop-color="#C3E6BE"/></linearGradient>
    <mask id="moonMask"><rect x="0" y="0" width="600" height="300" fill="#fff"/><circle cx="278" cy="88" r="30" fill="#000"/></mask></defs>
    <rect width="${MAP_W}" height="${MAP_H}" fill="url(#gSky)"/>`;
  for (let i = 0; i < 40; i++) g += `<circle class="star" style="animation-delay:-${(rnd() * 3).toFixed(1)}s" cx="${(rnd() * 800).toFixed(0)}" cy="${(20 + rnd() * 200).toFixed(0)}" r="${(1 + rnd() * 1.8).toFixed(1)}" fill="#FFF7DA"/>`;
  g += `<circle cx="260" cy="96" r="60" fill="url(#gGlow)" opacity=".5"/><circle cx="260" cy="96" r="34" fill="#FFF3C4" mask="url(#moonMask)"/>
    <circle class="sun-glow" cx="2960" cy="110" r="110" fill="url(#gGlow)"/><circle cx="2960" cy="110" r="50" fill="url(#gSun)"/>
    <path d="M300 300 L420 210 L520 260 L660 150 L780 250 L900 180 L1040 270 L1180 120 L1320 240 L1440 170 L1580 260 L1700 140 L1840 250 L1960 190 L2100 300Z" fill="url(#gMount)" opacity=".9"/>
    <path d="M660 150 L630 175 L650 172 L668 182 L690 168Z M1180 120 L1150 150 L1170 146 L1188 156 L1208 142Z M1700 140 L1672 166 L1692 162 L1708 172 L1726 158Z" fill="#fff" opacity=".9"/>
    <path d="M0 300 C200 240 380 280 560 250 S920 230 1100 270 1500 220 1760 262 2200 230 2460 258 2900 220 3200 255 V340 H0Z" fill="url(#gHill)"/>`;
  [[2700, 70, .9, 60], [2300, 120, .7, 45], [1900, 60, 1, 70], [1500, 110, .65, 50], [1100, 70, .8, 65], [700, 130, .6, 40], [400, 190, .5, 48]].forEach(([x, y, s, d], i) => { g += cloud(x, y, s, d, i * 7); });
  g += bird(2600, 160, 26, 0) + bird(2640, 180, 26, 1) + bird(1750, 120, 30, 5) + bird(1780, 135, 30, 6);
  g += `<path d="M0 320 C300 300 600 330 900 312 S1500 296 1800 318 2400 300 2700 316 3100 300 3200 310 V${MAP_H} H0Z" fill="url(#gGround)"/>`;
  // start town
  g += house(3020, 340, 64, 52, '#FBE6D2', '#E0703F') + house(3110, 330, 50, 42, '#E9F3FB', '#8063D8') + house(2930, 330, 46, 40, '#FFF1CC', '#1FA08A') + tree(2860, 340, .8) + tree(3170, 350, .7, 'gTree2');
  // sprouts (first habits)
  for (let i = 0; i < 8; i++) { const x = P[1].x + 60 - i * 26, y = P[1].y - 58 - (i % 2) * 8; g += `<g transform="translate(${x},${y})"><path d="M0 0 V-14" stroke="#4E9F6E" stroke-width="2.5"/><ellipse cx="-6" cy="-14" rx="7" ry="4" fill="#7DCB8F" transform="rotate(-25 -6 -14)"/><ellipse cx="6" cy="-16" rx="7" ry="4" fill="#5FB97A" transform="rotate(25 6 -16)"/></g>`; }
  for (let i = 0; i < 26; i++) g += `<circle cx="${(2200 + rnd() * 800).toFixed(0)}" cy="${(330 + rnd() * 30).toFixed(0)}" r="${(2.5 + rnd() * 2).toFixed(1)}" fill="${['#F7A9C4', '#FFE08A', '#fff', '#C9BEF0'][i % 4]}"/>`;
  g += tree(2700, 330, .9) + tree(2480, 345, .75, 'gTree2');
  // river (continuity)
  const p2 = P[2];
  g += `<path d="M${p2.x + 20} 300 C${p2.x - 10} 360 ${p2.x + 40} 420 ${p2.x - 20} ${MAP_H} H${p2.x + 70} C${p2.x + 110} 420 ${p2.x + 60} 360 ${p2.x + 70} 300Z" fill="url(#gRiver)"/>
    <g class="water"><path d="M${p2.x + 30} 340 q10 -5 20 0 M${p2.x + 20} 490 q12 -5 24 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
  for (let i = 0; i < 9; i++) { const q = F(0.29 + i * 0.016); g += pine(q.x + (i % 2 ? 18 : -10), 322 + (i % 3) * 8, .7 + (i % 3) * .12); }
  // trophy hill
  const p3 = P[3];
  g += `<path d="M${p3.x - 190} 330 C${p3.x - 120} 220 ${p3.x + 120} 220 ${p3.x + 190} 330Z" fill="#9FD39E"/>
    <g transform="translate(${p3.x + 40},236)" filter="url(#fDrop)"><path d="M-26 -50 H26 V-34 C26 -10 12 0 0 0 C-12 0 -26 -10 -26 -34Z" fill="url(#gGold)"/><path d="M-26 -44 C-44 -44 -42 -20 -22 -18 M26 -44 C44 -44 42 -20 22 -18" stroke="#E2AA2E" stroke-width="5" fill="none"/><rect x="-6" y="0" width="12" height="10" fill="#E2AA2E"/><rect x="-18" y="10" width="36" height="9" rx="3" fill="#B97A55"/></g>`;
  // balloons
  const p4 = P[4];
  g += balloon(p4.x + 120, 130, '#F7A9C4', '#E0703F', 0) + balloon(p4.x - 60, 90, '#C9BEF0', '#8063D8', 2) + balloon(p4.x - 220, 150, '#BDEBDD', '#1FA08A', 4) + tree(p4.x - 140, 330, .8, 'gTree2') + tree(p4.x + 200, 335, .7);
  // lavender & butterflies
  const p5 = P[5];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) g += `<ellipse cx="${p5.x - 230 + i * 30 + (r % 2) * 14}" cy="${318 + r * 12}" rx="4" ry="9" fill="${r % 2 ? '#B9A6EE' : '#9C88E0'}"/>`;
  g += butterfly(p5.x - 60, 270, '#F7A9C4', 0) + butterfly(p5.x + 40, 250, '#FFE08A', 1) + butterfly(p5.x - 150, 290, '#9FD8F0', 2) + tree(p5.x + 170, 340, .9, 'gBlossom');
  // arrival city & gate
  [[30, 120], [80, 170], [140, 130], [200, 190], [255, 150], [310, 110], [365, 160], [420, 125], [480, 90]].forEach(([x, h], i) => {
    g += `<rect x="${x}" y="${318 - h}" width="48" height="${h}" rx="6" fill="${i % 2 ? '#8A79C4' : '#9D8DD2'}" opacity=".85"/>`;
    for (let wy = 318 - h + 14; wy < 306; wy += 22) g += `<rect x="${x + 10}" y="${wy}" width="8" height="10" rx="2" fill="#FFE8A3" opacity="${rnd() > .3 ? .95 : .3}"/><rect x="${x + 28}" y="${wy}" width="8" height="10" rx="2" fill="#FFE8A3" opacity="${rnd() > .3 ? .95 : .3}"/>`;
  });
  const p6 = P[6];
  g += `<g transform="translate(${p6.x + 10},${p6.y - 4})" filter="url(#fDrop)"><rect x="-82" y="-150" width="22" height="150" rx="6" fill="#F8EFE0"/><rect x="60" y="-150" width="22" height="150" rx="6" fill="#F8EFE0"/>
    <path d="M-82 -140 Q0 -230 82 -140 V-118 Q0 -200 -82 -118Z" fill="#F5B83D"/>
    <text x="0" y="-150" font-size="30" text-anchor="middle" font-weight="800" fill="#7A4A00">١٤٤٨</text><circle cx="0" cy="-206" r="13" fill="#FFF3C4"/><circle cx="6" cy="-210" r="11" fill="#F5B83D"/></g>`;
  for (let i = 0; i < 40; i++) { const x = rnd() * 3200, y = 500 + rnd() * 34; g += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q-4 -10 0 -16 q4 6 0 16" fill="#7DBE8F" opacity=".8"/>`; }
  // road
  g += `<path d="${ROAD_D}" stroke="#7E6E80" stroke-width="58" fill="none" stroke-linecap="round" opacity=".25" transform="translate(0,8)" filter="url(#fSoft)"/>
    <path d="${ROAD_D}" stroke="#E8DCC6" stroke-width="62" fill="none" stroke-linecap="round"/>
    <path d="${ROAD_D}" stroke="#8E8090" stroke-width="50" fill="none" stroke-linecap="round"/>
    <path id="roadDone" d="${ROAD_D}" stroke="#F5B83D" stroke-width="14" fill="none" stroke-linecap="round" opacity=".6" stroke-dasharray="0 ${roadLen.toFixed(0)}"/>
    <path d="${ROAD_D}" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="18 22" opacity=".9"/>`;
  // km markers every 10%
  for (let i = 1; i < 10; i++) { const q = F(i / 10); g += `<g transform="translate(${q.x},${q.y + 44})"><rect x="-30" y="-11" width="60" height="22" rx="7" fill="#fff" opacity=".9"/><text y="5" font-size="12" text-anchor="middle" fill="#5B4E5A" font-weight="800" direction="rtl">${yr(Math.round(TOTAL_KM * i / 10))} كم</text></g>`; }
  g += `<g id="stationNodes"></g><g id="busG"><g id="busInner" class="bus-idle">${busSVG()}</g></g></svg>`;

  $('#mapInner').innerHTML = g;
  tmp.remove();
  roadPath = $('#roadDone'); roadLen = roadPath.getTotalLength();
  busEl = $('#busG'); mapBuilt = true;
  dragScroll($('#mapScroller'));
}
function renderStations(progress) {
  $('#stationNodes').innerHTML = STATIONS.map((s, i) => {
    const p = pointAt(s.at), reached = progress >= s.at - 1e-9;
    const by = i === STATIONS.length - 1 ? -268 : i % 2 ? -150 : -100;
    return `<g transform="translate(${p.x},${p.y})">${i === STATIONS.length - 1 ? '' : `<rect x="-3" y="${by}" width="6" height="${-by - 22}" rx="3" fill="#9C6B4A"/>`}
      <g filter="url(#fDrop)"><circle cy="${by}" r="30" fill="#fff" stroke="${reached ? '#7DBE8F' : '#D8CEDD'}" stroke-width="5"/>
      <text y="${by + 10}" font-size="28" text-anchor="middle" opacity="${reached ? 1 : .55}">${s.emoji}</text>
      <rect x="-70" y="${by - 66}" width="140" height="28" rx="14" fill="${reached ? '#E8F6EC' : '#F7F3EE'}" stroke="#fff" stroke-width="2"/>
      <text y="${by - 47}" font-size="14" font-weight="800" text-anchor="middle" fill="#3A2E39" direction="rtl">${s.name}</text></g></g>`;
  }).join('');
}
function placeBus(f) {
  const p = pointAt(f);
  busEl.setAttribute('transform', `translate(${p.x.toFixed(1)},${(p.y + 10).toFixed(1)}) rotate(${p.ang.toFixed(1)})`);
  $('#roadDone').setAttribute('stroke-dasharray', `${(f * roadLen).toFixed(1)} ${roadLen.toFixed(0)}`);
}
let busAnim;
function moveBus(to) {
  const from = busFrac; busFrac = to; cancelAnimationFrame(busAnim);
  const inner = $('#busInner');
  if (Math.abs(to - from) < 1e-5 || matchMedia('(prefers-reduced-motion: reduce)').matches) { placeBus(to); scrollToBus(to); return; }
  inner.classList.replace('bus-idle', 'bus-moving');
  const dur = clamp(Math.abs(to - from) * 40000, 1400, 3200), t0 = performance.now();
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const step = now => {
    const t = clamp((now - t0) / dur, 0, 1), f = from + (to - from) * ease(t);
    placeBus(f); scrollToBus(f);
    if (t < 1) busAnim = requestAnimationFrame(step); else inner.classList.replace('bus-moving', 'bus-idle');
  };
  busAnim = requestAnimationFrame(step);
}
function scrollToBus(f) {
  const sc = $('#mapScroller'), scale = $('#mapInner').clientWidth / MAP_W;
  sc.scrollLeft = pointAt(f).x * scale - sc.clientWidth / 2;
}
function dragScroll(el) {
  let down = false, sx = 0, sl = 0;
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = el.scrollLeft; });
  addEventListener('pointerup', () => { down = false; });
  addEventListener('pointermove', e => { if (down) el.scrollLeft = sl - (e.clientX - sx); });
}

/* ---------------- render ---------------- */
let ST;
function render() {
  const st = ST = compute();
  const h = new Date().getHours();
  const hi = h < 5 ? 'سهرة هادئة' : h < 12 ? 'صباح الخير' : h < 17 ? 'نهارك سعيد' : 'مساء النور';
  $('#greeting').textContent = `${hi}${S.name ? ' يا ' + S.name : ''} ${h < 17 ? '🌤️' : '🌙'}`;
  $('#hijriToday').textContent = `${WEEKDAYS[st.today.getDay()]} · ${hijriStr(st.today)}`;

  if (!mapBuilt) buildMap();
  renderStations(st.progress);

  $('#kmNow').textContent = km(st.km);
  $('#kmGoal').textContent = yr(TOTAL_KM);
  $('#kmFill').style.width = (st.progress * 100) + '%';
  $('#kmBus').style.right = (st.progress * 100) + '%';
  $('#factPct').textContent = fmt(st.progress * 100, st.progress < 0.1 ? 1 : 0) + '٪';
  $('#factToday').textContent = km(st.todayKm);
  $('#factLeft').textContent = fmt(st.daysLeft);

  // today
  const r = rec(keyOf(st.eff));
  $('#todayHint').textContent = `كل مهمة = ${km(st.perTask)} كم`;
  $('#tasks').innerHTML = TASKS.map(t => {
    const d = isDone(r, t.k);
    return `<button class="task ${t.k} ${d ? 'done' : ''}" data-task="${t.k}" ${st.ended ? 'disabled' : ''} aria-pressed="${d}">
      <span class="t-icon">${t.icon}</span><span class="t-text"><b>${t.title}</b><small>${d ? 'أنجزتِ ✨ (اضغطي للتراجع)' : t.sub}</small></span><span class="t-check">${d ? '✓' : ''}</span></button>`;
  }).join('');
  const msgs = ['اضغطي على المهمة حين تنجزينها، والباص يمشي 🚌', 'أول مهمة تمّت! الباص تحرّك 🚌', 'مهمتان! باقي واحدة ويكتمل اليوم 💪', `يوم كامل! مشى الباص اليوم ${km(st.todayKm)} كم 🎉`];
  $('#todayMsg').textContent = st.ended ? `وصل الباص نهاية ${yr(TARGET_YEAR)} 🌙` : msgs[st.todayCount];

  // istighfar
  const ic = r.i || 0;
  $('#istCount').textContent = fmt(ic);
  $('#istSub').textContent = ic >= S.istGoal ? 'أتممتِ ورد اليوم 🤍' : `من ${fmt(S.istGoal)}`;
  $('.ist').classList.toggle('goal', ic >= S.istGoal);

  renderHistory(st);
}

let histLimit = 14;
function renderHistory(st) {
  $('#histStats').innerHTML = `
    <div><b>${km(st.weekKm)}</b><span>كم هذا الأسبوع</span></div>
    <div><b>${fmt(st.full)}</b><span>يوم كامل</span></div>
    <div><b>${fmt(st.streak)}</b><span>أيام متتالية</span></div>`;
  let rows = '', n = 0;
  for (let d = new Date(st.eff); d >= st.start && n < histLimit; d = addDays(d, -1), n++) {
    const k = keyOf(d), r = rec(k), c = countOf(r);
    const label = n === 0 ? 'اليوم' : n === 1 ? 'أمس' : WEEKDAYS[d.getDay()];
    rows += `<button class="hist-row ${c === 3 ? 'full' : ''}" data-day="${k}">
      <span class="h-date">${label}<small>${hijriStr(d, false)}</small></span>
      <span class="h-icons">${TASKS.map(t => `<span class="${isDone(r, t.k) ? '' : 'off'}">${t.icon}</span>`).join('')}</span>
      <span class="h-km ${c ? '' : 'zero'}">${c ? '+' + km(c * st.perTask) + ' كم' : '—'}</span></button>`;
  }
  const total = diffDays(st.start, st.eff) + 1;
  $('#histList').innerHTML = rows + (total > histLimit ? '<button class="more-btn" id="moreHist">عرض أيام أقدم</button>' : '');
}

/* ---------------- actions ---------------- */
function afterChange(before, celebrate) {
  touch(); save();
  const prev = ST; render();
  moveBus(ST.progress);
  const st = STATIONS.find(s => s.at > 0 && prev.progress < s.at && ST.progress >= s.at && !S.passed[s.id]);
  if (st) { S.passed[st.id] = keyOf(todayDate()); save(); setTimeout(() => { toast(`${st.emoji} وصل الباص محطة «${st.name}»!`); burst(innerWidth / 2, innerHeight / 3, 100); chime(true); }, 1200); }
  if (celebrate && ST.todayCount === 3 && before < 3) setTimeout(() => { toast(`🎉 يوم كامل! مشى الباص ${km(ST.todayKm)} كم اليوم`); burst(innerWidth / 2, innerHeight / 2, 120); chime(true); }, 500);
  if (ST.ended && !S.finaleShown) showFinale();
}
$('#tasks').addEventListener('click', e => {
  const b = e.target.closest('[data-task]'); if (!b || ST.ended) return;
  const k = keyOf(ST.eff), r = { ...rec(k) }, t = b.dataset.task, before = countOf(r);
  const was = isDone(r, t);
  if (t === 's') r.s = was ? 0 : 1; else r[t] = was ? 0 : 1;
  S.days[k] = r;
  if (!was) {
    const box = b.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height / 2, 45); floater(box.left + box.width / 2, box.top, `+${km(ST.perTask)} كم`); chime();
  }
  afterChange(before, !was);
});
function addIst(n) {
  if (ST.ended) return;
  const k = keyOf(ST.eff), r = { ...rec(k) }, before = r.i || 0;
  r.i = Math.max(0, before + n); S.days[k] = r; touch(); save(); render();
  if (navigator.vibrate) navigator.vibrate(8);
  if (before < S.istGoal && r.i >= S.istGoal) { toast('🤍 أتممتِ ورد الاستغفار اليوم'); chime(true); }
}
$('#istBtn').addEventListener('click', () => addIst(1));
$$('.ist-add').forEach(b => b.addEventListener('click', () => addIst(+b.dataset.add)));
$('#histList').addEventListener('click', e => {
  if (e.target.id === 'moreHist') { histLimit += 14; renderHistory(ST); return; }
  const row = e.target.closest('[data-day]'); if (row) editDay(row.dataset.day);
});

function editDay(k) {
  const d = parseKey(k), r = { ...rec(k) };
  showModal(`<div class="m-hero"><h2>${WEEKDAYS[d.getDay()]} ${hijriStr(d)}</h2><p>${gregStr(d)} — صحّحي ما سجّلتِه أو أضيفي ما نسيتِه.</p></div>
    <div class="edit-tasks">${TASKS.map(t => `<div class="edit-row"><span>${t.icon} ${t.title}</span><button class="toggle ${isDone(r, t.k) ? 'on' : ''}" data-t="${t.k}" aria-label="${t.title}"></button></div>`).join('')}
      <div class="edit-row"><label for="edI">🤍 الاستغفار</label><input type="number" id="edI" min="0" max="100000" value="${r.i || 0}"></div></div>
    <div class="m-actions"><button class="btn primary" id="edSave">حفظ</button><button class="btn" data-close>إلغاء</button></div>`, body => {
    body.querySelectorAll('.toggle').forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));
    body.querySelector('#edSave').addEventListener('click', () => {
      const before = countOf(rec(k));
      body.querySelectorAll('.toggle').forEach(t => { r[t.dataset.t] = t.classList.contains('on') ? 1 : 0; });
      r.i = clamp(parseInt(body.querySelector('#edI').value, 10) || 0, 0, 100000);
      S.days[k] = r; closeModal(); afterChange(before, false); toast('✅ تم الحفظ');
    });
  });
}

function showFinale() {
  S.finaleShown = keyOf(todayDate()); save();
  const st = ST;
  showModal(`<div class="m-hero"><div class="m-art">🌙</div><h2>وصل الباص نهاية ${yr(TARGET_YEAR)}!</h2><p>من ${hijriStr(st.start)} إلى ${hijriStr(st.end)}</p></div>
    <div class="final-grid"><div><b>${km(st.km)} كم</b><span>مشاها الباص</span></div><div><b>${fmt(st.tasks)}</b><span>مهمة منجزة</span></div>
    <div><b>${fmt(st.full)}</b><span>يوم كامل</span></div><div><b>${fmt(st.ist)}</b><span>استغفار</span></div></div>
    <div class="m-actions"><button class="btn primary" data-close>الحمد لله 🤍</button></div>`);
  burst(innerWidth / 2, innerHeight / 3, 150); chime(true);
}

/* ---------------- settings ---------------- */
$('#settingsBtn').addEventListener('click', () => {
  const canRemind = DESK || (HOST && HOST.notify);
  const auto = DESK ? DESK.getAutoStart() : null;
  showModal(`<div class="m-hero"><div class="m-art">⚙️</div><h2>الإعدادات</h2></div>
    <div class="form-row"><label for="setName">اسمك</label><input type="text" id="setName" maxlength="30" value="${esc(S.name)}" placeholder="اختياري"></div>
    <div class="form-row"><label for="setIst">ورد الاستغفار اليومي</label><input type="number" id="setIst" min="1" max="10000" value="${S.istGoal}"></div>
    <div class="form-row"><label class="check-row"><input type="checkbox" id="setSound" ${S.sound ? 'checked' : ''}> أصوات الاحتفال</label></div>
    ${canRemind ? `<div class="form-row"><label class="check-row"><input type="checkbox" id="setRem" ${S.reminder ? 'checked' : ''}> ذكّريني إذا لم أسجّل شيئًا بعد الساعة</label><input type="number" id="setRemH" min="6" max="23" value="${S.reminderHour}"></div>` : ''}
    ${auto !== null && auto !== undefined ? `<div class="form-row"><label class="check-row"><input type="checkbox" id="setAuto" ${auto ? 'checked' : ''}> تشغيل التطبيق مع بدء الجهاز</label></div>` : ''}
    <div class="m-actions"><button class="btn primary" id="saveSet">حفظ</button></div>
    <div class="form-row"><label>نسخة احتياطية</label><small>لنقل رحلتك إلى جهاز آخر: صدّريها هنا ثم استورديها هناك.</small>
      <div class="m-actions" style="justify-content:flex-start;margin-top:4px"><button class="btn" id="expBtn">⬇️ تصدير</button><label class="btn" style="cursor:pointer">⬆️ استيراد<input type="file" id="impFile" accept="application/json,.json" hidden></label></div></div>
    <div class="danger-zone"><b>⚠️ البدء من جديد</b><small>يحذف كل التقدّم نهائيًا. للتأكيد اكتبي كلمة <b>تصفير</b>:</small>
      <input type="text" id="resetConfirm" placeholder="تصفير"><button class="btn danger" id="resetBtn" disabled>حذف الرحلة والبدء من جديد</button></div>`, body => {
    body.querySelector('#saveSet').addEventListener('click', () => {
      S.name = body.querySelector('#setName').value.trim().slice(0, 30);
      S.istGoal = clamp(parseInt(body.querySelector('#setIst').value, 10) || 100, 1, 10000);
      S.sound = body.querySelector('#setSound').checked;
      const rem = body.querySelector('#setRem');
      if (rem) {
        S.reminder = rem.checked; S.reminderHour = clamp(parseInt(body.querySelector('#setRemH').value, 10) || 20, 6, 23);
        if (S.reminder && DESK && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
        if (S.reminder && HOST && HOST.askNotify) HOST.askNotify();
      }
      const au = body.querySelector('#setAuto'); if (au) DESK.setAutoStart(au.checked);
      touch(); save(); render(); closeModal(); toast('✅ تم الحفظ');
    });
    body.querySelector('#expBtn').addEventListener('click', () => {
      const name = `darb1448-${keyOf(todayDate())}.json`, text = JSON.stringify(S, null, 2);
      if (HOST && HOST.exportFile) { HOST.exportFile(name, text).then(ok => toast(ok ? '⬇️ تم حفظ النسخة' : 'لم يتم الحفظ')); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    body.querySelector('#impFile').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(t => {
        const d = JSON.parse(t); if (!d || typeof d !== 'object' || !d.days || !d.start) throw new Error('bad');
        S = Object.assign(defaultState(), d); touch(); save();
        return (HOST && HOST.flush ? HOST.flush() : Promise.resolve()).finally(() => location.reload());
      }).catch(() => toast('⚠️ الملف غير صالح'));
    });
    const rc = body.querySelector('#resetConfirm'), rb = body.querySelector('#resetBtn');
    rc.addEventListener('input', () => { rb.disabled = rc.value.trim() !== 'تصفير'; });
    rb.addEventListener('click', async () => {
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      if (HOST && HOST.clear) { try { await HOST.clear(); } catch (e) { /* ignore */ } }
      if (DESK) { try { await DESK.writeBackup(JSON.stringify(defaultState())); } catch (e) { /* ignore */ } }
      location.reload();
    });
  });
});

/* ---------------- first visit ---------------- */
function welcome() {
  const days = diffDays(todayDate(), END) + 1, per = TOTAL_KM / (days * 3);
  showModal(`<div class="m-hero"><div class="m-art">🚌</div><h2>أهلًا بكِ في دَرْب ${yr(TARGET_YEAR)}</h2>
    <p>كل يوم ثلاث مهام: <b>الرياضة</b>، <b>الأكل الصحي</b>، <b>الدراسة</b>.</p>
    <p>كل مهمة تنجزينها تحرّك الباص <b>${km(per)} كم</b>. لو أنجزتِ الثلاث كل يوم يصل الباص <b>${yr(TOTAL_KM)} كم</b> في آخر يوم من سنة ${yr(TARGET_YEAR)} هـ (${hijriStr(END, false)}).</p></div>
    <div class="form-row"><label for="obName">اسمك (اختياري)</label><input type="text" id="obName" maxlength="30" placeholder="اكتبي اسمك"></div>
    <div class="m-actions"><button class="btn primary" id="obGo">ابدئي الرحلة 🚌</button></div>`, body => {
    body.querySelector('#obGo').addEventListener('click', () => {
      S.start = keyOf(todayDate()); S.name = body.querySelector('#obName').value.trim().slice(0, 30);
      touch(); save(); closeModal(true); boot();
      burst(innerWidth / 2, innerHeight / 3, 100); chime(true); toast('🚩 انطلقت الرحلة!');
      if (DESK && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    });
  }, true);
}

/* ---------------- reminders (desktop / installed app) ---------------- */
function checkReminder() {
  const hostNotify = HOST && HOST.notify;
  if ((!DESK && !hostNotify) || !S.start || !S.reminder || !ST || ST.ended) return;
  const now = new Date(), k = keyOf(todayDate());
  if (now.getHours() < S.reminderHour || S.lastReminder === k || countOf(rec(k)) > 0) return;
  const body = 'الباص ينتظرك 🚌 مهمة واحدة تكفي لتتحرك العجلات.';
  if (!DESK) { HOST.notify('دَرْب ١٤٤٨ — ' + body).then(ok => { if (ok) { S.lastReminder = k; save(); } }); return; }
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  S.lastReminder = k; save();
  const n = new Notification('دَرْب ١٤٤٨', { body });
  n.onclick = () => DESK.focus();
}

/* ---------------- boot ---------------- */
function boot() {
  render();
  busFrac = 0; placeBus(0);
  setTimeout(() => { scrollToBus(0); moveBus(ST.progress); }, 350);
  if (ST.ended && !S.finaleShown) setTimeout(showFinale, 1500);
}
// hooks for a cloud store that returns a newer saved journey after load
window.darbGetState = () => S;
window.darbReplaceState = obj => {
  if (!obj || !obj.start) return;
  const wasNew = !S.start;
  S = Object.assign(defaultState(), obj);
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  if (wasNew) closeModal(true);
  boot();
};

let lastDayKey = keyOf(todayDate());
setInterval(() => { const k = keyOf(todayDate()); if (k !== lastDayKey && S.start) { lastDayKey = k; render(); } }, 60000);
setInterval(checkReminder, 5 * 60 * 1000); setTimeout(checkReminder, 15000);
let rsz; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if (mapBuilt) scrollToBus(busFrac); }, 200); });

if (!S.start) { render(); placeBus(0); setTimeout(() => scrollToBus(0), 50); welcome(); }
else boot();
