/* لغة التغيير — مكونات مشتركة (هيدر/فوتر) + تفاعلات خفيفة
   في سلة: الهيدر والفوتر يُداران من الثيم نفسه، هذا الملف للنموذج فقط */
const I = {
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.8 2.3 4.5 5 4.8"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20"/></svg>',
  sc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c3 0 5 2.2 5 5v3l2 1-2 1c.5 2 2 3 3 3-1 1.5-3 1.5-4 2-1 1-2 2-4 2s-3-1-4-2c-1-.5-3-.5-4-2 1 0 2.5-1 3-3l-2-1 2-1V8c0-2.8 2-5 5-5z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.3 2 1.8 3.8 4 4.5l1-1 2 .8c-.2 1.2-1.2 1.7-2.2 1.5-3-.6-5.4-3-6-6-.2-1 .3-2 1.5-2.2l.8 2z"/></svg>'
};

const NAV = [
  ['index.html', 'الرئيسية'],
  ['programs.html', 'البرامج والخدمات'],
  ['about.html', 'من نحن'],
  ['blog.html', 'المدونة'],
  ['faq.html', 'الأسئلة الشائعة'],
  ['contact.html', 'تواصل معنا']
];
const here = location.pathname.split('/').pop() || 'index.html';
const navLinks = NAV.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('');

/* استبدلي هذا بـ: <img src="assets/logo.svg" alt="لغة التغيير"> عند توفر ملف الشعار */
const LOGO = '<a href="index.html" class="logo" aria-label="لغة التغيير — الرئيسية"><span class="logo__placeholder">لغة التغيير</span></a>';

document.getElementById('site-header').innerHTML = `
<a class="skip-link" href="#main">تخطّي إلى المحتوى</a>
<div class="topbar">برامج تغذية ولياقة مصممة لأهدافك وأسلوب حياتك</div>
<header class="header" id="hdr">
  <div class="container header__inner">
    ${LOGO}
    <nav class="nav" aria-label="القائمة الرئيسية">${navLinks}</nav>
    <div class="header__actions">
      <button class="icon-btn" aria-label="بحث">${I.search}</button>
      <a class="icon-btn" href="#" aria-label="حسابي">${I.user}</a>
      <a class="icon-btn" href="#" aria-label="السلة">${I.bag}<span class="badge">0</span></a>
      <button class="icon-btn menu-toggle" aria-label="فتح القائمة" aria-expanded="false" aria-controls="mnav">${I.menu}</button>
    </div>
  </div>
  <div class="container mobile-nav" id="mnav">${navLinks}</div>
</header>`;

document.getElementById('site-footer').innerHTML = `
<footer class="footer">
  <div class="container footer__grid">
    <div class="footer__about">
      <span class="logo__placeholder">لغة التغيير</span>
      <p>نساعدك على تحسين صحتك وبناء عادات غذائية ورياضية مستدامة، من خلال برامج تتناسب مع أهدافك وأسلوب حياتك.</p>
      <div class="social" aria-label="حسابات التواصل الاجتماعي">
        <a href="#" aria-label="إنستقرام">${I.ig}</a>
        <a href="#" aria-label="تيك توك">${I.tt}</a>
        <a href="#" aria-label="سناب شات">${I.sc}</a>
        <a href="#" aria-label="إكس">${I.x}</a>
      </div>
    </div>
    <div>
      <h4>روابط سريعة</h4>
      <ul>${NAV.slice(1).map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h4>السياسات</h4>
      <ul>
        <li><a href="#">سياسة الخصوصية</a></li>
        <li><a href="#">الشروط والأحكام</a></li>
        <li><a href="#">سياسة الاسترجاع</a></li>
      </ul>
    </div>
    <div>
      <h4>خدمة العملاء</h4>
      <ul>
        <li><a href="#">${'واتساب: [رقم التواصل]'}</a></li>
        <li><a href="#">البريد: [البريد الإلكتروني]</a></li>
        <li>أوقات الرد: [حددي الأوقات]</li>
      </ul>
    </div>
  </div>
  <div class="container footer__bottom">
    <span>© لغة التغيير. جميع الحقوق محفوظة.</span>
    <div class="payments" aria-label="وسائل الدفع"><span>شعارات وسائل الدفع تظهر تلقائيًا من سلة</span></div>
  </div>
</footer>`;

/* Sticky header shadow */
const hdr = document.getElementById('hdr');
const onScroll = () => hdr.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* Mobile menu */
const tgl = document.querySelector('.menu-toggle');
tgl.addEventListener('click', () => {
  const open = document.getElementById('mnav').classList.toggle('is-open');
  tgl.setAttribute('aria-expanded', open);
});

/* Arrow icons inside buttons */
document.querySelectorAll('[data-arrow]').forEach(el => el.insertAdjacentHTML('beforeend', I.arrow));

/* Reveal on scroll */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* Filter chips (programs page) */
document.querySelectorAll('.filters').forEach(group => {
  group.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    group.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === c));
    const f = c.dataset.filter;
    document.querySelectorAll('[data-cat]').forEach(card => { card.hidden = f !== 'all' && card.dataset.cat !== f; });
  });
});
