/* دَرْب ١٤٤٨ — bridge for the claude.ai hosted version.
   Saves the journey to the viewer's private store in their Claude account,
   offers "install as app" from the Claude desktop app, desktop reminders
   inside the installed app, and file export through the downloads capability. */
(function () {
  'use strict';
  var host = window.darbHost = { noPrint: true };
  var ref = null, pendingJson = null, timer = null, writing = Promise.resolve();
  var MSG_OK = '☁️ رحلتك محفوظة في حسابك على Claude';
  function status(t) { var el = document.getElementById('syncStatus'); if (el) el.textContent = t; }

  function flush() {
    clearTimeout(timer);
    if (!ref || pendingJson === null) return writing;
    var j = pendingJson; pendingJson = null;
    writing = writing.then(function () { return ref.set({ json: j, savedAt: Date.now() }); })
      .then(function () { status(MSG_OK); }, function () { pendingJson = pendingJson || j; status('⚠️ تعذّر الحفظ في حسابك الآن — بياناتك محفوظة على هذا الجهاز وسنحاول مجددًا'); });
    return writing;
  }
  host.persist = function (json) { pendingJson = json; if (ref) { clearTimeout(timer); timer = setTimeout(flush, 800); } };
  host.flush = flush;
  host.clear = function () { pendingJson = null; clearTimeout(timer); return ref ? ref.delete() : Promise.resolve(); };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });

  if (!window.claude || typeof window.claude.use !== 'function') { status('بياناتك محفوظة على هذا الجهاز'); return; }
  function use(n) { return window.claude.use(n).catch(function () { return null; }); }

  // Export a backup file
  use('downloads').then(function (d) {
    if (!d) return;
    host.exportFile = function (name, text) { return d.save({ filename: name, data: text }).then(function () { return true; }, function () { return false; }); };
  });

  // Desktop: install button outside the app, icon + reminders inside it
  use('desktop').then(function (desk) {
    if (!desk) return;
    if (desk.notification) {
      if (desk.app && desk.app.dock) desk.app.dock.setIcon(window.DARB_ICON).catch(function () {});
      host.notify = function (body) { return desk.notification.show({ body: String(body).slice(0, 300) }).then(function () { return true; }, function () { return false; }); };
      host.askNotify = function () { return desk.permissions.request(['notifications']).catch(function () {}); };
      return;
    }
    if (desk.install) desk.install.state().then(function (s) { if (s === 'available') showInstall(desk); }).catch(function () {});
  });

  function showInstall(desk) {
    var box = document.createElement('div');
    box.className = 'install-cta';
    box.innerHTML = '<div><b>💻 ثبّتي دَرْب كتطبيق على جهازك</b><span>نافذة وأيقونة خاصة به، وتذكير مسائي لطيف</span></div><button type="button" class="btn primary" id="installBtn">تثبيت التطبيق</button>';
    var where = document.querySelector('#sec-journey .hero-text');
    if (!where) return;
    where.appendChild(box);
    box.querySelector('button').addEventListener('click', function () {
      desk.install.request().then(function (r) { if (r === 'installed') box.remove(); }).catch(function () {});
    });
  }

  // Cloud save: private per person, under data/users/<id>/
  Promise.all([use('db'), use('user')]).then(function (res) {
    var db = res[0], user = res[1];
    return (user ? user.id().catch(function () { return null; }) : Promise.resolve(null)).then(function (uid) {
      if (!db || !uid) { status('بياناتك محفوظة على هذا الجهاز'); return; }
      var r = db.doc('data/users/' + uid + '/journey');
      var timeout = new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 10000); });
      return Promise.race([r.get(), timeout]).then(function (snap) {
        ref = r;
        var remote = null;
        try { remote = snap.exists ? JSON.parse(snap.data().json) : null; } catch (e) { remote = null; }
        var local = window.darbGetState ? window.darbGetState() : null;
        if (remote && remote.start && (!local || !local.start || (remote.savedAt || 0) > (local.savedAt || 0))) {
          window.darbReplaceState(remote);
          pendingJson = null; status(MSG_OK);
        } else if (local && local.start) {
          pendingJson = JSON.stringify(local); flush();
        } else status('☁️ سيُحفظ تقدّمك في حسابك على Claude تلقائيًا');
      }, function () { status('⚠️ تعذّر الوصول إلى حسابك الآن — بياناتك محفوظة على هذا الجهاز'); });
    });
  });
})();
