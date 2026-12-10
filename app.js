/* =========================================================
   دَرْب ١٤٤٨ — رحلتي نحو نسخة أفضل
   Single-page gamified habit journey. Vanilla JS, no deps.
   ========================================================= */
'use strict';

/* ---------------- constants ---------------- */
const STORE_KEY = 'darb1448:v1';
const TARGET_YEAR = 1448;
const TOTAL_KM = 1448;
const MAP_W = 3200, MAP_H = 540;
const COLORS = { body: '#E0703F', food: '#1FA08A', study: '#8063D8', bus: '#F5B83D' };
const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WD_SHORT = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

const DESK = window.darbDesktop || null; // present only inside the Electron desktop app
const HOST = window.darbHost || null;     // optional adapter when hosted elsewhere (cloud save, notify, export)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('ar-EG', { maximumFractionDigits: d });
const yr = n => Number(n).toLocaleString('ar-EG', { useGrouping: false });
const pct = n => fmt(Math.round(n * 100)) + '٪';

/* ---------------- dates & hijri ---------------- */
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); x.setHours(12, 0, 0, 0); return x; };
const diffDays = (a, b) => Math.round((parseKey(keyOf(b)) - parseKey(keyOf(a))) / 864e5);
const todayDate = () => parseKey(keyOf(new Date()));

const CAL = (() => {
  for (const c of ['islamic-umalqura', 'islamic', 'islamic-civil']) {
    try { if (new Intl.DateTimeFormat('en-u-ca-' + c).resolvedOptions().calendar === c) return c; } catch (e) { /* next */ }
  }
  return null;
})();
const hPartsFmt = CAL ? new Intl.DateTimeFormat(`en-u-ca-${CAL}-nu-latn`, { day: 'numeric', month: 'numeric', year: 'numeric' }) : null;
const hCache = new Map();
function hijri(d) {
  const k = keyOf(d);
  if (hCache.has(k)) return hCache.get(k);
  let r;
  if (hPartsFmt) {
    const p = {}; hPartsFmt.formatToParts(d).forEach(x => { p[x.type] = x.value; });
    r = { y: parseInt(p.year, 10), m: parseInt(p.month, 10), d: parseInt(p.day, 10) };
  } else r = civilHijri(d);
  hCache.set(k, r); return r;
}
// arithmetic (tabular) fallback for very old browsers
function civilHijri(date) {
  const jd = Math.floor(date.getTime() / 864e5 + 2440587.5) + 0.5;
  const l0 = Math.floor(jd - 1948439.5) + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
  const j = Math.floor((10985 - l1) / 5316) * Math.floor(50 * l1 / 17719) + Math.floor(l1 / 5670) * Math.floor(43 * l1 / 15238);
  const l2 = l1 - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
  const m = Math.floor(24 * l2 / 709), d = l2 - Math.floor(709 * m / 24), y = 30 * n + j - 30;
  return { y, m, d };
}
const H_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
const H_SHORT = ['محرم', 'صفر', 'ربيع١', 'ربيع٢', 'جمادى١', 'جمادى٢', 'رجب', 'شعبان', 'رمضان', 'شوال', 'القعدة', 'الحجة'];
const hijriStr = (d, withYear = true) => { const h = hijri(d); return `${fmt(h.d)} ${H_MONTHS[h.m - 1]}${withYear ? ' ' + yr(h.y) + ' هـ' : ''}`; };
const gregStr = d => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });

/** Last Gregorian day whose Hijri year is TARGET_YEAR — computed, never hard-coded. */
function computeEnd() {
  let d = todayDate(), guard = 0;
  if (hijri(d).y <= TARGET_YEAR) {
    while (hijri(d).y <= TARGET_YEAR && guard++ < 900) d = addDays(d, 1);
    return addDays(d, -1);
  }
  while (hijri(d).y > TARGET_YEAR && guard++ < 4000) d = addDays(d, -1);
  return d;
}
const END = computeEnd();

/* ---------------- state ---------------- */
const defaultState = () => ({
  v: 1, start: null, name: '', workoutDays: [0, 2, 4], weeklyStudy: 7, diplomaHours: 300, istGoal: 100, sessionLen: 1,
  letter: '', sound: true, reminder: true, reminderHour: 20, lastReminder: null, days: {}, unlocked: {}, opened: {}, celebrated: {}, journal: [], challengeDone: {}
});
let S = load();
let storageOK = true;
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return Object.assign(defaultState(), JSON.parse(raw));
  } catch (e) { storageOK = false; }
  // desktop: recover from the backup file if browser storage was wiped
  try {
    const b = DESK && DESK.readBackup();
    if (b) { const d = JSON.parse(b); if (d && d.start) return Object.assign(defaultState(), d); }
  } catch (e) { /* ignore broken backup */ }
  return defaultState();
}
let backupTimer;
const touch = () => { S.savedAt = Date.now(); }; // marks a real change by the user (used to pick the newest copy across devices)
function save() {
  if (HOST && HOST.persist && S.start) HOST.persist(JSON.stringify(S));
  if (DESK && S.start) { clearTimeout(backupTimer); backupTimer = setTimeout(() => DESK.writeBackup(JSON.stringify(S)).catch(() => {}), 800); }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { if (storageOK) toast('⚠️ تعذّر الحفظ على هذا المتصفح — جرّبي متصفحًا آخر أو أوقفي التصفح الخاص.'); storageOK = false; }
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* optional */ }

const dayRec = k => S.days[k] || { b: 0, f: 0, s: 0, i: 0, n: '' };
const tasksOf = r => (r.b ? 1 : 0) + (r.f ? 1 : 0) + (r.s > 0 ? 1 : 0);
const isWorkoutDay = d => S.workoutDays.includes(d.getDay());
const weekStart = d => addDays(d, -d.getDay());

/* ---------------- stations ---------------- */
const STATIONS = [
  { id: 's0', name: 'محطة الانطلاق', sub: 'بداية الرحلة', emoji: '🚩', sky: ['#CDEBFA', '#FFF1D6'],
    story: 'هنا بدأت الحكاية: حقيبة صغيرة، باص ذهبي، وقلب يعرف ما يريد. كل رحلة عظيمة تبدأ بخطوة تبدو عادية جدًا.' },
  { id: 's1', name: 'محطة العادات الأولى', sub: 'بناء الالتزام', emoji: '🌱', sky: ['#D6F0E0', '#FFF6E0'],
    story: 'أول بذور الالتزام نبتت في «حديقة البدايات»! العادة تبدأ صغيرة… ثم تصير جزءًا منكِ دون أن تشعري.' },
  { id: 's2', name: 'محطة الاستمرارية', sub: 'تجاوز الأيام الصعبة', emoji: '🌉', sky: ['#CFE6F7', '#E9F6FB'],
    story: 'عبرتِ جسر الاستمرارية! الأيام المتعبة لم توقفك؛ تعلّمتِ أن الثبات أهم من الكمال.' },
  { id: 's3', name: 'محطة الإنجازات', sub: 'أهداف صغيرة تتحقق', emoji: '🏆', sky: ['#FFF0C9', '#FFE3B0'],
    story: 'على قمة تلّ الإنجازات… التفتي خلفك: كل هذا الطريق صنعتِه بخطواتك الصغيرة.' },
  { id: 's4', name: 'محطة المفاجآت', sub: 'فتح المكافآت', emoji: '🎈', sky: ['#FFE1E8', '#E9E1FF'],
    story: 'مهرجان المناطيد يرحّب بكِ! كل خطوة كانت تخبّئ لكِ مفاجأة، وهذه المحطة تحتفل بكِ أنتِ.' },
  { id: 's5', name: 'محطة التغيير', sub: 'ملاحظة الفرق', emoji: '🦋', sky: ['#E6DEFB', '#FBE7F0'],
    story: 'حقول اللافندر والفراشات… التغيير الذي حلمتِ به صار يُرى ويُحَسّ. أنتِ لستِ كما كنتِ في محطة الانطلاق.' },
  { id: 's6', name: 'محطة الوصول', sub: `نهاية ${yr(TARGET_YEAR)} هـ`, emoji: '🌙', sky: ['#B9A6E6', '#F9C9A4'],
    story: `وصلتِ! سنة ${yr(TARGET_YEAR)} تُختتم وأنتِ نسخة أجمل وأقوى. هذه ليست النهاية؛ إنها بداية درب جديد.` }
];
const ST_FRAC = [0, null, 0.2, 0.38, 0.55, 0.75, 1];

/* ---------------- compute everything from data ---------------- */
function compute() {
  const today = todayDate();
  const start = parseKey(S.start || keyOf(today));
  const end = END;
  const ended = today > end;
  const eff = ended ? end : today;
  const totalDays = diffDays(start, end) + 1;
  const elapsed = clamp(diffDays(start, eff) + 1, 1, totalDays);
  const remaining = Math.max(0, diffDays(today, end));

  let expectedTotal = 0, expectedSoFar = 0, expBodySoFar = 0;
  let done = 0, body = 0, food = 0, studyDays = 0, hours = 0, ist = 0, full = 0, active = 0, points = 0;
  let run = 0, longest = 0, prevRun = 0, lastActive = null, comeback = false;
  const weeks = {};
  const effKey = keyOf(eff);
  for (let d = new Date(start), i = 0; d <= end && i < 1000; d = addDays(d, 1), i++) {
    if (keyOf(d) === effKey) prevRun = run;
    const wd = isWorkoutDay(d), e = 2 + (wd ? 1 : 0);
    expectedTotal += e;
    if (d > eff) continue;
    expectedSoFar += e; if (wd) expBodySoFar++;
    const k = keyOf(d), r = dayRec(k), t = tasksOf(r);
    const wk = keyOf(weekStart(d));
    const W = weeks[wk] || (weeks[wk] = { body: 0, food: 0, studyDays: 0, hours: 0, ist: 0, full: 0, active: 0, tasks: 0 });
    if (r.b) { body++; W.body++; points += 15; }
    if (r.f) { food++; W.food++; points += 10; }
    if (r.s > 0) { studyDays++; W.studyDays++; hours += r.s; W.hours += r.s; points += 10 + Math.round(r.s * 5); }
    if (t === 3) { full++; W.full++; points += 15; }
    ist += r.i || 0; W.ist += r.i || 0; points += Math.floor((r.i || 0) / 100) * 5;
    done += t; W.tasks += t;
    if (t > 0) {
      active++; W.active++;
      if (lastActive && diffDays(lastActive, d) > 3) comeback = true;
      lastActive = d;
      run++; longest = Math.max(longest, run);
    } else run = 0;
  }
  const todayTasks = tasksOf(dayRec(keyOf(eff)));
  const currentStreak = todayTasks > 0 ? run : prevRun;

  const target = Math.max(40, Math.round(expectedTotal * 0.8));
  const progress = Math.min(1, done / target);
  const stTasks = [];
  ST_FRAC.forEach((f, i) => {
    let v = f === null ? Math.min(15, Math.round(target * 0.08)) : Math.round(f * target);
    if (i > 0) v = Math.max(v, stTasks[i - 1] + 3);
    stTasks.push(v);
  });
  stTasks[6] = target;
  const stationsUnlocked = stTasks.filter(t => done >= t).length;

  const challenges = Object.keys(S.challengeDone).length;
  points += challenges * 50 + Object.keys(S.unlocked).length * 20;

  const perfectWeek = Object.values(weeks).some(w => w.body >= 3 && w.food >= 5 && w.studyDays >= 5);
  const midDate = addDays(start, Math.floor(totalDays / 2));

  return {
    today, start, end, ended, eff, totalDays, elapsed, remaining, expectedTotal, expectedSoFar, expBodySoFar,
    done, body, food, studyDays, hours, ist, full, active, points, longest, currentStreak, comeback, weeks,
    target, progress, km: progress * TOTAL_KM, stTasks, stationsUnlocked, challenges, perfectWeek, midDate,
    compliance: expectedSoFar ? done / expectedSoFar : 0, todayTasks
  };
}

/* ---------------- rewards (hidden until earned) ---------------- */
const QUOTES = [
  { q: 'وَأَن لَّيْسَ لِلْإِنسَانِ إِلَّا مَا سَعَىٰ', s: 'سورة النجم: ٣٩' },
  { q: 'إِنَّ اللَّهَ لَا يُغَيِّرُ مَا بِقَوْمٍ حَتَّىٰ يُغَيِّرُوا مَا بِأَنفُسِهِمْ', s: 'سورة الرعد: ١١' },
  { q: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا', s: 'سورة الشرح: ٥–٦' },
  { q: '«أحبُّ الأعمال إلى الله أدومُها وإن قلّ»', s: 'متفق عليه' },
  { q: 'فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا', s: 'سورة نوح: ١٠' }
];
const giftQuote = i => `<div class="quote">${QUOTES[i % QUOTES.length].q}<br><small class="muted">${QUOTES[i % QUOTES.length].s}</small></div>`;
const futureLetter = (body) => `<div class="letter-card" style="margin-top:12px"><span class="seal">✉️</span><h3>رسالة من نفسك في المستقبل</h3><p>${body}</p><p style="text-align:left">— أنتِ، في محطة الوصول 🌙</p></div>`;

const REWARDS = [
  { id: 'first', type: 'message', art: '🌟', title: 'الخطوة الأولى', hint: 'تبدأ من أول ضغطة…',
    check: s => s.done >= 1,
    body: () => `<p>أول إنجاز في الرحلة! الباص تحرّك أول مترٍ له… وأجمل الطرق تبدأ بمترٍ واحد.</p>` },
  { id: 'three', type: 'message', art: '💌', title: 'ثلاثة أيام من النور', hint: 'بضعة أيام من الحضور',
    check: s => s.active >= 3,
    body: () => `<p>٣ أيام وأنتِ حاضرة! أتعرفين؟ أصعب ما في أي عادة هو البداية، وقد تجاوزتِها. زاد فخور بكِ جدًا 💛</p>` },
  { id: 'week', type: 'gift', art: '🎁', title: 'صندوق الأسبوع الأول', hint: 'أسبوع من الحضور',
    check: s => s.active >= 7,
    body: () => `<p><b>بطاقة سفر ذهبية 🎫</b></p><p>أسبوع كامل من الحضور! مكافأتك الواقعية: اختاري مشروبك المفضل واجلسي ١٥ دقيقة بلا جوال، فقط أنتِ وإنجازك.</p>${giftQuote(0)}` },
  { id: 'region15', type: 'region', art: '🗺️', title: 'منطقة جديدة: حديقة البدايات', hint: 'عدد من المهام يفتح أرضًا جديدة',
    check: s => s.done >= 15,
    body: () => `<p>انقشع الضباب عن «حديقة البدايات» في الخريطة! ١٥ مهمة صنعت أول أرضٍ مكتشفة في رحلتك.</p>` },
  { id: 'streak7', type: 'badge', art: '🔥', title: 'وسام شعلة الأسبوع', hint: 'أيام متتالية بلا انقطاع',
    check: s => s.longest >= 7,
    body: () => `<p>٧ أيام متواصلة! الشعلة مشتعلة، وأنتِ من يحرسها.</p>` },
  { id: 'body12', type: 'badge', art: '💪', title: 'وسام جسدٌ يشكرك', hint: 'له علاقة بالحركة',
    check: s => s.body >= 12,
    body: () => `<p>١٢ تمرينًا! جسدك يشعر بالفرق قبل أن تريه في المرآة.</p>` },
  { id: 'food21', type: 'badge', art: '🥗', title: 'وسام مذاق العافية', hint: 'له علاقة بالطبق',
    check: s => s.food >= 21,
    body: () => `<p>٢١ يومًا من الأكل الصحي — يقولون إن هذا وقت كافٍ لتصير العادة أسلوب حياة.</p>` },
  { id: 'study10', type: 'badge', art: '🎨', title: 'وسام مصممة تحت الإنشاء', hint: 'ساعات من الحلم',
    check: s => s.hours >= 10,
    body: () => `<p>١٠ ساعات في دبلوم التصميم! كل ساعة طبقةٌ جديدة في لوحة حلمك.</p>` },
  { id: 'full5', type: 'gift', art: '💝', title: 'صندوق الأيام الكاملة', hint: 'حين تجتمع الثلاث',
    check: s => s.full >= 5,
    body: () => futureLetter('أكتب لكِ من آخر الطريق… أتذكرين الأيام التي جمعتِ فيها العادات الثلاث؟ كانت تبدو صعبة، لكنها صنعت مني ما أنا عليه الآن. شكرًا لأنكِ لم تكتفي بنصف الطريق.') },
  { id: 'days30', type: 'cert', art: '📜', title: 'شهادة ٣٠ يوم إنجاز', hint: 'شهادة تنتظر حضورًا طويلًا',
    check: s => s.active >= 30, body: s => certificate(s) },
  { id: 'month', type: 'celebration', art: '🎆', title: 'احتفال الشهر الأول', hint: 'يحلّ مع مرور الوقت… والحضور',
    check: s => s.elapsed >= 30 && s.active >= 10,
    body: () => `<p>مرّ شهر كامل على انطلاق الباص! ألعاب نارية على شرفك 🎆 — أنتِ أثبتِّ أن الرحلة ليست حماسة يوم، بل اختيار كل يوم.</p>` },
  { id: 'p25', type: 'gift', art: '🧳', title: 'حقيبة ربع الطريق', hint: 'ربعٌ من شيءٍ ما',
    check: s => s.progress >= 0.25,
    body: () => `<p><b>ربع المسافة خلفك! 🛣️</b></p><p>مكافأتك: خصّصي أمسية لشيء تحبينه — فيلم، كتاب، أو نزهة. أنتِ تستحقين الاحتفال بالتقدّم، لا بالوصول فقط.</p>${giftQuote(1)}` },
  { id: 'midway', type: 'message', art: '🌗', title: 'رسالة منتصف الرحلة', hint: 'تصل في منتصف الزمن',
    check: s => s.today >= s.midDate,
    body: () => `<p>عزيزتي الرحّالة،</p><p>أنتِ الآن في منتصف الدرب بالضبط. نصف الوقت مضى، ونصفه ينتظرك ممتلئًا بالفرص. لا يهم إن كان النصف الأول مثاليًا أو متعثرًا؛ المهم أن الباص ما زال يسير، وأنكِ ما زلتِ على مقعد القيادة.</p><p>خذي نفسًا عميقًا، وتذكّري لماذا بدأتِ 🤍</p>` },
  { id: 'p50', type: 'gift', art: '🎀', title: 'صندوق نصف المسافة', hint: 'نصفٌ من شيءٍ ما',
    check: s => s.progress >= 0.5,
    body: () => futureLetter('نصف المسافة؟! كنت أعرف أنكِ ستصلين. صرتُ أستيقظ وأنا أعرف أن يومي لي: تمرين، طبق يحبني، وساعة لحلمي. أنتِ من زرعتِ هذا كله — فاستمري، أنا بانتظارك هنا.') },
  { id: 'study50', type: 'gift', art: '✏️', title: 'تحدي المصممة', hint: 'ساعات كثيرة من الحلم',
    check: s => s.hours >= 50,
    body: () => `<p><b>تحدٍّ إضافي مفتوح 🎨</b></p><p>٥٠ ساعة دراسة! تحدّيك: صممي بوستر صغيرًا لرحلتك «دَرْب ١٤٤٨» بما تعلمتِه حتى الآن، واحتفظي به — ستضحكين عليه بحبّ حين تصيرين محترفة.</p>` },
  { id: 'perfect', type: 'badge', art: '👑', title: 'وسام الأسبوع الذهبي', hint: 'أسبوع لا يُنسى',
    check: s => s.perfectWeek,
    body: () => `<p>أسبوع ذهبي: ٣ تمارين، ٥ أيام أكل صحي، و٥ أيام دراسة. هذا أسبوع يُكتب في الدفتر بالذهب!</p>` },
  { id: 'comeback', type: 'badge', art: '🌈', title: 'وسام العودة الأجمل', hint: 'يُمنح لمن يعود',
    check: s => s.comeback,
    body: () => `<p>غبتِ أيامًا ثم عدتِ — وهذه أشجع خطوة في أي رحلة. العودة بعد التوقف إنجاز، لا فشل 🌈</p>` },
  { id: 'ist1000', type: 'message', art: '🤍', title: 'ألف استغفار', hint: 'رفيق الطريق الهادئ',
    check: s => s.ist >= 1000,
    body: () => `<p>ألف استغفار في رحلتك! ${QUOTES[4].q} <small class="muted">(${QUOTES[4].s})</small></p>` },
  { id: 'challenge3', type: 'badge', art: '🏅', title: 'وسام صائدة التحديات', hint: 'تحديات الأسابيع',
    check: s => s.challenges >= 3,
    body: () => `<p>أنهيتِ ٣ تحديات أسبوعية! أنتِ لا تكتفين بالعادة؛ أنتِ تتحدين نفسك.</p>` },
  { id: 'p75', type: 'gift', art: '🎟️', title: 'تذكرة الثلاثة أرباع', hint: 'ثلاثة أرباع من شيءٍ ما',
    check: s => s.progress >= 0.75,
    body: () => `<p><b>تذكرة VIP 🎟️</b></p><p>٧٥٪ من المسافة! مكافأتك: اشتري لنفسك أداة تصميم صغيرة كنتِ تؤجلينها — قلم، دفتر سكتش، أو خط جديد.</p>${giftQuote(2)}` },
  { id: 'study100', type: 'badge', art: '✒️', title: 'وسام يد المصممة', hint: 'مئة من شيءٍ ما',
    check: s => s.hours >= 100,
    body: () => `<p>١٠٠ ساعة في حلمك! الآن يمكنك القول بثقة: أنا مصممة في طور الاحتراف.</p>` },
  { id: 'ist10000', type: 'badge', art: '📿', title: 'وسام القلب المطمئن', hint: 'رقم كبير جدًا… بهدوء',
    check: s => s.ist >= 10000,
    body: () => `<p>عشرة آلاف استغفار! قلبٌ مطمئن هو أجمل ما تحملينه معك إلى محطة الوصول.</p>` },
  { id: 'secret', type: 'secret', art: '🌌', title: 'واحة النجوم السرية', hint: 'منطقة سرّية… لمن يثبت طويلًا',
    check: s => s.longest >= 14 && s.full >= 7,
    body: () => `<p>اكتشفتِ «واحة النجوم» السرية! لا يصل إليها إلا من جمع الثبات والاكتمال. انزلي إلى قسم الكنوز لتري ما تخبئه لكِ.</p>` }
];

function certificate(s) {
  const name = S.name ? esc(S.name) : 'الرحّالة';
  return `<div class="cert"><div class="seal-big">🏅</div><h3>شهادة إنجاز</h3>
    <p>تشهد «دَرْب ${yr(TARGET_YEAR)}» بأن</p><p style="font-family:var(--display);font-size:1.5rem">${name}</p>
    <p>أتمّت <b>٣٠ يومًا</b> من الحضور في رحلتها نحو نسخة أفضل،<br>بـ ${fmt(s.body)} تمرين، و${fmt(s.food)} يوم أكل صحي، و${fmt(s.hours, 1)} ساعة دراسة.</p>
    <p class="muted">${hijriStr(s.today)}</p></div>`;
}

/* ---------------- weekly challenges ---------------- */
const CHALLENGES = [
  { t: '٣ تمارين هذا الأسبوع', d: 'جسدك يستحق ٣ مواعيد معكِ.', goal: 3, val: w => w.body, u: 'تمرين' },
  { t: '٥ أيام أكل صحي', d: 'خمسة أطباق تحبك وتحبينها.', goal: 5, val: w => w.food, u: 'يوم' },
  { t: '٥ ساعات دراسة', d: 'خمس ساعات تقربك من لقب «مصممة».', goal: 5, val: w => w.hours, u: 'ساعة' },
  { t: 'يومان كاملان', d: 'العادات الثلاث في يوم واحد — مرتين هذا الأسبوع.', goal: 2, val: w => w.full, u: 'يوم كامل' },
  { t: '٧٠٠ استغفار', d: 'مئة كل يوم… زادٌ هادئ للطريق.', goal: 700, val: w => w.ist, u: 'استغفار' },
  { t: '٤ أيام دراسة', d: 'جلسة قصيرة أفضل من لا شيء.', goal: 4, val: w => w.studyDays, u: 'يوم' },
  { t: 'حضور ٥ أيام', d: 'سجّلي ولو إنجازًا واحدًا في ٥ أيام.', goal: 5, val: w => w.active, u: 'يوم' },
  { t: '١٢ مهمة هذا الأسبوع', d: 'كل مهمة تدفع الباص للأمام.', goal: 12, val: w => w.tasks, u: 'مهمة' }
];
const challengeFor = d => { const ws = weekStart(d); const idx = Math.floor(ws.getTime() / (7 * 864e5)); return CHALLENGES[((idx % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length]; };

/* ---------------- sound & celebrations ---------------- */
let actx;
function chime(kind = 'ok') {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === 'big' ? [523, 659, 784, 1046] : kind === 'soft' ? [660] : [587, 880];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.09;
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.5);
    });
  } catch (e) { /* audio optional */ }
}

const cv = $('#confetti'), cx = cv.getContext('2d');
let parts = [], rafOn = false;
function sizeCanvas() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
sizeCanvas(); addEventListener('resize', sizeCanvas);
function burst(x, y, n = 60, palette = [COLORS.bus, COLORS.body, COLORS.food, COLORS.study, '#F7A9C4', '#9FD8F0']) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dpr = devicePixelRatio;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 7;
    parts.push({ x: x * dpr, y: y * dpr, vx: Math.cos(a) * v * dpr, vy: (Math.sin(a) * v - 4) * dpr, g: 0.25 * dpr,
      s: (4 + Math.random() * 5) * dpr, c: palette[i % palette.length], r: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 90 + Math.random() * 40, sh: Math.random() < .3 ? 'c' : 'r' });
  }
  if (!rafOn) { rafOn = true; requestAnimationFrame(tick); }
}
function tick() {
  cx.clearRect(0, 0, cv.width, cv.height);
  parts = parts.filter(p => p.life > 0);
  for (const p of parts) {
    p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
    cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
    if (p.sh === 'c') { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    cx.restore();
  }
  if (parts.length) requestAnimationFrame(tick); else { rafOn = false; cx.clearRect(0, 0, cv.width, cv.height); }
}
function fireworks(times = 6) {
  for (let i = 0; i < times; i++) setTimeout(() => burst(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * (0.2 + Math.random() * 0.35), 70), i * 380);
}
function floater(x, y, text) {
  const el = document.createElement('div'); el.className = 'floater'; el.textContent = text;
  el.style.left = (x - 20) + 'px'; el.style.top = (y - 20) + 'px'; document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = msg;
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), 3700);
}

/* ---------------- modal queue ---------------- */
const modalQ = [];
let modalOpen = false;
function showModal(html, opts = {}) {
  modalQ.push({ html, opts });
  if (!modalOpen) nextModal();
}
function nextModal() {
  const m = modalQ.shift();
  if (!m) { modalOpen = false; return; }
  modalOpen = true;
  $('#modalBody').innerHTML = m.html;
  $('#modal').hidden = false;
  $('#modal').dataset.locked = m.opts.locked ? '1' : '';
  $('.modal-x').hidden = !!m.opts.locked;
  m.opts.onOpen && m.opts.onOpen($('#modalBody'));
  if (m.opts.celebrate === 'big') { fireworks(); chime('big'); }
  else if (m.opts.celebrate) { burst(innerWidth / 2, innerHeight / 3, 90); chime('big'); }
}
function closeModal(force) {
  if ($('#modal').dataset.locked && !force) return;
  $('#modal').hidden = true; modalOpen = false;
  setTimeout(nextModal, 250);
}
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-print]')) { window.print(); return; } if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ---------------- global SVG defs ---------------- */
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

/* ---------------- SVG art helpers ---------------- */
const rnd = (() => { let s = 1448; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function busSVG() {
  return `<g class="bus-body">
    <ellipse cx="0" cy="2" rx="86" ry="9" fill="#3a2e39" opacity=".22" filter="url(#fSoft)"/>
    <rect x="-66" y="-100" width="34" height="14" rx="4" fill="#8063D8"/><rect x="-62" y="-104" width="10" height="5" rx="2" fill="#6249B5"/>
    <rect x="-28" y="-98" width="28" height="12" rx="4" fill="#1FA08A"/><rect x="4" y="-96" width="24" height="10" rx="3" fill="#E0703F"/>
    <rect x="-72" y="-88" width="120" height="6" rx="3" fill="#C98A2B"/>
    <rect x="-84" y="-84" width="168" height="72" rx="22" fill="url(#gBus)"/>
    <path d="M-84 -40 H84 V-26 H-84Z" fill="#E9873F" opacity=".95"/>
    <text x="10" y="-29.5" font-size="11" font-weight="800" fill="#fff" text-anchor="middle" font-family="Tajawal,sans-serif" direction="rtl">دَرْب ١٤٤٨</text>
    <path d="M-84 -56 Q-84 -78 -62 -78 H-54 V-44 H-84Z" fill="url(#gGlass)"/>
    <path d="M-80 -60 Q-78 -72 -66 -74" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${-46 + i * 30}" y="-74" width="24" height="26" rx="7" fill="url(#gGlass)"/>`).join('')}
    <circle cx="-34" cy="-58" r="9" fill="#B9A6EE"/><circle cx="-34" cy="-56" r="6" fill="#F6CFAE"/><circle cx="-36" cy="-57" r="1" fill="#3A2E39"/><path d="M-37 -53.5 q2 1.5 4 0" stroke="#C9502A" stroke-width="1" fill="none"/>
    <circle cx="-81" cy="-30" r="5" fill="#FFF6C2" stroke="#D9932A" stroke-width="1.5"/>
    <rect x="78" y="-44" width="6" height="12" rx="3" fill="#E86A5B"/>
    <rect x="-88" y="-16" width="176" height="9" rx="4.5" fill="#C98A2B"/>
    <g transform="translate(34,-104)"><circle r="8" fill="#FFD56B"/><circle cx="-3" cy="-2" r="1.6" fill="#3A2E39"/><path d="M-8 0 l-5 1.5 5 1.5z" fill="#E0703F"/><path d="M3 -1 q6 -6 10 0" stroke="#E9A22C" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  </g>
  ${[-50, 52].map(x => `<g transform="translate(${x},-8)"><g class="wheel"><circle r="15" fill="#3A2E39"/><circle r="7.5" fill="#EDE6DA"/><path d="M-7 0H7M0 -7V7" stroke="#B8AD9C" stroke-width="2"/></g></g>`).join('')}`;
}
function cloud(x, y, s = 1, dur = 50, delay = 0) {
  return `<g class="cloud" style="animation-duration:${dur}s;animation-delay:-${delay}s;animation-direction:alternate"><g transform="translate(${x},${y}) scale(${s})">
    <ellipse cx="0" cy="8" rx="62" ry="10" fill="#9fbfd8" opacity=".25"/>
    <ellipse cx="-30" cy="0" rx="34" ry="22" fill="#fff"/><ellipse cx="8" cy="-12" rx="38" ry="30" fill="#fff"/><ellipse cx="42" cy="2" rx="28" ry="20" fill="#fff"/>
    <ellipse cx="0" cy="6" rx="64" ry="14" fill="#fff"/></g></g>`;
}
function bird(x, y, dur = 22, delay = 0) {
  return `<g class="bird" style="animation-duration:${dur}s;animation-delay:-${delay}s"><path transform="translate(${x},${y})" d="M0 0 q7 -7 13 0 q6 -7 13 0" stroke="#5B4E5A" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
}
function tree(x, y, s = 1, grad = 'gTree') {
  return `<g class="sway" style="animation-delay:-${(rnd() * 4).toFixed(2)}s"><g transform="translate(${x},${y}) scale(${s})">
    <ellipse cx="0" cy="2" rx="26" ry="6" fill="#2f5a3a" opacity=".18"/>
    <rect x="-5" y="-34" width="10" height="36" rx="4" fill="#9C6B4A"/>
    <circle cx="-14" cy="-44" r="20" fill="url(#${grad})"/><circle cx="14" cy="-46" r="19" fill="url(#${grad})"/><circle cx="0" cy="-64" r="22" fill="url(#${grad})"/>
    <circle cx="-6" cy="-70" r="6" fill="#fff" opacity=".25"/></g></g>`;
}
function pine(x, y, s = 1) {
  return `<g class="sway" style="animation-delay:-${(rnd() * 4).toFixed(2)}s"><g transform="translate(${x},${y}) scale(${s})">
    <ellipse cx="0" cy="2" rx="22" ry="5" fill="#2f5a3a" opacity=".18"/><rect x="-4" y="-16" width="8" height="18" fill="#8A5C3E"/>
    <path d="M0 -92 L22 -46 H-22Z M0 -72 L28 -26 H-28Z M0 -52 L32 -12 H-32Z" fill="url(#gPine)"/>
    <path d="M0 -92 L-8 -76" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/></g></g>`;
}
function house(x, y, w, h, wall, roof) {
  return `<g transform="translate(${x},${y})" filter="url(#fDrop)">
    <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="6" fill="${wall}"/>
    <path d="M${-w / 2 - 8} ${-h + 4} L0 ${-h - w * 0.45} L${w / 2 + 8} ${-h + 4}Z" fill="${roof}"/>
    <rect x="${-w / 4 - 7}" y="${-h + 14}" width="14" height="14" rx="3" fill="#FFE8A3"/><rect x="${w / 4 - 7}" y="${-h + 14}" width="14" height="14" rx="3" fill="#FFE8A3"/>
    <rect x="-7" y="-22" width="14" height="22" rx="4" fill="#B97A55"/></g>`;
}
function balloon(x, y, c1, c2, delay = 0) {
  return `<g class="balloon" style="animation-delay:-${delay}s"><g transform="translate(${x},${y})">
    <path d="M0 -60 C34 -60 40 -26 22 -2 L8 14 H-8 L-22 -2 C-40 -26 -34 -60 0 -60Z" fill="${c1}"/>
    <path d="M0 -60 C12 -60 14 -26 6 -2 L3 14 H-3 L-6 -2 C-14 -26 -12 -60 0 -60Z" fill="${c2}"/>
    <ellipse cx="-12" cy="-40" rx="6" ry="12" fill="#fff" opacity=".35"/>
    <path d="M-8 14 L-7 26 M8 14 L7 26" stroke="#8A6A50" stroke-width="1.5"/><rect x="-9" y="26" width="18" height="12" rx="3" fill="#B97A55"/></g></g>`;
}
function gift(x, y, s, c, rib) {
  return `<g transform="translate(${x},${y}) scale(${s})" filter="url(#fDrop)"><rect x="-14" y="-24" width="28" height="24" rx="4" fill="${c}"/><rect x="-16" y="-30" width="32" height="8" rx="3" fill="${c}"/>
    <rect x="-3" y="-30" width="6" height="30" fill="${rib}"/><path d="M0 -30 C-10 -42 -18 -32 0 -30 C18 -32 10 -42 0 -30" fill="${rib}"/></g>`;
}
function butterfly(x, y, c, d = 0) {
  return `<g class="butterfly" style="animation-delay:-${d}s"><g transform="translate(${x},${y})"><ellipse cx="-5" cy="-3" rx="6" ry="8" fill="${c}"/><ellipse cx="5" cy="-3" rx="6" ry="8" fill="${c}"/><ellipse cx="-4" cy="6" rx="4" ry="5" fill="${c}" opacity=".8"/><ellipse cx="4" cy="6" rx="4" ry="5" fill="${c}" opacity=".8"/><rect x="-1" y="-8" width="2" height="16" rx="1" fill="#3A2E39"/></g></g>`;
}
function catmull(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
function postcard(st, small) {
  const [a, b] = st.sky;
  return `<svg viewBox="0 0 400 ${small ? 170 : 210}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="pc${st.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="400" height="210" fill="url(#pc${st.id})"/>
    <circle cx="330" cy="50" r="26" fill="url(#gSun)"/>${cloud(90, 50, .6, 30)}${cloud(260, 80, .45, 40, 8)}
    <path d="M0 140 Q100 100 200 130 T400 120 V210 H0Z" fill="#A7D8A8"/><path d="M0 160 Q120 140 220 158 T400 150 V210 H0Z" fill="#8CC99A"/>
    <path d="M410 175 C300 160 220 190 120 172 S-10 182 -10 182" stroke="#8E8090" stroke-width="24" fill="none" stroke-linecap="round"/>
    <path d="M410 175 C300 160 220 190 120 172 S-10 182 -10 182" stroke="#fff" stroke-width="2" stroke-dasharray="10 12" fill="none"/>
    <text x="200" y="${small ? 100 : 112}" font-size="${small ? 58 : 72}" text-anchor="middle">${st.emoji}</text>
    <g transform="translate(290,178) scale(.42)" class="bus-idle">${busSVG()}</g></svg>`;
}

/* ---------------- MAP ---------------- */
const ROAD_PTS = [[3080, 430], [2870, 470], [2620, 395], [2370, 455], [2110, 385], [1860, 460], [1610, 400], [1360, 468], [1110, 392], [860, 452], [610, 398], [360, 455], [120, 415]];
const ROAD_D = catmull(ROAD_PTS);
let roadPath, roadLen, busEl, busFrac = 0, mapBuilt = false;

function pointAt(f) {
  const L = clamp(f, 0, 1) * roadLen, p = roadPath.getPointAtLength(L);
  const p2 = roadPath.getPointAtLength(clamp(L + 2, 0, roadLen)), p1 = roadPath.getPointAtLength(clamp(L - 2, 0, roadLen));
  let ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI - 180;
  while (ang < -180) ang += 360; while (ang > 180) ang -= 360;
  return { x: p.x, y: p.y, ang };
}

function buildMap(st) {
  // measure road with a temporary attached svg
  const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  tmp.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  const tp = document.createElementNS('http://www.w3.org/2000/svg', 'path'); tp.setAttribute('d', ROAD_D);
  tmp.appendChild(tp); document.body.appendChild(tmp);
  roadPath = tp; roadLen = tp.getTotalLength();
  const fr = st.stTasks.map(t => t / st.target);
  const P = fr.map(f => pointAt(f));
  const F = f => pointAt(f);

  let sky = `<linearGradient id="gSky" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#D3EEFB"/><stop offset=".4" stop-color="#BFE2F5"/><stop offset=".7" stop-color="#F6DCC2"/><stop offset=".88" stop-color="#E7B8B8"/><stop offset="1" stop-color="#9F8CD0"/></linearGradient>
    <linearGradient id="gGround" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#B7E1B0"/><stop offset=".55" stop-color="#A9D9A3"/><stop offset=".8" stop-color="#C6CFA0"/><stop offset="1" stop-color="#B8A9C9"/></linearGradient>
    <linearGradient id="gGround2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".06"/></linearGradient>
    <linearGradient id="gMount" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7AEE0"/><stop offset="1" stop-color="#D8D2F0"/></linearGradient>
    <linearGradient id="gHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED2A0"/><stop offset="1" stop-color="#C3E6BE"/></linearGradient>
    <linearGradient id="gFog" gradientUnits="userSpaceOnUse" x1="-320" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#F5F2FA" stop-opacity=".97"/><stop offset=".7" stop-color="#F5F2FA" stop-opacity=".9"/><stop offset="1" stop-color="#F5F2FA" stop-opacity="0"/></linearGradient>
    <mask id="moonMask"><rect x="0" y="0" width="600" height="300" fill="#fff"/><circle cx="278" cy="88" r="30" fill="#000"/></mask>`;

  let g = `<svg viewBox="0 0 ${MAP_W} ${MAP_H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="خريطة رحلة الباص من محطة الانطلاق حتى نهاية ١٤٤٨" font-family="Tajawal,sans-serif"><defs>${sky}</defs>
  <rect width="${MAP_W}" height="${MAP_H}" fill="url(#gSky)"/>`;
  // stars & moon (west / end)
  for (let i = 0; i < 40; i++) { const x = rnd() * 800, y = 20 + rnd() * 200; g += `<circle class="star" style="animation-delay:-${(rnd() * 3).toFixed(1)}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1 + rnd() * 1.8).toFixed(1)}" fill="#FFF7DA"/>`; }
  g += `<circle cx="260" cy="96" r="60" fill="url(#gGlow)" opacity=".5"/><circle cx="260" cy="96" r="34" fill="#FFF3C4" mask="url(#moonMask)"/>`;
  // sun (east / start)
  g += `<circle class="sun-glow" cx="2960" cy="110" r="110" fill="url(#gGlow)"/><circle cx="2960" cy="110" r="50" fill="url(#gSun)"/>`;
  // far mountains
  g += `<path d="M300 300 L420 210 L520 260 L660 150 L780 250 L900 180 L1040 270 L1180 120 L1320 240 L1440 170 L1580 260 L1700 140 L1840 250 L1960 190 L2100 300Z" fill="url(#gMount)" opacity=".9"/>
    <path d="M660 150 L630 175 L650 172 L668 182 L690 168Z M1180 120 L1150 150 L1170 146 L1188 156 L1208 142Z M1700 140 L1672 166 L1692 162 L1708 172 L1726 158Z" fill="#fff" opacity=".9"/>`;
  // rolling hills
  g += `<path d="M0 300 C200 240 380 280 560 250 S920 230 1100 270 1500 220 1760 262 2200 230 2460 258 2900 220 3200 255 V340 H0Z" fill="url(#gHill)"/>`;
  // clouds & birds
  [[2700, 70, .9, 60], [2300, 120, .7, 45], [1900, 60, 1, 70], [1500, 110, .65, 50], [1100, 70, .8, 65], [700, 130, .6, 40], [2950, 210, .55, 55], [400, 190, .5, 48]]
    .forEach(([x, y, s, d], i) => { g += cloud(x, y, s, d, i * 7); });
  g += bird(2600, 160, 26, 0) + bird(2640, 180, 26, 1) + bird(1750, 120, 30, 5) + bird(1780, 135, 30, 6);
  // ground
  g += `<path d="M0 320 C300 300 600 330 900 312 S1500 296 1800 318 2400 300 2700 316 3100 300 3200 310 V${MAP_H} H0Z" fill="url(#gGround)"/>
        <path d="M0 320 C300 300 600 330 900 312 S1500 296 1800 318 2400 300 2700 316 3100 300 3200 310 V${MAP_H} H0Z" fill="url(#gGround2)"/>`;

  /* --- zone: start town --- */
  g += house(3020, 340, 64, 52, '#FBE6D2', '#E0703F') + house(3110, 330, 50, 42, '#E9F3FB', '#8063D8') + house(2930, 330, 46, 40, '#FFF1CC', '#1FA08A');
  g += tree(2860, 340, .8) + tree(3170, 350, .7, 'gTree2');
  /* --- zone: habits garden (s1) --- */
  const p1 = P[1];
  for (let i = 0; i < 9; i++) { const x = p1.x + 30 - i * 26, y = p1.y - 58 - (i % 2) * 8; g += `<g transform="translate(${x},${y})"><ellipse cx="0" cy="2" rx="11" ry="4" fill="#9C6B4A" opacity=".6"/><path d="M0 0 V-14" stroke="#4E9F6E" stroke-width="2.5"/><ellipse cx="-6" cy="-14" rx="7" ry="4" fill="#7DCB8F" transform="rotate(-25 -6 -14)"/><ellipse cx="6" cy="-16" rx="7" ry="4" fill="#5FB97A" transform="rotate(25 6 -16)"/></g>`; }
  for (let i = 0; i < 26; i++) { const x = 2300 + rnd() * 700, y = 330 + rnd() * 30; g += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2.5 + rnd() * 2).toFixed(1)}" fill="${['#F7A9C4', '#FFE08A', '#fff', '#C9BEF0'][i % 4]}"/>`; }
  g += tree(2700, 330, .9) + tree(2560, 345, .75, 'gTree2') + tree(2420, 330, .85);
  /* --- zone: river & bridge (s2) --- */
  const p2 = P[2];
  g += `<path d="M${p2.x + 20} 300 C${p2.x - 10} 360 ${p2.x + 40} 420 ${p2.x - 20} ${MAP_H} H${p2.x + 70} C${p2.x + 110} 420 ${p2.x + 60} 360 ${p2.x + 70} 300Z" fill="url(#gRiver)"/>
        <g class="water"><path d="M${p2.x + 30} 340 q10 -5 20 0 M${p2.x + 20} 480 q12 -5 24 0 M${p2.x + 36} 510 q10 -5 20 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
  g += pine(p2.x + 170, 330, .8) + pine(p2.x + 230, 340, .7) + tree(p2.x - 150, 335, .8);
  /* --- zone: forest between s2 and s3 --- */
  for (let i = 0; i < 10; i++) { const f = fr[2] + 0.04 + i * ((fr[3] - fr[2] - 0.08) / 9); const q = F(f); g += pine(q.x + (i % 2 ? 18 : -10), 322 + (i % 3) * 8, .7 + (i % 3) * .12); }
  /* --- zone: trophy hill (s3) --- */
  const p3 = P[3];
  g += `<path d="M${p3.x - 190} 330 C${p3.x - 120} 220 ${p3.x + 120} 220 ${p3.x + 190} 330Z" fill="#9FD39E"/><path d="M${p3.x - 190} 330 C${p3.x - 120} 220 ${p3.x + 120} 220 ${p3.x + 190} 330Z" fill="url(#gGround2)"/>
    <g transform="translate(${p3.x + 10},236)" filter="url(#fDrop)"><path d="M-26 -50 H26 V-34 C26 -10 12 0 0 0 C-12 0 -26 -10 -26 -34Z" fill="url(#gGold)"/>
    <path d="M-26 -44 C-44 -44 -42 -20 -22 -18 M26 -44 C44 -44 42 -20 22 -18" stroke="#E2AA2E" stroke-width="5" fill="none"/><rect x="-6" y="0" width="12" height="10" fill="#E2AA2E"/><rect x="-18" y="10" width="36" height="9" rx="3" fill="#B97A55"/>
    <text x="0" y="-22" font-size="18" text-anchor="middle">⭐</text></g>
    <path d="M${p3.x - 120} 290 Q${p3.x - 60} 270 ${p3.x - 20} 280" stroke="#8A6A50" stroke-width="1.5" fill="none"/>${[0, 1, 2, 3].map(i => `<path d="M${p3.x - 112 + i * 26} ${286 - i * 4} l6 12 l6 -12z" fill="${[COLORS.body, COLORS.food, COLORS.study, COLORS.bus][i]}"/>`).join('')}`;
  /* --- zone: balloons & gifts (s4) --- */
  const p4 = P[4];
  g += balloon(p4.x + 120, 130, '#F7A9C4', '#E0703F', 0) + balloon(p4.x - 60, 90, '#C9BEF0', '#8063D8', 2) + balloon(p4.x - 220, 150, '#BDEBDD', '#1FA08A', 4) + balloon(p4.x + 260, 200, '#FFE08A', '#F5B83D', 1);
  g += gift(p4.x + 70, p4.y - 40, 1, '#F7A9C4', '#8063D8') + gift(p4.x + 102, p4.y - 36, .8, '#BDEBDD', '#E0703F') + gift(p4.x + 86, p4.y - 62, .7, '#FFE08A', '#1FA08A');
  g += tree(p4.x - 140, 330, .8, 'gTree2') + tree(p4.x + 200, 335, .7);
  /* --- zone: lavender fields & butterflies (s5) --- */
  const p5 = P[5];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) { const x = p5.x - 230 + i * 30 + (r % 2) * 14, y = 318 + r * 12; g += `<ellipse cx="${x}" cy="${y}" rx="4" ry="9" fill="${r % 2 ? '#B9A6EE' : '#9C88E0'}"/>`; }
  g += `<g class="sway"><g transform="translate(${p5.x + 160},340)"><rect x="-6" y="-50" width="12" height="52" rx="5" fill="#9C6B4A"/><circle cx="-20" cy="-60" r="24" fill="url(#gBlossom)"/><circle cx="20" cy="-62" r="22" fill="url(#gBlossom)"/><circle cx="0" cy="-84" r="26" fill="url(#gBlossom)"/></g></g>`;
  g += butterfly(p5.x - 60, 270, '#F7A9C4', 0) + butterfly(p5.x + 40, 250, '#FFE08A', 1) + butterfly(p5.x - 150, 290, '#9FD8F0', 2) + butterfly(p5.x + 110, 290, '#C9BEF0', 1.5);
  /* --- zone: arrival city & gate (s6) --- */
  [[30, 120], [80, 170], [140, 130], [200, 190], [255, 150], [310, 110], [365, 160], [420, 125], [480, 90]].forEach(([x, h], i) => {
    g += `<rect x="${x}" y="${318 - h}" width="48" height="${h}" rx="6" fill="${i % 2 ? '#8A79C4' : '#9D8DD2'}" opacity=".85"/>`;
    for (let wy = 318 - h + 14; wy < 306; wy += 22) g += `<rect x="${x + 10}" y="${wy}" width="8" height="10" rx="2" fill="#FFE8A3" opacity="${rnd() > .3 ? .95 : .3}"/><rect x="${x + 28}" y="${wy}" width="8" height="10" rx="2" fill="#FFE8A3" opacity="${rnd() > .3 ? .95 : .3}"/>`;
  });
  g += `<g transform="translate(540,318)"><rect x="-8" y="-170" width="16" height="170" fill="#9D8DD2"/><rect x="-14" y="-120" width="28" height="8" rx="3" fill="#8A79C4"/><path d="M-10 -170 Q0 -196 10 -170Z" fill="#8A79C4"/><path d="M0 -196 v-12" stroke="#FFE08A" stroke-width="3"/></g>`;
  const p6 = P[6];
  g += `<g transform="translate(${p6.x + 10},${p6.y - 4})" filter="url(#fDrop)">
    <rect x="-82" y="-150" width="22" height="150" rx="6" fill="#F8EFE0"/><rect x="60" y="-150" width="22" height="150" rx="6" fill="#F8EFE0"/>
    <path d="M-82 -140 Q0 -230 82 -140 V-118 Q0 -200 -82 -118Z" fill="#F5B83D"/>
    <text x="0" y="-150" font-size="30" text-anchor="middle" font-weight="800" fill="#7A4A00" font-family="'Baloo Bhaijaan 2',Tajawal,sans-serif">١٤٤٨</text>
    <path d="M10 -205 a14 14 0 1 0 0 0.1Z" fill="none"/><circle cx="0" cy="-206" r="13" fill="#FFF3C4"/><circle cx="6" cy="-210" r="11" fill="#F5B83D"/>
    ${[-52, -26, 0, 26, 52].map((x, i) => `<g transform="translate(${x},${-128 + Math.abs(x) * 0.35})"><path d="M0 -8 v8" stroke="#8A6A50"/><rect x="-6" y="0" width="12" height="16" rx="5" fill="${['#E0703F', '#1FA08A', '#8063D8', '#1FA08A', '#E0703F'][i]}"/><circle cy="8" r="3" fill="#FFE8A3"/></g>`).join('')}
  </g>`;
  // front decorations (in front of road, lower band)
  for (let i = 0; i < 40; i++) { const x = rnd() * 3200, y = 500 + rnd() * 34; g += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q-4 -10 0 -16 q4 6 0 16" fill="#7DBE8F" opacity=".8"/>`; }
  g += tree(2480, 535, .9) + tree(1560, 540, .8, 'gTree2') + pine(1000, 540, .8) + tree(420, 540, .8, 'gBlossom');

  // road
  g += `<path d="${ROAD_D}" stroke="#7E6E80" stroke-width="58" fill="none" stroke-linecap="round" opacity=".25" transform="translate(0,8)" filter="url(#fSoft)"/>
    <path d="${ROAD_D}" stroke="#E8DCC6" stroke-width="62" fill="none" stroke-linecap="round"/>
    <path d="${ROAD_D}" stroke="#8E8090" stroke-width="50" fill="none" stroke-linecap="round"/>
    <path id="roadDone" d="${ROAD_D}" stroke="#F5B83D" stroke-width="12" fill="none" stroke-linecap="round" opacity=".55" stroke-dasharray="0 ${roadLen.toFixed(0)}"/>
    <path d="${ROAD_D}" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="18 22" opacity=".9"/>`;
  // bridge over the river (s2)
  const bA = F(fr[2] - 0.016), bB = F(fr[2] + 0.016);
  g += `<g filter="url(#fDrop)"><path d="M${bA.x} ${bA.y - 30} Q${p2.x + 30} ${p2.y - 44} ${bB.x} ${bB.y - 30}" stroke="#B97A55" stroke-width="6" fill="none"/>
    <path d="M${bA.x} ${bA.y + 30} Q${p2.x + 30} ${p2.y + 18} ${bB.x} ${bB.y + 30}" stroke="#B97A55" stroke-width="6" fill="none"/>
    ${[0, 1, 2, 3, 4].map(i => { const q = F(fr[2] - 0.016 + i * 0.008); return `<rect x="${q.x - 3}" y="${q.y - 44}" width="6" height="16" rx="2" fill="#9C6B4A"/><rect x="${q.x - 3}" y="${q.y + 24}" width="6" height="16" rx="2" fill="#9C6B4A"/>`; }).join('')}</g>`;
  // milestones every 10%
  for (let i = 1; i < 10; i++) { const q = F(i / 10); g += `<g transform="translate(${q.x},${q.y + 42})"><rect x="-16" y="-10" width="32" height="20" rx="6" fill="#fff" opacity=".85"/><text y="5" font-size="11" text-anchor="middle" fill="#5B4E5A" font-weight="700">${fmt(Math.round(TOTAL_KM * i / 10))}</text></g>`; }
  // station nodes
  g += `<g id="stationNodes"></g>`;
  // fog of the unknown
  g += `<g id="fog" class="fog" style="transform:translateX(0px)">
    <rect x="-3800" y="0" width="3800" height="${MAP_H}" fill="url(#gFog)"/>
    ${[60, 150, 240, 330, 420, 500].map((y, i) => cloud(-60 - (i % 2) * 50, y, 1.1 + (i % 3) * .2, 0)).join('').replaceAll('class="cloud"', '')}
    <text x="-420" y="${MAP_H / 2}" font-size="22" text-anchor="middle" fill="#8E8090" font-weight="700">☁️ أراضٍ لم تُكتشف بعد…</text></g>`;
  // bus
  g += `<g id="busG"><g id="busInner" class="bus-idle">${busSVG()}</g></g></svg>`;

  $('#mapInner').innerHTML = g;
  tmp.remove();
  roadPath = $('#mapInner svg path[id="roadDone"]');
  roadLen = roadPath.getTotalLength();
  busEl = $('#busG');
  mapBuilt = true;
  enableDragScroll($('#mapScroller'));
}

function renderStationsOnMap(st) {
  const fr = st.stTasks.map(t => t / st.target);
  const nextIdx = st.stationsUnlocked < STATIONS.length ? st.stationsUnlocked : -1;
  $('#stationNodes').innerHTML = STATIONS.map((s, i) => {
    const p = pointAt(fr[i]);
    const state = i < st.stationsUnlocked ? 'done' : i === nextIdx ? 'next' : 'locked';
    const ring = state === 'done' ? '#7DBE8F' : state === 'next' ? COLORS.bus : '#CFC6D6';
    const emoji = state === 'locked' ? '🔒' : s.emoji;
    const by = i === STATIONS.length - 1 ? -268 : i % 2 ? -150 : -100;
    return `<g class="station-node" data-st="${i}" transform="translate(${p.x},${p.y})" tabindex="0" role="button" aria-label="${s.name}">
      ${i === STATIONS.length - 1 ? '' : `<rect x="-3" y="${by}" width="6" height="${-by - 22}" rx="3" fill="#9C6B4A"/>`}
      <g class="st-badge" filter="url(#fDrop)"><circle cy="${by}" r="30" fill="#fff" stroke="${ring}" stroke-width="5"/>
      ${state === 'next' ? `<circle cy="${by}" r="36" fill="none" stroke="${COLORS.bus}" stroke-width="2" opacity=".6"><animate attributeName="r" values="32;42;32" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".7;0;.7" dur="2s" repeatCount="indefinite"/></circle>` : ''}
      <text y="${by + 10}" font-size="28" text-anchor="middle">${emoji}</text>
      <rect x="-78" y="${by - 66}" width="156" height="28" rx="14" fill="${state === 'done' ? '#E8F6EC' : state === 'next' ? '#FFF1CC' : '#F1EDF5'}" stroke="#fff" stroke-width="2"/>
      <text y="${by - 47}" font-size="14" font-weight="800" text-anchor="middle" fill="#3A2E39" direction="rtl">${s.name}</text></g></g>`;
  }).join('');
  // fog edge: everything beyond the *next* station stays in the mist
  const fog = $('#fog');
  const edge = nextIdx > 0 && nextIdx < STATIONS.length - 1 ? pointAt(fr[nextIdx]).x - 110 : -40;
  fog.style.transform = `translateX(${edge}px)`;
  $$('.station-node').forEach(n => {
    const open = () => openStation(+n.dataset.st);
    n.addEventListener('click', open); n.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}

function placeBus(f) {
  const p = pointAt(f);
  busEl.setAttribute('transform', `translate(${p.x.toFixed(1)},${(p.y + 10).toFixed(1)}) rotate(${p.ang.toFixed(1)})`);
  const rd = $('#roadDone'); rd.setAttribute('stroke-dasharray', `${(f * roadLen).toFixed(1)} ${roadLen.toFixed(0)}`);
}
let busAnim;
function animateBus(to, follow = true) {
  const from = busFrac; busFrac = to;
  cancelAnimationFrame(busAnim);
  const inner = $('#busInner');
  if (Math.abs(to - from) < 1e-4 || matchMedia('(prefers-reduced-motion: reduce)').matches) { placeBus(to); if (follow) scrollToBus(true); return; }
  inner.classList.remove('bus-idle'); inner.classList.add('bus-moving');
  const dur = clamp(Math.abs(to - from) * 30000, 1200, 3600), t0 = performance.now();
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const step = now => {
    const t = clamp((now - t0) / dur, 0, 1), f = from + (to - from) * ease(t);
    placeBus(f); if (follow) scrollToBus(false, f);
    if (t < 1) busAnim = requestAnimationFrame(step);
    else { inner.classList.remove('bus-moving'); inner.classList.add('bus-idle'); }
  };
  busAnim = requestAnimationFrame(step);
}
function scrollToBus(smooth, f = busFrac) {
  const sc = $('#mapScroller'), inner = $('#mapInner');
  const scale = inner.clientWidth / MAP_W, x = pointAt(f).x * scale;
  const left = x - sc.clientWidth / 2;
  if (smooth) sc.scrollTo({ left, behavior: 'smooth' }); else sc.scrollLeft = left;
}
function enableDragScroll(el) {
  let down = false, sx = 0, sl = 0;
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = el.scrollLeft; el.style.cursor = 'grabbing'; });
  addEventListener('pointerup', () => { down = false; el.style.cursor = ''; });
  addEventListener('pointermove', e => { if (down) el.scrollLeft = sl - (e.clientX - sx); });
}

/* ---------------- renderers ---------------- */
let ST; // latest computed stats

function ring(p, color, size = 64, label = '') {
  const r = size / 2 - 6, c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-label="${label}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#00000010" stroke-width="7"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c * clamp(p, 0, 1)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="transition:stroke-dasharray .8s"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size / 4.4}" font-weight="800" fill="#3A2E39" font-family="Tajawal">${label}</text></svg>`;
}

function renderHeader(st) {
  $('#pointsVal').textContent = fmt(st.points);
  $('#hijriToday').textContent = `🌙 ${hijriStr(st.today)} · ${WEEKDAYS[st.today.getDay()]}`;
  const h = new Date().getHours();
  const hi = h < 5 ? 'سهرة هادئة' : h < 12 ? 'صباح الخير' : h < 17 ? 'نهارك سعيد' : 'مساء النور';
  const nm = S.name ? esc(S.name) : 'يا رحّالة';
  $('#heroGreeting').innerHTML = `${hi} ${S.name ? 'يا ' + nm : nm} ${h < 17 ? '🌤️' : '🌙'}`;
  let sub;
  if (st.ended) sub = `انتهت رحلة ${yr(TARGET_YEAR)}… وأنتِ وصلتِ 🎉`;
  else if (st.todayTasks === 3) sub = 'يوم كامل! الباص يغنّي فرحًا اليوم 🎶';
  else if (st.todayTasks > 0) sub = `أنجزتِ ${fmt(st.todayTasks)} من مهام اليوم — الطريق يبتسم لكِ.`;
  else sub = `اليوم ${fmt(st.elapsed)} من ${fmt(st.totalDays)} يومًا. الباص ينتظر أول إنجاز لتتحرك العجلات.`;
  $('#heroSub').textContent = sub;
  $('#cdEnd').textContent = `آخر يوم: ${hijriStr(st.end)} — ${gregStr(st.end)}`;
}
function tickCountdown() {
  const endMs = addDays(END, 1).setHours(0, 0, 0, 0) - Date.now();
  const t = Math.max(0, endMs);
  $('#cdDays').textContent = fmt(Math.floor(t / 864e5));
  $('#cdHours').textContent = fmt(Math.floor(t / 36e5) % 24);
  $('#cdMins').textContent = fmt(Math.floor(t / 6e4) % 60);
  $('#cdSecs').textContent = fmt(Math.floor(t / 1e3) % 60);
}

function renderJourney(st) {
  if (!mapBuilt) buildMap(st);
  renderStationsOnMap(st);
  const next = st.stationsUnlocked < STATIONS.length ? st.stationsUnlocked : -1;
  $('#mapCaption').textContent = next === -1
    ? `قطعتِ الطريق كاملًا: ${yr(TOTAL_KM)} كم 🌙`
    : `قطعتِ ${fmt(st.km)} كم من ${yr(TOTAL_KM)} · المحطة القادمة: ${STATIONS[next].name} بعد ${fmt(st.stTasks[next] - st.done)} مهمة`;
  $('#rpFill').style.width = (st.progress * 100) + '%';
  $('#rpBus').style.right = (st.progress * 100) + '%';
  $('#rpKm').textContent = `${fmt(st.km)} كم · ${pct(st.progress)}`;
  $('#stationsStrip').innerHTML = STATIONS.map((s, i) => {
    const state = i < st.stationsUnlocked ? 'done' : i === next ? 'next' : 'locked';
    const label = state === 'done' ? `وصلتِ ${S.celebrated[s.id] ? '· ' + hijriStr(parseKey(S.celebrated[s.id]), false) : ''}` : state === 'next' ? `باقي ${fmt(st.stTasks[i] - st.done)} مهمة` : 'في الضباب ☁️';
    return `<button class="st-card ${state}" data-st="${i}"><div class="st-emoji">${state === 'locked' ? '🔒' : s.emoji}</div><h4>${s.name}</h4><p>${s.sub}</p><span class="st-state">${label}</span></button>`;
  }).join('');
  $$('#stationsStrip .st-card').forEach(b => b.addEventListener('click', () => openStation(+b.dataset.st)));
}

function companionMessages(st) {
  const m = [];
  const next = st.stationsUnlocked < STATIONS.length ? st.stationsUnlocked : -1;
  const rec = dayRec(keyOf(st.today));
  if (st.ended) m.push('وصلنا! كانت أجمل رحلة رافقتُ فيها أحدًا 🌙 افتحي دفتر الذكريات لتري كل ما صنعتِه.');
  if (st.todayTasks === 0 && !st.ended) m.push('الباص مركون وينتظرك… إنجاز واحد صغير يكفي لتدور العجلات 🚌');
  if (st.todayTasks === 3) m.push('يوم كامل! العادات الثلاث اجتمعت اليوم — هذا بالضبط شكل النسخة التي تحلمين بها ✨');
  if (isWorkoutDay(st.today) && !rec.b && !st.ended) m.push('اليوم من أيام تمرينك 🏃‍♀️ حتى ٢٠ دقيقة تُحسب!');
  if (!isWorkoutDay(st.today)) m.push('اليوم يوم راحة لجسدك 🌿 الراحة جزء من الخطة، لا خروج عنها.');
  if (next > 0) m.push(`باقي ${fmt(st.stTasks[next] - st.done)} مهمة على «${STATIONS[next].name}». أكاد أرى لافتتها من هنا 👀`);
  if (st.currentStreak >= 2) m.push(`سلسلتك الآن ${fmt(st.currentStreak)} أيام متتالية 🔥 لا تدعيها تنطفئ!`);
  if ((rec.i || 0) < S.istGoal) m.push('لا تنسي زاد الطريق: «أستغفر الله وأتوب إليه» 🤍');
  if (st.hours > 0) m.push(`جمعتِ ${fmt(st.hours, 1)} ساعة في دبلوم التصميم — مصممة المستقبل تتشكّل 🎨`);
  m.push('تذكّري: الثبات أهم من الكمال. يومٌ ناقص أفضل من يومٍ غائب 💛');
  m.push(`تبقّى ${fmt(st.remaining)} يومًا على نهاية ${yr(TARGET_YEAR)}. كل يومٍ منها فرصة جديدة.`);
  return m;
}
let compIdx = 0;
function renderCompanion(st, msg) {
  const list = companionMessages(st);
  const el = $('#companionMsg');
  el.classList.remove('typing'); void el.offsetWidth; el.classList.add('typing');
  el.textContent = msg || list[compIdx % list.length];
}
$('#companion').addEventListener('click', () => { compIdx++; renderCompanion(ST); });

/* ----- today ----- */
const HABITS = {
  body: { key: 'b', icon: '🏃‍♀️', title: 'جسدي أولويتي', station: 'المحطة الأولى' },
  food: { key: 'f', icon: '🥗', title: 'غذائي أسلوب حياة', station: 'المحطة الثانية' },
  study: { key: 's', icon: '📚', title: 'حلمي يستحق', station: 'المحطة الثالثة' }
};
let studyStep = null;
function renderToday(st) {
  const k = keyOf(st.today), rec = dayRec(k);
  const dayNo = clamp(diffDays(st.start, st.today) + 1, 1, st.totalDays);
  $('#todayDateLabel').textContent = `${WEEKDAYS[st.today.getDay()]} · ${hijriStr(st.today)} · ${gregStr(st.today)}`;
  $('#dayNumber').textContent = fmt(dayNo);
  const possible = 2 + (isWorkoutDay(st.today) ? 1 : 0);
  $('#ticketTitle').textContent = st.ended ? 'انتهت الرحلة 🌙' : st.todayTasks >= possible ? 'أنهيتِ محطة اليوم! 🎉' : 'محطة اليوم';
  $('#todayRing').innerHTML = ring(st.todayTasks / possible, COLORS.bus, 64, `${fmt(st.todayTasks)}/${fmt(possible)}`);

  // gentle note: missed yesterday → no guilt
  const y = addDays(st.today, -1), note = $('#gentleNote');
  if (!st.ended && y >= st.start && tasksOf(dayRec(keyOf(y))) === 0) {
    note.hidden = false; note.innerHTML = '🌱 <b>لا بأس، الرحلة مستمرة، نبدأ من جديد.</b> الأمس لا يُلغي الطريق الذي قطعتِه، واليوم صفحة بيضاء.';
  } else note.hidden = true;

  const ws = weekStart(st.today), W = st.weeks[keyOf(ws)] || { body: 0, food: 0, studyDays: 0, hours: 0 };
  const dis = st.ended ? 'disabled' : '';
  if (studyStep === null) studyStep = S.sessionLen || 1;

  const dots = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(ws, i), r = dayRec(keyOf(d));
    return `<span class="${S.workoutDays.includes(i) ? 'plan' : ''} ${r.b ? 'hit' : ''} ${keyOf(d) === k ? 'today' : ''}">${WD_SHORT[i]}</span>`;
  }).join('');
  const foodPct = st.elapsed ? st.food / st.elapsed : 0;

  $('#habitsToday').innerHTML = `
  <article class="habit body ${rec.b ? 'done' : ''}">
    <span class="check-burst">✅</span>
    <div class="habit-top"><div class="habit-icon">🏃‍♀️</div><div><h3>جسدي أولويتي</h3><p class="h-sub">${isWorkoutDay(st.today) ? 'يوم تمرين مخطط ✨' : 'يوم راحة — والحركة بونص 🌿'}</p></div></div>
    <div class="habit-meta"><span class="tag">هذا الأسبوع ${fmt(W.body)}/٣</span><span class="tag">المجموع ${fmt(st.body)}</span></div>
    <div class="week-dots" aria-label="أيام التمرين هذا الأسبوع">${dots}</div>
    <div class="mini-bar"><i style="width:${clamp(W.body / 3, 0, 1) * 100}%"></i></div>
    <div style="margin-top:12px"><button class="done-btn" data-habit="body" ${dis}>${rec.b ? '✓ أنجزتِ — تراجع؟' : 'أنجزت 💪'}</button></div>
  </article>
  <article class="habit food ${rec.f ? 'done' : ''}">
    <span class="check-burst">✅</span>
    <div class="habit-top"><div class="habit-icon">🥗</div><div><h3>غذائي أسلوب حياة</h3><p class="h-sub">التزام اليوم بالأكل الصحي</p></div></div>
    <div class="habit-meta"><span class="tag">هذا الأسبوع ${fmt(W.food)}/٧</span><span class="tag">نسبة الالتزام ${pct(foodPct)}</span></div>
    <div class="mini-bar"><i style="width:${clamp(W.food / 7, 0, 1) * 100}%"></i></div>
    <p class="h-sub" style="margin-top:8px">${rec.f ? 'طبقك اليوم يحبك 💚' : 'وجبة واحدة متوازنة بداية رائعة.'}</p>
    <div style="margin-top:12px"><button class="done-btn" data-habit="food" ${dis}>${rec.f ? '✓ التزمتِ — تراجع؟' : 'التزمت اليوم 🥗'}</button></div>
  </article>
  <article class="habit study ${rec.s > 0 ? 'done' : ''}">
    <span class="check-burst">✅</span>
    <div class="habit-top"><div class="habit-icon">📚</div><div><h3>حلمي يستحق</h3><p class="h-sub">دبلوم تصميم الجرافيك</p></div></div>
    <div class="habit-meta"><span class="tag">اليوم ${fmt(rec.s, 1)} س</span><span class="tag">الأسبوع ${fmt(W.hours, 1)}/${fmt(S.weeklyStudy)} س</span><span class="tag">الدبلوم ${pct(st.hours / S.diplomaHours)}</span></div>
    <div class="stepper"><button data-step="-0.5" aria-label="إنقاص">−</button><output id="studyStepOut">${fmt(studyStep, 1)} ساعة</output><button data-step="0.5" aria-label="زيادة">+</button></div>
    <button class="done-btn" data-habit="study" ${dis}>سجّلت جلسة 📚</button>
    ${rec.s > 0 ? `<button class="chip-btn" data-undo-study style="margin-top:12px;width:100%">↩︎ تصفير دراسة اليوم</button>` : ''}
    <div class="mini-bar"><i style="width:${clamp(st.hours / S.diplomaHours, 0, 1) * 100}%"></i></div>
  </article>`;

  // istighfar
  const ic = rec.i || 0, g = S.istGoal || 100;
  $('#istCount').textContent = fmt(ic);
  $('#istGoal').textContent = `من ${fmt(g)}`;
  $('#istArc').style.strokeDashoffset = 327 * (1 - clamp(ic / g, 0, 1));
  $('#istMsg').textContent = ic >= g ? 'أتممتِ ورد اليوم 🤍 «فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا»'
    : ic > 0 ? `باقي ${fmt(g - ic)} على ورد اليوم… قلبك يرتاح مع كل مرة.` : '«أستغفر الله وأتوب إليه» — زادٌ هادئ للطريق.';
  $$('.ist-btn').forEach(b => b.disabled = st.ended);

  // weekly challenge
  const ch = challengeFor(st.today), wk = keyOf(ws), wv = ch.val(st.weeks[wk] || { body: 0, food: 0, hours: 0, full: 0, ist: 0, studyDays: 0, active: 0, tasks: 0 });
  const daysLeft = 6 - st.today.getDay();
  $('#weeklyChallenge').innerHTML = `<p class="wc-kicker">🏁 تحدي الأسبوع ${S.challengeDone[wk] ? '— مكتمل! +٥٠ ⭐' : ''}</p><h3>${ch.t}</h3><p class="muted">${ch.d}</p>
    <div class="wc-bar"><i style="width:${clamp(wv / ch.goal, 0, 1) * 100}%"></i></div>
    <div class="wc-foot"><span>${fmt(Math.min(wv, ch.goal), 1)} / ${fmt(ch.goal)} ${ch.u}</span><span>${S.challengeDone[wk] ? 'أحسنتِ 🏅' : daysLeft ? `يتجدد بعد ${fmt(daysLeft)} يوم` : 'آخر يوم في التحدي!'}</span></div>`;

  const ta = $('#dayNote'); if (document.activeElement !== ta) ta.value = rec.n || '';
  ta.disabled = st.ended;
}

/* ----- stats ----- */
function renderStats(st) {
  const stats = [
    ['sky', '🗓️', 'أيام الرحلة', `${fmt(st.elapsed)}`, `من ${fmt(st.totalDays)} يومًا`],
    ['sun', '⏳', 'المتبقي', fmt(st.remaining), `يومًا حتى نهاية ${yr(TARGET_YEAR)}`],
    ['sun', '🚌', 'المسافة', `${fmt(st.km)} كم`, `من ${yr(TOTAL_KM)} كم`],
    ['leaf', '✅', 'المهام المنجزة', fmt(st.done), `${fmt(st.full)} أيام كاملة`],
    ['leaf', '📈', 'نسبة الالتزام', pct(st.compliance), 'من المهام المتوقعة حتى اليوم'],
    ['sky', '🔥', 'أطول سلسلة', `${fmt(st.longest)} يوم`, `الحالية: ${fmt(st.currentStreak)}`],
    ['lav', '🚏', 'المحطات', `${fmt(st.stationsUnlocked)}/${fmt(STATIONS.length)}`, 'محطات مفتوحة'],
    ['lav', '🎁', 'المكافآت', `${fmt(Object.keys(S.unlocked).length)}/${fmt(REWARDS.length)}`, 'كنوز مكتشفة']
  ];
  $('#statGrid').innerHTML = stats.map(([c, i, l, v, s]) => `<div class="stat ${c}"><div class="s-ico">${i}</div><span>${l}</span><b>${v}</b><small>${s}</small></div>`).join('');

  const bodyP = st.expBodySoFar ? st.body / st.expBodySoFar : 0, foodP = st.elapsed ? st.food / st.elapsed : 0, dipP = st.hours / S.diplomaHours;
  $('#habitProgress').innerHTML = `
    <div class="hp-card">${ring(bodyP, COLORS.body, 76, pct(Math.min(bodyP, 1)))}<div><h4>🏃‍♀️ جسدي أولويتي</h4><p>${fmt(st.body)} تمرين من ${fmt(st.expBodySoFar)} مخطط حتى الآن<br>هدفك: ٣ أيام أسبوعيًا (${S.workoutDays.map(d => WD_SHORT[d]).join('، ')})</p></div></div>
    <div class="hp-card">${ring(foodP, COLORS.food, 76, pct(foodP))}<div><h4>🥗 غذائي أسلوب حياة</h4><p>${fmt(st.food)} يوم التزام من ${fmt(st.elapsed)} يومًا<br>نسبة الالتزام بالأكل الصحي</p></div></div>
    <div class="hp-card">${ring(dipP, COLORS.study, 76, pct(Math.min(dipP, 1)))}<div><h4>📚 حلمي يستحق</h4><p>${fmt(st.hours, 1)} ساعة من ${fmt(S.diplomaHours)} ساعة للدبلوم<br>${fmt(st.studyDays)} يوم دراسة</p></div></div>`;

  $('#weeklyLegend').innerHTML = [['body', 'تمرين (من ٣)'], ['food', 'أكل صحي (من ٧)'], ['study', `دراسة (من ${fmt(S.weeklyStudy)} س)`]]
    .map(([k, l]) => `<span><i style="background:${COLORS[k]}"></i>${l}</span>`).join('');
  drawWeekly(st); drawMonthly(st); renderMe(st);
}

function chartTip(wrap) { let t = wrap.querySelector('.chart-tip'); if (!t) { t = document.createElement('div'); t.className = 'chart-tip'; wrap.appendChild(t); } return t; }
function bindTips(wrap) {
  const tip = chartTip(wrap);
  wrap.querySelectorAll('[data-tip]').forEach(el => {
    const show = () => {
      const r = el.getBoundingClientRect(), w = wrap.getBoundingClientRect();
      tip.innerHTML = el.dataset.tip; tip.style.left = clamp(r.left + r.width / 2 - w.left, 70, w.width - 70) + 'px'; tip.style.top = (r.top - w.top) + 'px'; tip.classList.add('show');
      wrap.querySelectorAll('[data-bar]').forEach(b => b.style.opacity = b.dataset.bar === el.dataset.group ? 1 : .35);
    };
    const hide = () => { tip.classList.remove('show'); wrap.querySelectorAll('[data-bar]').forEach(b => b.style.opacity = 1); };
    el.addEventListener('pointerenter', show); el.addEventListener('pointerleave', hide); el.addEventListener('click', show);
  });
}
function barPath(x, y0, w, h, r = 4) {
  if (h <= 0.5) return '';
  r = Math.min(r, h, w / 2); const y = y0 - h;
  return `M${x} ${y0} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y0}Z`;
}
function drawWeekly(st) {
  const wrap = $('#weeklyChart'), W = Math.max(300, wrap.clientWidth), H = 230, padT = 16, padB = 40, padL = 8, padR = 36;
  const curWs = weekStart(st.eff), weeks = [];
  for (let i = 7; i >= 0; i--) weeks.push(addDays(curWs, -7 * i));
  const plotW = W - padL - padR, plotH = H - padT - padB, gw = plotW / weeks.length;
  const bw = Math.min(16, (gw - 14) / 3);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="رسم بياني أسبوعي لنسبة تحقيق الأهداف">`;
  [0, .5, 1].forEach(v => { const y = padT + plotH * (1 - v); s += `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="#EADFCF" stroke-width="1" ${v ? 'stroke-dasharray="3 4"' : ''}/><text x="${W - padR + 6}" y="${y + 4}" font-size="11" fill="#857883" text-anchor="start">${fmt(v * 100)}٪</text>`; });
  weeks.forEach((ws, i) => {
    // RTL: oldest at right
    const gx = W - padR - (i + 1) * gw, w = st.weeks[keyOf(ws)];
    const inJourney = addDays(ws, 6) >= st.start;
    const vals = w ? [w.body / 3, w.food / 7, w.hours / S.weeklyStudy] : [0, 0, 0];
    const raws = w ? [`${fmt(w.body)} تمرين`, `${fmt(w.food)} يوم أكل صحي`, `${fmt(w.hours, 1)} ساعة دراسة`] : ['—', '—', '—'];
    const total = 3 * bw + 2 * 2, x0 = gx + (gw - total) / 2;
    ['study', 'food', 'body'].forEach((k, j) => {
      const vi = 2 - j, h = clamp(vals[vi], 0, 1) * plotH;
      s += `<path data-bar="${i}" d="${barPath(x0 + j * (bw + 2), padT + plotH, bw, h)}" fill="${COLORS[k]}" style="transition:opacity .2s"/>`;
    });
    const tip = `<b>أسبوع ${hijriStr(ws, false)}</b><br>🏃‍♀️ ${raws[0]} · ${pct(Math.min(vals[0], 1))}<br>🥗 ${raws[1]} · ${pct(Math.min(vals[1], 1))}<br>📚 ${raws[2]} · ${pct(Math.min(vals[2], 1))}`;
    s += `<rect data-tip="${esc(tip)}" data-group="${i}" x="${gx}" y="${padT}" width="${gw}" height="${plotH + 4}" fill="transparent"/>`;
    const hw = hijri(ws), newMonth = i === 0 || hijri(weeks[i - 1]).m !== hw.m;
    s += `<text x="${gx + gw / 2}" y="${H - padB + 18}" font-size="11" font-weight="700" fill="${inJourney ? '#5B4E5A' : '#C2B8C0'}" text-anchor="middle">${fmt(hw.d)}</text>`;
    if (i === weeks.length - 1) s += `<text x="${gx + gw / 2}" y="${H - padB + 33}" font-size="10" fill="#3A2E39" font-weight="800" text-anchor="middle">الآن</text>`;
    else if (newMonth) s += `<text x="${gx + gw / 2}" y="${H - padB + 33}" font-size="10" fill="#857883" text-anchor="middle">${H_SHORT[hw.m - 1]}</text>`;
  });
  s += '</svg>';
  wrap.innerHTML = s; bindTips(wrap);
}
function drawMonthly(st) {
  const wrap = $('#monthlyChart'), W = Math.max(300, wrap.clientWidth), H = 200, padT = 22, padB = 34, padL = 8, padR = 36;
  // hijri months from start to end
  const months = []; const map = {};
  for (let d = new Date(st.start); d <= st.end; d = addDays(d, 1)) {
    const h = hijri(d), key = `${h.y}-${h.m}`;
    if (!map[key]) { map[key] = { key, label: H_MONTHS[h.m - 1], short: H_SHORT[h.m - 1], y: h.y, hours: 0 }; months.push(map[key]); }
    const r = S.days[keyOf(d)]; if (r && r.s) map[key].hours += r.s;
  }
  const maxV = Math.max(5, ...months.map(m => m.hours)), nice = Math.ceil(maxV / 5) * 5;
  const plotW = W - padL - padR, plotH = H - padT - padB, gw = plotW / months.length, bw = Math.min(34, gw * .5);
  const curKey = (() => { const h = hijri(st.eff); return `${h.y}-${h.m}`; })();
  const maxM = months.reduce((a, b) => b.hours > a.hours ? b : a, months[0]);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="ساعات الدراسة لكل شهر هجري">`;
  [0, .5, 1].forEach(v => { const y = padT + plotH * (1 - v); s += `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="#EADFCF" ${v ? 'stroke-dasharray="3 4"' : ''}/><text x="${W - padR + 6}" y="${y + 4}" font-size="11" fill="#857883">${fmt(nice * v)}</text>`; });
  months.forEach((m, i) => {
    const gx = W - padR - (i + 1) * gw, x = gx + (gw - bw) / 2, h = m.hours / nice * plotH;
    const isCur = m.key === curKey;
    s += `<path data-bar="${i}" d="${barPath(x, padT + plotH, bw, h)}" fill="${COLORS.study}" opacity="1" style="transition:opacity .2s"/>`;
    if ((m === maxM && m.hours > 0) || (isCur && m.hours > 0)) s += `<text x="${x + bw / 2}" y="${padT + plotH - h - 6}" font-size="11" font-weight="800" fill="#3A2E39" text-anchor="middle">${fmt(m.hours, 1)}</text>`;
    s += `<rect data-tip="<b>${m.label} ${yr(m.y)}</b><br>📚 ${fmt(m.hours, 1)} ساعة دراسة" data-group="${i}" x="${gx}" y="${padT}" width="${gw}" height="${plotH}" fill="transparent"/>`;
    s += `<text x="${gx + gw / 2}" y="${H - padB + 18}" font-size="10.5" fill="${isCur ? '#3A2E39' : '#857883'}" font-weight="${isCur ? 800 : 500}" text-anchor="middle">${m.short}</text>`;
  });
  s += '</svg>';
  wrap.innerHTML = s; bindTips(wrap);
}
function rangeAgg(from, to) {
  const a = { body: 0, food: 0, hours: 0, ist: 0, tasks: 0, days: 0 };
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) { const r = dayRec(keyOf(d)); a.body += r.b ? 1 : 0; a.food += r.f ? 1 : 0; a.hours += r.s || 0; a.ist += r.i || 0; a.tasks += tasksOf(r); a.days++; }
  return a;
}
function renderMe(st) {
  const name = S.name ? esc(S.name) : 'أنا';
  if (st.elapsed >= 14) {
    const first = rangeAgg(st.start, addDays(st.start, 6)), last = rangeAgg(addDays(st.eff, -6), st.eff);
    const better = ['body', 'food', 'hours'].filter(k => last[k] > first[k]).length;
    $('#meCard').innerHTML = `<h3>🪞 بطاقة «أنا اليوم»</h3>
      <div class="me-compare">
        <div class="me-col"><h4>أنا في أسبوعي الأول</h4><ul><li>🏃‍♀️ <b>${fmt(first.body)}</b> تمرين</li><li>🥗 <b>${fmt(first.food)}</b> أيام صحية</li><li>📚 <b>${fmt(first.hours, 1)}</b> ساعة</li><li>🤍 <b>${fmt(first.ist)}</b> استغفار</li></ul></div>
        <div class="me-arrow">⬅️</div>
        <div class="me-col"><h4>${name} آخر ٧ أيام</h4><ul><li>🏃‍♀️ <b>${fmt(last.body)}</b> تمرين</li><li>🥗 <b>${fmt(last.food)}</b> أيام صحية</li><li>📚 <b>${fmt(last.hours, 1)}</b> ساعة</li><li>🤍 <b>${fmt(last.ist)}</b> استغفار</li></ul></div>
      </div>
      <p class="me-verdict">${better >= 2 ? 'أنتِ اليوم أقوى من نسختك في البداية — والأرقام تشهد 🌟' : better === 1 ? 'تقدّمتِ في جانب، والبقية في الطريق. الرحلة لا تُقاس بأسبوع 💛' : 'أسبوع هادئ؟ لا بأس. نسختك الأولى بدأت، ونسختك اليوم مستمرة — وهذا هو الأهم 🌱'}</p>`;
  } else {
    $('#meCard').innerHTML = `<h3>🪞 بطاقة «أنا اليوم»</h3>
      <div class="me-compare">
        <div class="me-col"><h4>أنا في محطة الانطلاق</h4><ul><li>🚌 <b>٠</b> كم</li><li>✅ <b>٠</b> مهمة</li><li>📚 <b>٠</b> ساعة</li><li>🎁 <b>٠</b> كنز</li></ul></div>
        <div class="me-arrow">⬅️</div>
        <div class="me-col"><h4>${name} اليوم</h4><ul><li>🚌 <b>${fmt(st.km)}</b> كم</li><li>✅ <b>${fmt(st.done)}</b> مهمة</li><li>📚 <b>${fmt(st.hours, 1)}</b> ساعة</li><li>🎁 <b>${fmt(Object.keys(S.unlocked).length)}</b> كنز</li></ul></div>
      </div>
      <p class="me-verdict">بعد أسبوعين من الرحلة ستظهر هنا مقارنة أسبوعك الأول بأسبوعك الأخير ✨</p>`;
  }
}

/* ----- calendar ----- */
let calAnchor = null;
function monthBounds(anchor) {
  const h = hijri(anchor);
  let a = new Date(anchor), b = new Date(anchor);
  while (hijri(addDays(a, -1)).m === h.m) a = addDays(a, -1);
  while (hijri(addDays(b, 1)).m === h.m) b = addDays(b, 1);
  return { first: a, last: b, h };
}
function renderCalendar(st) {
  if (!calAnchor) calAnchor = st.eff;
  const { first, last, h } = monthBounds(calAnchor);
  $('#calTitle').textContent = `${H_MONTHS[h.m - 1]} ${yr(h.y)} هـ`;
  $('#calWeek').innerHTML = WD_SHORT.map(d => `<span>${d}</span>`).join('');
  let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<div></div>';
  for (let d = new Date(first); d <= last; d = addDays(d, 1)) {
    const k = keyOf(d), r = dayRec(k), t = tasksOf(r);
    const inJ = d >= st.start && d <= st.end, past = d <= st.today;
    const cls = ['cal-day'];
    if (!inJ) cls.push('out'); else cls.push('journey');
    if (inJ && past && t === 0) cls.push('empty-log');
    if (t === 3) cls.push('full');
    if (k === keyOf(st.today)) cls.push('today');
    if (inJ && !past) cls.push('future');
    if (inJ && past) cls.push('clickable');
    if (k === keyOf(st.end)) cls.push('endday');
    if (k === keyOf(st.start)) cls.push('startday');
    cells += `<div class="${cls.join(' ')}" data-day="${k}" ${inJ && past ? 'role="button" tabindex="0"' : ''} title="${gregStr(d)}">${fmt(hijri(d).d)}<small>${fmt(d.getDate())}/${fmt(d.getMonth() + 1)}</small>
      <span class="dots">${r.b ? '<i class="body"></i>' : ''}${r.f ? '<i class="food"></i>' : ''}${r.s ? '<i class="study"></i>' : ''}</span></div>`;
  }
  $('#calGrid').innerHTML = cells;
  $$('#calGrid .clickable').forEach(c => { c.addEventListener('click', () => editDay(c.dataset.day)); c.addEventListener('keydown', e => { if (e.key === 'Enter') editDay(c.dataset.day); }); });
  $('#calPrev').disabled = addDays(first, -1) < addDays(st.start, -40);
  $('#calNext').disabled = addDays(last, 1) > addDays(st.end, 30);

  // history list
  let rows = '', n = 0;
  for (let d = new Date(st.eff); d >= st.start && n < histLimit; d = addDays(d, -1), n++) {
    const r = dayRec(keyOf(d));
    rows += `<div class="hist-row" data-day="${keyOf(d)}" role="button" tabindex="0"><div class="h-date">${WEEKDAYS[d.getDay()]} ${hijriStr(d, false)}<small>${gregStr(d)}${r.n ? ' · ✍️ ' + esc(r.n).slice(0, 40) : ''}</small></div>
      <div class="h-icons"><span class="${r.b ? '' : 'off'}">🏃‍♀️</span><span class="${r.f ? '' : 'off'}">🥗</span><span class="${r.s ? '' : 'off'}">📚</span>${r.i ? `<small style="font-size:.7rem;align-self:center">🤍${fmt(r.i)}</small>` : ''}</div></div>`;
  }
  const total = diffDays(st.start, st.eff) + 1;
  $('#historyList').innerHTML = `<h3>📖 سجل الإنجازات السابقة</h3>${rows}${total > histLimit ? '<button class="chip-btn" id="moreHist" style="justify-self:center">عرض المزيد</button>' : ''}`;
  $$('#historyList .hist-row').forEach(rw => rw.addEventListener('click', () => editDay(rw.dataset.day)));
  const mh = $('#moreHist'); if (mh) mh.addEventListener('click', () => { histLimit += 14; renderCalendar(ST); });
}
let histLimit = 14;
$('#calPrev').addEventListener('click', () => { calAnchor = addDays(monthBounds(calAnchor).first, -1); renderCalendar(ST); });
$('#calNext').addEventListener('click', () => { calAnchor = addDays(monthBounds(calAnchor).last, 1); renderCalendar(ST); });

function editDay(k) {
  const d = parseKey(k), r = { ...dayRec(k) };
  const html = `<div class="m-hero" style="padding-bottom:0"><h2>✏️ ${WEEKDAYS[d.getDay()]} ${hijriStr(d)}</h2><p class="muted">${gregStr(d)} — عدّلي ما سجّلتِه بالخطأ أو أضيفي ما نسيتِه.</p></div>
    <div class="edit-habits">
      <div class="edit-row"><span>🏃‍♀️ تمرين</span><button class="toggle ${r.b ? 'on' : ''}" data-t="b" aria-label="تمرين"></button></div>
      <div class="edit-row"><span>🥗 أكل صحي</span><button class="toggle ${r.f ? 'on' : ''}" data-t="f" aria-label="أكل صحي"></button></div>
      <div class="edit-row"><span>📚 ساعات الدراسة</span><input type="number" min="0" max="16" step="0.5" id="edS" value="${r.s || 0}"></div>
      <div class="edit-row"><span>🤍 الاستغفار</span><input type="number" min="0" max="100000" step="1" id="edI" value="${r.i || 0}"></div>
    </div>
    <div class="form-row"><label for="edN">✍️ سطر اليوم</label><textarea id="edN" rows="2">${esc(r.n || '')}</textarea></div>
    <div class="m-actions"><button class="btn primary" id="edSave">حفظ التعديل</button><button class="btn" data-close>إلغاء</button></div>`;
  showModal(html, {
    onOpen: body => {
      body.querySelectorAll('.toggle').forEach(t => t.addEventListener('click', () => { t.classList.toggle('on'); r[t.dataset.t] = t.classList.contains('on') ? 1 : 0; }));
      body.querySelector('#edSave').addEventListener('click', () => {
        r.s = clamp(parseFloat(body.querySelector('#edS').value) || 0, 0, 16);
        r.i = clamp(parseInt(body.querySelector('#edI').value, 10) || 0, 0, 100000);
        r.n = body.querySelector('#edN').value.trim().slice(0, 400);
        mutate(() => { S.days[k] = r; }, { quiet: true });
        closeModal(); toast('✅ تم حفظ تعديلات اليوم');
      });
    }
  });
}

/* ----- rewards ----- */
function renderRewards(st) {
  const un = Object.keys(S.unlocked).length;
  const unopened = REWARDS.filter(r => S.unlocked[r.id] && r.type === 'gift' && !S.opened[r.id]).length;
  $('#rewardSummary').innerHTML = `<span class="pill">🎁 ${fmt(un)} من ${fmt(REWARDS.length)} كنزًا</span><span class="pill">⭐ ${fmt(st.points)} نقطة</span>${unopened ? `<span class="pill" style="background:#FFE1E8">📦 ${fmt(unopened)} صندوق بانتظارك!</span>` : ''}<span class="pill">🏁 ${fmt(st.challenges)} تحديات أسبوعية</span>`;
  $('#rewardsGrid').innerHTML = REWARDS.map(r => {
    const got = S.unlocked[r.id];
    if (!got) return `<div class="reward locked"><div class="r-art">${r.type === 'gift' ? '🎁' : r.type === 'badge' ? '🏅' : '✉️'}</div><h4>؟؟؟</h4><span class="r-hint">تلميح: ${r.hint}</span></div>`;
    const unopenedGift = r.type === 'gift' && !S.opened[r.id];
    return `<button class="reward ${unopenedGift ? 'unopened' : ''}" data-r="${r.id}"><div class="r-art">${unopenedGift ? '🎁' : r.art}</div><h4>${unopenedGift ? 'صندوق غامض' : r.title}</h4><p>${unopenedGift ? 'اضغطي لفتحه ✨' : hijriStr(parseKey(got), false)}</p></button>`;
  }).join('');
  $$('#rewardsGrid [data-r]').forEach(b => b.addEventListener('click', () => openReward(b.dataset.r)));

  // secret zone
  const sec = S.unlocked.secret;
  if (!sec) {
    $('#secretZone').innerHTML = `<div class="secret-inner"><div class="secret-stars"></div><h3>🌌 المنطقة السرية</h3><p>هناك واحة مخفية خلف النجوم… لا تُفتح إلا لمن يجمع الثبات والاكتمال.</p>
      <div class="secret-req"><div><span>🔥 سلسلة متواصلة ١٤ يومًا</span><b>${fmt(Math.min(st.longest, 14))}/١٤</b></div><div><span>🌟 ٧ أيام كاملة (العادات الثلاث)</span><b>${fmt(Math.min(st.full, 7))}/٧</b></div></div></div>`;
  } else {
    $('#secretZone').innerHTML = `<div class="secret-inner"><div class="secret-stars"></div><h3>🌌 واحة النجوم — مكانك السري</h3><p>وصلتِ إلى المكان الذي لا يعرفه إلا الثابتون. هنا تستريحين، وتتذكرين أنكِ قادرة.</p>
      <div class="secret-cards">
        <div>🌙 <b>دعاء الواحة</b><br>«اللهم اجعلني ممن طال عمره وحسن عمله، وبارك لي في وقتي وجهدي وحلمي.»</div>
        <div>🧭 <b>تحدي الواحة</b><br>اكتبي في دفتر الذكريات ٣ أشياء تغيرت فيكِ منذ محطة الانطلاق — ثم اقرئيها بصوت عالٍ.</div>
        <div>⭐ <b>نجمة الرحلة</b><br>هذه النجمة باسمك في سماء الخريطة. أنتِ دليل على أن الاستمرار يصنع المعجزات الصغيرة.</div>
      </div></div>`;
  }
}
function openReward(id, auto) {
  const r = REWARDS.find(x => x.id === id); if (!r) return;
  if (r.type === 'gift' && !S.opened[id]) {
    showModal(`<div class="m-hero"><p class="muted">صندوق غامض وصلكِ في الرحلة…</p><div style="margin:18px 0"><span class="gift-box" id="giftBox" role="button" tabindex="0" aria-label="افتحي الصندوق">🎁</span></div><h2>اضغطي على الصندوق لفتحه!</h2></div><div id="giftReveal"></div>`, {
      onOpen: body => {
        const box = body.querySelector('#giftBox');
        const open = () => {
          box.classList.add('opening'); chime('big');
          setTimeout(() => {
            const rr = box.getBoundingClientRect(); burst(rr.left + rr.width / 2, rr.top + rr.height / 2, 100);
            body.querySelector('.m-hero').innerHTML = `<div class="m-art">${r.art}</div><h2>${r.title}</h2>`;
            body.querySelector('#giftReveal').innerHTML = `<div class="reveal">${r.body(ST)}</div><div class="m-actions"><button class="btn primary" data-close>أكملي الرحلة 🚌</button></div>`;
            S.opened[id] = keyOf(todayDate()); touch(); save(); renderRewards(ST);
          }, 700);
        };
        box.addEventListener('click', open, { once: true });
        box.addEventListener('keydown', e => { if (e.key === 'Enter') open(); }, { once: true });
      }
    });
    return;
  }
  const kind = { message: 'رسالة', badge: 'وسام جديد', region: 'منطقة جديدة', cert: 'شهادة', celebration: 'احتفال', secret: 'منطقة سرية', gift: 'كنز' }[r.type];
  showModal(`<div class="m-hero"><p class="muted">${kind}</p><div class="m-art">${r.art}</div><h2>${r.title}</h2></div><div class="reveal">${r.body(ST)}</div>
    <div class="m-actions">${r.type === 'cert' && !(HOST && HOST.noPrint) ? '<button class="btn" data-print>🖨️ طباعة</button>' : ''}<button class="btn primary" data-close>رائع! 🚌</button></div>`,
    { celebrate: auto ? (r.type === 'celebration' || r.type === 'cert' || r.type === 'secret' ? 'big' : true) : false });
}

/* ----- memories ----- */
function renderMemories(st) {
  const lc = $('#letterCard');
  if (!S.letter) {
    lc.innerHTML = `<span class="seal">✉️</span><h3>رسالة إلى نفسي في محطة الوصول</h3><p>اكتبي رسالة لنفسك… ستُختم الآن ولن تُفتح إلا في نهاية ${yr(TARGET_YEAR)}.</p>
      <textarea id="letterInput" rows="4" placeholder="عزيزتي أنا في المستقبل…"></textarea><div class="m-actions" style="justify-content:flex-start"><button class="btn primary" id="sealLetter">اختمي الرسالة 🔏</button></div>`;
    $('#sealLetter').addEventListener('click', () => {
      const v = $('#letterInput').value.trim(); if (!v) return toast('اكتبي ولو سطرًا واحدًا ✍️');
      mutate(() => { S.letter = v.slice(0, 3000); addJournal('letter', '✉️', 'ختمتُ رسالة لنفسي', 'تُفتح في محطة الوصول'); }, { quiet: true });
      toast('🔏 خُتمت الرسالة… ستلتقين بها في محطة الوصول');
    });
  } else if (!st.ended && keyOf(st.today) !== keyOf(st.end)) {
    lc.innerHTML = `<span class="seal">🔏</span><h3>رسالة مختومة إلى نفسي</h3><p>رسالتك محفوظة ومختومة بالشمع. تُفتح بعد <b>${fmt(st.remaining)}</b> يومًا في محطة الوصول 🌙</p>`;
  } else {
    lc.innerHTML = `<span class="seal">💌</span><h3>رسالتك من محطة الانطلاق</h3><p style="white-space:pre-wrap">${esc(S.letter)}</p><div class="m-actions" style="justify-content:flex-start"><button class="btn primary" id="openFinal">🌙 شاشة الختام</button></div>`;
    $('#openFinal').addEventListener('click', () => showFinal(false));
  }
  if (st.ended && !S.letter) lc.insertAdjacentHTML('beforeend', `<div class="m-actions" style="justify-content:flex-start"><button class="btn primary" id="openFinal2">🌙 شاشة الختام</button></div>`);
  const of2 = $('#openFinal2'); if (of2) of2.addEventListener('click', () => showFinal(false));

  const items = [...S.journal];
  Object.entries(S.days).forEach(([k, r]) => { if (r.n) items.push({ d: k, icon: '✍️', title: 'من يومياتي', text: r.n, t: 'note' }); });
  items.sort((a, b) => (b.d + (b.ts || 0)).localeCompare(a.d + (a.ts || 0)));
  const bg = { station: '#FFF1CC', reward: '#FFE1E8', start: '#DFF1FB', note: '#ECE6FD', letter: '#FBE3D8', challenge: '#D3F0EA' };
  $('#scrapbook').innerHTML = items.length ? items.map((it, i) => `<div class="polaroid" style="--rot:${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg"><span class="tape"></span>
      <div class="ph" style="background:${bg[it.t] || '#F3EDE3'}">${it.icon}</div><h4>${esc(it.title)}</h4><p>${esc(it.text || '')}</p><p>🌙 ${hijriStr(parseKey(it.d), false)}</p></div>`).join('')
    : '<div class="empty-state">الدفتر ينتظر أول ذكرى… 📔</div>';
}
function addJournal(t, icon, title, text) { S.journal.push({ d: keyOf(todayDate()), ts: Date.now(), t, icon, title, text }); }

/* ---------------- station & final modals ---------------- */
function openStation(i, celebrate) {
  const s = STATIONS[i], st = ST;
  const state = i < st.stationsUnlocked ? 'done' : i === st.stationsUnlocked ? 'next' : 'locked';
  let html;
  if (state === 'done') {
    html = `<div class="scene-art">${postcard(s)}</div><div class="m-hero" style="padding-top:0"><p class="muted">${celebrate ? '🎉 وصلتِ إلى محطة جديدة!' : 'محطة مكتشفة'}</p><h2>${s.name}</h2><p>${s.story}</p>
      ${S.celebrated[s.id] ? `<p class="muted">📍 وصلتِها في ${hijriStr(parseKey(S.celebrated[s.id]))}</p>` : ''}</div><div class="m-actions"><button class="btn primary" data-close>${celebrate ? 'إلى المحطة التالية 🚌' : 'حسنًا'}</button></div>`;
  } else if (state === 'next') {
    html = `<div class="m-hero"><div class="m-art">🪧</div><p class="muted">المحطة القادمة</p><h2>${s.name}</h2><p>${s.sub}</p>
      <p>باقي <b>${fmt(st.stTasks[i] - st.done)}</b> مهمة لتصلي إليها. كل تمرين، وكل يوم صحي، وكل جلسة دراسة = مهمة تدفع الباص للأمام 🚌</p></div><div class="m-actions"><button class="btn primary" data-close>هيا بنا!</button></div>`;
  } else {
    html = `<div class="m-hero"><div class="m-art">☁️</div><h2>${s.name}</h2><p>هذه المحطة ما زالت خلف الضباب… مشاهدها وقصتها تنكشف حين يصل الباص إليها 🤫</p></div><div class="m-actions"><button class="btn primary" data-close>سأصل!</button></div>`;
  }
  showModal(html, { celebrate: celebrate ? (i === STATIONS.length - 1 ? 'big' : true) : false });
}
function finalHTML(st) {
  const name = S.name ? esc(S.name) : 'يا رحّالة';
  return `<div class="final"><div class="scene-art">${postcard(STATIONS[6])}</div><p class="big">وصلتِ ${name}! 🌙</p>
    <p class="muted">رحلة ${yr(TARGET_YEAR)} من ${hijriStr(st.start)} إلى ${hijriStr(st.end)}</p>
    <div class="final-grid">
      <div><b>${fmt(st.km)} كم</b><span>قطعها الباص</span></div><div><b>${fmt(st.done)}</b><span>مهمة منجزة</span></div>
      <div><b>${fmt(st.body)}</b><span>تمرين</span></div><div><b>${fmt(st.food)}</b><span>يوم أكل صحي</span></div>
      <div><b>${fmt(st.hours, 1)}</b><span>ساعة دراسة</span></div><div><b>${fmt(st.ist)}</b><span>استغفار</span></div>
      <div><b>${fmt(st.longest)}</b><span>أطول سلسلة</span></div><div><b>${fmt(Object.keys(S.unlocked).length)}</b><span>كنز مكتشف</span></div>
    </div>
    ${S.letter ? `<div class="letter-card" style="margin-top:16px;text-align:right"><span class="seal">💌</span><h3>رسالتك من محطة الانطلاق</h3><p style="white-space:pre-wrap">${esc(S.letter)}</p></div>` : ''}
    <p style="margin-top:14px;line-height:1.9">كل إنجاز قرّبك من النسخة التي حلمتِ بها… والآن أنتِ هي. ✨<br>${QUOTES[0].q}</p>
    <div class="m-actions"><button class="btn primary" data-close>شكرًا يا رحلتي 🤍</button></div></div>`;
}
function showFinal(celebrate) { showModal(finalHTML(ST), { celebrate: celebrate ? 'big' : false }); }

/* ---------------- unlock evaluation ---------------- */
function evaluate(st, { silent } = {}) {
  const today = keyOf(st.today);
  // stations
  STATIONS.forEach((s, i) => {
    if (i < st.stationsUnlocked && !S.celebrated[s.id]) {
      S.celebrated[s.id] = today;
      if (i > 0) { addJournal('station', s.emoji, `وصلتُ ${s.name}`, s.sub); if (!silent) openStation(i, true); }
    }
  });
  // rewards
  REWARDS.forEach(r => {
    if (!S.unlocked[r.id] && r.check(st)) {
      S.unlocked[r.id] = today;
      addJournal('reward', r.art, r.title, r.type === 'gift' ? 'صندوق هدايا جديد' : 'كنز جديد في الرحلة');
      if (silent) return;
      if (r.type === 'gift') { toast(`🎁 صندوق غامض جديد! افتحيه من «الكنوز»`); chime('big'); burst(innerWidth / 2, 120, 50); }
      else if (r.type === 'badge') { toast(`${r.art} وسام جديد: ${r.title}`); openReward(r.id, true); }
      else openReward(r.id, true);
    }
  });
  // weekly challenge
  const ws = keyOf(weekStart(st.eff)), ch = challengeFor(st.eff), w = st.weeks[ws];
  if (w && !S.challengeDone[ws] && ch.val(w) >= ch.goal) {
    S.challengeDone[ws] = today; addJournal('challenge', '🏁', `أنجزتُ تحدي الأسبوع`, ch.t);
    if (!silent) { toast(`🏁 أنجزتِ تحدي الأسبوع! +٥٠ ⭐`); burst(innerWidth / 2, innerHeight / 2, 80); chime('big'); }
  }
  // grand finale
  if ((st.ended || today === keyOf(st.end)) && !S.celebrated.final) {
    S.celebrated.final = today; addJournal('station', '🌙', `اكتملت رحلة ${yr(TARGET_YEAR)}`, 'الاحتفال الكبير');
    if (!silent) setTimeout(() => showFinal(true), 400);
  }
}

/* ---------------- mutate & render ---------------- */
function renderAll(st, { moveBus = true } = {}) {
  renderHeader(st); renderJourney(st); renderToday(st); renderStats(st); renderCalendar(st); renderRewards(st); renderMemories(st);
  if (moveBus) animateBus(st.progress, false);
}
function mutate(fn, opts = {}) {
  const before = ST;
  fn();
  if (!opts.noTouch) touch();
  let st = compute();
  ST = st;
  evaluate(st);
  st = compute(); // points include fresh unlocks
  ST = st; save();
  renderAll(st, { moveBus: false });
  if (Math.abs(st.progress - before.progress) > 1e-6) {
    if (!opts.quiet && st.progress > before.progress) {
      animateBus(st.progress, isMapVisible());
    } else animateBus(st.progress, false);
  }
  if (st.points > before.points) { const p = $('.points-pill'); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
  if (!opts.keepCompanion) renderCompanion(st, opts.msg);
  return { before, st };
}
const isMapVisible = () => { const r = $('#mapScroller').getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

/* ---------------- interactions ---------------- */
const PRAISE = {
  body: ['جسدك يشكرك! 💪', 'تمرين اليوم في الجيب! 🏃‍♀️', 'طاقة رائعة! الباص يتقدم 🚌'],
  food: ['اختيار يحبك 💚', 'طبق صحي = خطوة للأمام 🥗', 'غذاؤك أسلوب حياتك ✨'],
  study: ['مصممة المستقبل تتقدم 🎨', 'ساعة أقرب للحلم 📚', 'إبداعك يكبر كل يوم ✏️']
};
$('#habitsToday').addEventListener('click', e => {
  const stepB = e.target.closest('[data-step]');
  if (stepB) { studyStep = clamp((studyStep || 1) + parseFloat(stepB.dataset.step), 0.5, 8); S.sessionLen = studyStep; save(); $('#studyStepOut').textContent = `${fmt(studyStep, 1)} ساعة`; return; }
  if (e.target.closest('[data-undo-study]')) {
    const k = keyOf(todayDate());
    mutate(() => { S.days[k] = { ...dayRec(k), s: 0 }; }, { quiet: true, msg: 'تم التصفير — سجّلي الجلسة من جديد حين تكونين جاهزة 📚' });
    return;
  }
  const b = e.target.closest('[data-habit]'); if (!b || ST.ended) return;
  const h = b.dataset.habit, k = keyOf(todayDate()), rec = { ...dayRec(k) };
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top;
  let gained = 0, undo = false;
  if (h === 'body') { undo = !!rec.b; rec.b = rec.b ? 0 : 1; gained = 15; }
  if (h === 'food') { undo = !!rec.f; rec.f = rec.f ? 0 : 1; gained = 10; }
  if (h === 'study') { const add = studyStep || 1; rec.s = Math.round(((rec.s || 0) + add) * 2) / 2; gained = (dayRec(k).s > 0 ? 0 : 10) + Math.round(add * 5); }
  const praise = PRAISE[h][Math.floor(Math.random() * 3)];
  const res = mutate(() => { S.days[k] = rec; }, { quiet: undo, msg: undo ? 'تم التراجع — لا بأس، يمكنك التسجيل متى أنجزتِ 🤍' : praise });
  if (!undo) {
    burst(x, y, 45, [COLORS[h], COLORS.bus, '#fff', '#F7A9C4']); floater(x, y, `+${fmt(gained)} ⭐`); chime();
    if (res.st.todayTasks === 3 && res.before.todayTasks < 3) setTimeout(() => { toast('🌟 يوم كامل! العادات الثلاث اجتمعت اليوم +١٥ ⭐'); burst(innerWidth / 2, innerHeight / 2, 120); chime('big'); }, 500);
    else if (res.st.todayTasks > 0 && res.before.todayTasks === 0) setTimeout(() => toast('🚌 تحركت عجلات الباص! شاهدي الخريطة'), 400);
  }
});
let istTimer;
function addIst(n, ev) {
  if (ST.ended) return;
  const k = keyOf(todayDate()), rec = { ...dayRec(k) }, before = rec.i || 0;
  rec.i = Math.max(0, before + n);
  S.days[k] = rec; touch(); save();
  // light update without full rerender for fast tapping
  const g = S.istGoal || 100;
  $('#istCount').textContent = fmt(rec.i);
  $('#istArc').style.strokeDashoffset = 327 * (1 - clamp(rec.i / g, 0, 1));
  if (n > 0) {
    const orb = $('#istOrb'); const rp = document.createElement('span'); rp.className = 'ist-ripple'; orb.appendChild(rp); setTimeout(() => rp.remove(), 700);
    if (ev) floater(ev.clientX || innerWidth / 2, ev.clientY || innerHeight / 2, `+${fmt(n)}`);
    if (navigator.vibrate) navigator.vibrate(8);
  }
  if (before < g && rec.i >= g) { burst(innerWidth / 2, innerHeight / 2, 70, ['#C9BEF0', '#8063D8', '#fff', '#FFE08A']); chime('big'); toast('🤍 أتممتِ ورد الاستغفار اليوم، بارك الله فيكِ'); }
  clearTimeout(istTimer);
  istTimer = setTimeout(() => mutate(() => {}, { quiet: true, keepCompanion: true, noTouch: true }), 700);
}
$('#istOrb').addEventListener('click', e => addIst(1, e));
$$('.ist-btn').forEach(b => b.addEventListener('click', e => addIst(parseInt(b.dataset.add, 10), e)));
let noteTimer;
$('#dayNote').addEventListener('input', e => {
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    const k = keyOf(todayDate()); S.days[k] = { ...dayRec(k), n: e.target.value.slice(0, 400) }; touch(); save(); renderMemories(ST);
  }, 600);
});

/* nav */
$$('[data-target]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.target).scrollIntoView({ behavior: 'smooth' })));
$$('[data-goto]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.goto).scrollIntoView({ behavior: 'smooth' })));
$('#followBusBtn').addEventListener('click', () => scrollToBus(true));
const io = new IntersectionObserver(ents => {
  ents.forEach(en => { if (en.isIntersecting) $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.target === en.target.id)); });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('.section').forEach(s => io.observe(s));
let rsz; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if (ST) { drawWeekly(ST); drawMonthly(ST); placeBus(busFrac); } }, 200); });

/* ---------------- settings ---------------- */
function dayPicker(sel) { return `<div class="daypick" id="dayPick">${WEEKDAYS.map((d, i) => `<button type="button" data-d="${i}" class="${sel.includes(i) ? 'on' : ''}">${d}</button>`).join('')}</div>`; }
function bindDayPicker(body, arr) {
  body.querySelectorAll('#dayPick button').forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.d, i = arr.indexOf(d);
    if (i >= 0) arr.splice(i, 1); else { if (arr.length >= 3) arr.shift(); arr.push(d); }
    body.querySelectorAll('#dayPick button').forEach(x => x.classList.toggle('on', arr.includes(+x.dataset.d)));
  }));
}
$('#settingsBtn').addEventListener('click', () => {
  const wd = [...S.workoutDays];
  showModal(`<div class="m-hero" style="padding-bottom:0"><div class="m-art">⚙️</div><h2>إعدادات الرحلة</h2></div>
    <div class="form-row"><label for="setName">اسمك في الرحلة</label><input type="text" id="setName" value="${esc(S.name)}" maxlength="30" placeholder="اختياري"></div>
    <div class="form-row"><label>أيام التمرين (٣ أيام)</label>${dayPicker(wd)}<small>تغيير الأيام يعيد حساب طول الطريق بلطف.</small></div>
    <div class="form-row"><label for="setWeekly">هدف الدراسة الأسبوعي (ساعات)</label><input type="number" id="setWeekly" min="1" max="60" value="${S.weeklyStudy}"></div>
    <div class="form-row"><label for="setDip">إجمالي ساعات الدبلوم</label><input type="number" id="setDip" min="10" max="5000" value="${S.diplomaHours}"><small>تُستخدم لحساب نسبة إنجاز الدبلوم.</small></div>
    <div class="form-row"><label for="setIst">ورد الاستغفار اليومي</label><input type="number" id="setIst" min="1" max="10000" value="${S.istGoal}"></div>
    <div class="form-row"><label><input type="checkbox" id="setSound" ${S.sound ? 'checked' : ''}> أصوات الاحتفال</label></div>
    ${DESK || (HOST && HOST.notify) ? `<div class="form-row"><label><input type="checkbox" id="setRem" ${S.reminder ? 'checked' : ''}> تذكير لطيف إذا لم أسجّل شيئًا</label>
      <small>يظهر إشعار على سطح المكتب بعد الساعة <input type="number" id="setRemH" min="6" max="23" value="${S.reminderHour}" style="width:70px;display:inline-block;margin:0 4px"> إذا كان الباص ما زال ينتظر.</small></div>
    ${DESK && DESK.getAutoStart() !== null ? `<div class="form-row"><label><input type="checkbox" id="setAuto" ${DESK.getAutoStart() ? 'checked' : ''}> تشغيل دَرْب تلقائيًا عند بدء الجهاز</label></div>` : ''}` : ''}
    <div class="m-actions"><button class="btn primary" id="saveSet">حفظ</button></div>
    <div class="form-row"><label>نسخة احتياطية</label><small>بياناتك محفوظة تلقائيًا على هذا الجهاز. لنقلها لجهاز آخر صدّريها ثم استورديها هناك.</small>
      <div class="m-actions" style="justify-content:flex-start"><button class="btn" id="expBtn">⬇️ تصدير</button><label class="btn" style="cursor:pointer">⬆️ استيراد<input type="file" id="impFile" accept="application/json" hidden></label></div></div>
    <div class="danger-zone"><b>⚠️ تصفير الرحلة</b><p class="muted" style="margin:6px 0">سيُحذف كل التقدم والذكريات والكنوز نهائيًا. للتأكيد اكتبي كلمة <b>تصفير</b>:</p>
      <input type="text" id="resetConfirm" placeholder="تصفير"><div class="m-actions" style="justify-content:flex-start"><button class="btn danger" id="resetBtn" disabled>تصفير بيانات الرحلة</button></div></div>`, {
    onOpen: body => {
      bindDayPicker(body, wd);
      body.querySelector('#saveSet').addEventListener('click', () => {
        if (wd.length !== 3) return toast('اختاري ٣ أيام للتمرين 🏃‍♀️');
        mutate(() => {
          S.name = body.querySelector('#setName').value.trim().slice(0, 30);
          S.workoutDays = wd.sort();
          S.weeklyStudy = clamp(parseFloat(body.querySelector('#setWeekly').value) || 7, 1, 60);
          S.diplomaHours = clamp(parseFloat(body.querySelector('#setDip').value) || 300, 10, 5000);
          S.istGoal = clamp(parseInt(body.querySelector('#setIst').value, 10) || 100, 1, 10000);
          S.sound = body.querySelector('#setSound').checked;
          if (body.querySelector('#setRem')) {
            S.reminder = body.querySelector('#setRem').checked;
            S.reminderHour = clamp(parseInt(body.querySelector('#setRemH').value, 10) || 20, 6, 23);
            const au = body.querySelector('#setAuto'); if (au) DESK.setAutoStart(au.checked);
            if (S.reminder && DESK && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
            if (S.reminder && HOST && HOST.askNotify) HOST.askNotify();
          }
        }, { quiet: true });
        mapBuilt = false; renderJourney(ST); placeBus(busFrac = ST.progress);
        closeModal(); toast('✅ تم حفظ الإعدادات');
      });
      body.querySelector('#expBtn').addEventListener('click', () => {
        if (HOST && HOST.exportFile) { HOST.exportFile(`darb1448-${keyOf(todayDate())}.json`, JSON.stringify(S, null, 2)).then(ok => ok && toast('⬇️ تم حفظ النسخة الاحتياطية')).catch(() => toast('لم يتم الحفظ')); return; }
        const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `darb1448-${keyOf(todayDate())}.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      });
      body.querySelector('#impFile').addEventListener('change', e => {
        const f = e.target.files[0]; if (!f) return;
        f.text().then(t => {
          const d = JSON.parse(t); if (!d || typeof d !== 'object' || !d.days || !d.start) throw new Error('bad');
          S = Object.assign(defaultState(), d); touch(); save();
          if (HOST && HOST.flush) HOST.flush().finally(() => location.reload()); else location.reload();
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
    }
  });
});

/* ---------------- onboarding ---------------- */
function onboarding() {
  const wd = [...S.workoutDays];
  const draft = { name: '', weekly: 7, dip: 300, letter: '' };
  let step = 0;
  const steps = [
    () => `<div class="onb"><div class="onb-scene">${postcard(STATIONS[0])}</div><h2>أهلًا بكِ في دَرْب ${yr(TARGET_YEAR)} 🚌</h2>
      <p>رحلة باص تبدأ اليوم <b>${hijriStr(todayDate())}</b> وتنتهي في آخر يوم من سنة ${yr(TARGET_YEAR)} هـ: <b>${hijriStr(END)}</b> — أي بعد <b>${fmt(diffDays(todayDate(), END))}</b> يومًا.</p>
      <p>كل تمرين، كل يوم أكل صحي، وكل جلسة دراسة تدفع الباص للأمام، تفتح محطات جديدة، وتكشف كنوزًا مخفية 🎁</p></div>`,
    () => `<div class="onb"><h2>من الرحّالة؟ 🧳</h2><p>عرّفينا بنفسك واختاري أيام تمرينك الثلاثة.</p>
      <div class="form-row"><label for="obName">اسمك (اختياري)</label><input type="text" id="obName" maxlength="30" value="${esc(draft.name)}" placeholder="مثلًا: سارة"></div>
      <div class="form-row"><label>🏃‍♀️ أيام التمرين</label>${dayPicker(wd)}<small>اختاري ٣ أيام. يمكنك تغييرها لاحقًا من الإعدادات.</small></div></div>`,
    () => `<div class="onb"><h2>حلمك يستحق 📚</h2><p>لنرسم خطة دبلوم التصميم.</p>
      <div class="form-row"><label for="obWeekly">كم ساعة دراسة أسبوعيًا تطمحين لها؟</label><input type="number" id="obWeekly" min="1" max="60" value="${draft.weekly}"></div>
      <div class="form-row"><label for="obDip">كم ساعة يحتاج الدبلوم كاملًا تقريبًا؟</label><input type="number" id="obDip" min="10" max="5000" value="${draft.dip}"><small>لحساب نسبة إنجاز الدبلوم خلال الرحلة.</small></div></div>`,
    () => `<div class="onb"><h2>رسالة إلى المستقبل ✉️</h2><p>اكتبي رسالة لنفسك في محطة الوصول. ستُختم ولن تُفتح إلا في نهاية ${yr(TARGET_YEAR)}.</p>
      <div class="form-row"><textarea id="obLetter" rows="5" placeholder="عزيزتي أنا في المستقبل… أتمنى أن تكوني…">${esc(draft.letter)}</textarea><small>اختياري — يمكنك كتابتها لاحقًا من دفتر الذكريات.</small></div></div>`
  ];
  const html = () => `${steps[step]()}<div class="steps-dots">${steps.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</div>
    <div class="m-actions">${step > 0 ? '<button class="btn" id="obBack">السابق</button>' : ''}<button class="btn primary" id="obNext">${step === steps.length - 1 ? 'انطلقي! 🚌' : step === 0 ? 'لنبدأ الرحلة ✨' : 'التالي'}</button></div>`;
  const collect = body => {
    const n = body.querySelector('#obName'); if (n) draft.name = n.value.trim().slice(0, 30);
    const w = body.querySelector('#obWeekly'); if (w) draft.weekly = clamp(parseFloat(w.value) || 7, 1, 60);
    const dp = body.querySelector('#obDip'); if (dp) draft.dip = clamp(parseFloat(dp.value) || 300, 10, 5000);
    const l = body.querySelector('#obLetter'); if (l) draft.letter = l.value.trim().slice(0, 3000);
  };
  const paint = body => {
    body.innerHTML = html();
    if (step === 1) bindDayPicker(body, wd);
    const back = body.querySelector('#obBack'); if (back) back.addEventListener('click', () => { collect(body); step--; paint(body); });
    body.querySelector('#obNext').addEventListener('click', () => {
      collect(body);
      if (step === 1 && wd.length !== 3) return toast('اختاري ٣ أيام للتمرين 🏃‍♀️');
      if (step < steps.length - 1) { step++; paint(body); return; }
      // start the journey
      S.start = keyOf(todayDate()); S.name = draft.name; S.workoutDays = wd.sort(); S.weeklyStudy = draft.weekly; S.diplomaHours = draft.dip; S.letter = draft.letter;
      S.celebrated.s0 = S.start; touch();
      addJournal('start', '🚩', 'انطلقت الرحلة!', `من ${hijriStr(todayDate())} نحو نهاية ${yr(TARGET_YEAR)}`);
      if (draft.letter) addJournal('letter', '✉️', 'ختمتُ رسالة لنفسي', 'تُفتح في محطة الوصول');
      save(); closeModal(true); boot(true);
      if (DESK && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    });
  };
  showModal('', { locked: true, onOpen: paint });
}

/* ---------------- boot ---------------- */
function boot(fresh) {
  ST = compute();
  evaluate(ST, { silent: fresh }); // new day-based unlocks (midway message, month party, finale) celebrate on open
  ST = compute(); save();
  renderAll(ST, { moveBus: false });
  placeBus(busFrac = 0);
  setTimeout(() => { scrollToBus(false, 0); animateBus(ST.progress, true); }, 350);
  renderCompanion(ST, fresh ? `أهلًا ${S.name || 'يا رحّالة'}! أنا «زاد»، عصفور الرحلة 🐤 سأركب معك فوق الباص حتى نهاية ${yr(TARGET_YEAR)}. اضغطي عليّ متى احتجتِ كلمة تشجيع!` : undefined);
  if (fresh) { fireworks(3); chime('big'); toast('🚩 انطلقت الرحلة! الطريق كله لكِ'); }
}

tickCountdown(); setInterval(tickCountdown, 1000);

/* home-screen app: offline cache, and a hint on iPhone/iPad to add it to the home screen */
if (!DESK && !HOST && /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
(function addToHomeHint() {
  if (DESK || HOST) return;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  let dismissed = false; try { dismissed = localStorage.getItem('darb1448:a2hs') === '1'; } catch (e) { /* ignore */ }
  if (!ios || standalone || dismissed) return;
  const box = document.createElement('div');
  box.className = 'install-cta';
  box.innerHTML = '<div><b>📲 خلّي دَرْب تطبيقًا على شاشتك الرئيسية</b><span>اضغطي زر المشاركة ⬆️ في الأعلى، ثم «إضافة إلى الشاشة الرئيسية»، ثم «إضافة». بعدها افتحيه من أيقونة الباص 🚌</span></div><button type="button" class="btn">فهمت</button>';
  const where = document.querySelector('#sec-journey .hero-text');
  if (!where) return;
  where.appendChild(box);
  box.querySelector('button').addEventListener('click', () => { box.remove(); try { localStorage.setItem('darb1448:a2hs', '1'); } catch (e) { /* ignore */ } });
})();

/* host hooks: a cloud store can hand back a newer saved journey after load */
window.darbGetState = () => S;
window.darbReplaceState = obj => {
  if (!obj || !obj.start) return;
  const wasOnboarding = !S.start;
  S = Object.assign(defaultState(), obj);
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  if (wasOnboarding) { modalQ.length = 0; closeModal(true); }
  mapBuilt = false; calAnchor = null;
  boot(false);
};

/* desktop: gentle evening reminder when nothing is logged yet */
function checkReminder() {
  const hostNotify = HOST && HOST.notify;
  if ((!DESK && !hostNotify) || !S.start || !S.reminder || !ST || ST.ended) return;
  const now = new Date(), k = keyOf(todayDate());
  if (now.getHours() < S.reminderHour || S.lastReminder === k || tasksOf(dayRec(k)) > 0) return;
  const msgs = ['الباص ينتظرك 🚌 إنجاز واحد صغير يكفي لتتحرك العجلات.', 'زاد يسأل عنك 🐤 لا بأس إن كان اليوم متعبًا — خطوة صغيرة تكفي.', 'محطتك القادمة أقرب مما تظنين ✨ سجّلي إنجاز اليوم.'];
  if (!DESK) { HOST.notify('دَرْب ١٤٤٨ — ' + msgs[now.getDate() % msgs.length]).then(ok => { if (ok) { S.lastReminder = k; save(); } }); return; }
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  S.lastReminder = k; save();
  const n = new Notification('دَرْب ١٤٤٨', { body: msgs[now.getDate() % msgs.length], silent: false });
  n.onclick = () => { DESK.focus(); document.getElementById('sec-today').scrollIntoView({ behavior: 'smooth' }); };
}
setInterval(checkReminder, 5 * 60 * 1000); setTimeout(checkReminder, 15000);
// roll over at midnight so the "today" card stays honest if the page stays open
let lastDayKey = keyOf(todayDate());
setInterval(() => { const k = keyOf(todayDate()); if (k !== lastDayKey && S.start) { lastDayKey = k; mutate(() => {}, { quiet: true, noTouch: true }); } }, 60000);

if (!S.start) {
  ST = compute();
  renderAll(ST, { moveBus: false }); placeBus(0);
  onboarding();
} else boot(false);
