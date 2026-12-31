/******************************************************************
 *  حارس الدخول — Northwest Bus · منصة إدارة العمليات
 *  يوضع في مستودع all-op، ويُضاف في <head> كل برنامج:
 *
 *  <script src="https://op.nwbus.sa/all-op/auth.js" data-tool="shift"></script>
 *
 *  data-tool = رمز البرنامج (accident, violation, shift, evaluation, trip, uniform, dashboard, stats, kpi, housing)
 *  في صفحة الهب الرئيسية اتركه بدون data-tool.
 ******************************************************************/
(function () {
  'use strict';

  var LOGIN_URL = 'https://op.nwbus.sa/all-op/login.html';
  var HOME_URL  = 'https://op.nwbus.sa/all-op/';
  var KEY = 'nw_auth_v1';
  var IDLE_KEY = 'nw_last_active';
  var AUTH_VERSION = '2026-12-14.1';   // غيّره عند كل تعديل على هذا الملف (يجبر الأجهزة على التحديث)
  var IDLE_MS = 2 * 60 * 60 * 1000;   // يقفل بعد ساعتين بدون أي نشاط (غيّر الرقم 2 لتغيير المدة)

  /* ===== ألوان موحدة لكل البرامج (نهاري / ليلي) — أي برنامج يستخدم var(--nw-...) ياخذ نفس الشكل ===== */
  try {
    var tk = document.createElement('style'); tk.id = 'nw-tokens';
    tk.textContent =
      ':root{--nw-bg:#eef2f8;--nw-card:#ffffff;--nw-ink:#0f1e3d;--nw-muted:#64748b;--nw-line:#e2e8f0;--nw-soft:#f6f8fc;' +
        '--nw-brand:#1f3f7a;--nw-navy:#13274f;--nw-acc:#f97316;--nw-ok:#16a34a;--nw-warn:#d97706;--nw-bad:#dc2626;' +
        '--nw-radius:16px;--nw-shadow:0 1px 2px rgba(15,30,61,.06),0 4px 16px rgba(15,30,61,.06);' +
        '--nw-hero:linear-gradient(135deg,#13274f 0%,#1f4a8a 100%);--nw-font:"IBM Plex Sans Arabic",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Tahoma,Arial,sans-serif}' +
      'html[data-theme="dark"]{--nw-bg:#0b1220;--nw-card:#141c2e;--nw-ink:#e6ecf7;--nw-muted:#8b9ab5;--nw-line:#24304a;--nw-soft:#0f1626;' +
        '--nw-brand:#93b4f0;--nw-shadow:0 0 0 1px #1f2a40;--nw-hero:linear-gradient(135deg,#132447 0%,#1b3566 100%)}';
    (document.head || document.documentElement).appendChild(tk);
    if (!document.getElementById('nw-font')) {   // خط موحد احترافي (عربي + إنجليزي)
      var fl = document.createElement('link'); fl.id = 'nw-font'; fl.rel = 'stylesheet';
      fl.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap';
      (document.head || document.documentElement).appendChild(fl);
    }
  } catch (e) {}

  var NW_IC = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    shift: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    fleet: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M3 12h13M6 17v2M13 17v2M19 9h1a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1M8 4h11a2 2 0 0 1 2 2v1"/>',
    support: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    ops: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"/>',
    tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    trip: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16"/><path d="M8 3v8M16 3v8"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><path d="M6 18v3M18 18v3"/>',
    drivers: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.6-2 2-3 3.5-3s2.9 1 3.5 3"/><path d="M15 10h3M15 14h3"/>',
    violation: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v4"/><path d="M12 18h.01"/>',
    accident: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    evaluation: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    logV: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13h8"/>',
    logA: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v3"/><path d="M12 16h.01"/>',
    logE: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="m12 10 1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 12.3l2-.3z"/>',
    logH: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 12h6l-2-2M15 15H9l2 2"/>',
    logS: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><rect x="8" y="10.5" width="8" height="5" rx="1"/><path d="M9.5 15.5v1M14.5 15.5v1"/>',
    staff: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z"/>',
    performance: '<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="6" width="3" height="12" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>',
    stats: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/>',
    kpi: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    review: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M8.5 11l1.8 1.8 3.4-3.6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.7-3.4 3.4-5.5 6.5-5.5s5.8 2.1 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c1.9.7 3.2 2.5 3.5 5.2"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M6 15h4"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    inbox: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z"/>',
    attendance: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    reports: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 17v-3M12 17v-5M16 17v-2"/>',
    fines: '<rect x="7" y="2" width="10" height="20" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    housing: '<path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-5h6v5"/><path d="M9 11h.01M15 11h.01"/>',
    arrow: '<path d="M15 6l-6 6 6 6"/>'
  };
  function icon(k, size) { var p = NW_IC[k]; if (!p) return ''; return '<svg class="nwi" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  window.NWIcon = icon;   // أيقونات موحدة لكل البرامج

  var script = document.currentScript;
  var TOOL = (script && script.getAttribute('data-tool')) || '';
  // شريط اسم الموظف وزر الخروج: يظهر في الصفحة الرئيسية فقط (البرامج بدون شريط)
  var BAR_ATTR = script && script.getAttribute('data-bar');
  var SHOW_BAR = BAR_ATTR === 'on' || (!TOOL && BAR_ATTR !== 'off');

  /* ---------- الوضع الليلي: يتبع اختيار الصفحة الرئيسية ---------- */
  var THEME_KEY = 'nwTheme';
  var root = document.documentElement;
  var NATIVE_THEME = root.hasAttribute('data-theme');   // صفحات لها تصميم ليلي خاص (الهب، الأداء)
  function themeNow() {
    try {
      return localStorage.getItem(THEME_KEY) ||
        (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch (e) { return 'light'; }
  }
  function applyTheme() {
    var t = themeNow();
    if (NATIVE_THEME) { root.setAttribute('data-theme', t); return; }
    if (t === 'dark') root.setAttribute('data-nw-dark', ''); else root.removeAttribute('data-nw-dark');
  }
  (function () {
    var st = document.createElement('style');
    var re = 'filter:invert(1) hue-rotate(180deg)';
    st.textContent =
      'html[data-nw-dark]{' + re + '}' +
      'html[data-nw-dark] img,html[data-nw-dark] video,html[data-nw-dark] canvas,html[data-nw-dark] iframe,' +
      'html[data-nw-dark] body::before,html[data-nw-dark] .nws,html[data-nw-dark] .nwh,html[data-nw-dark] .nwa-bar,html[data-nw-dark] .nwa-ban,html[data-nw-dark] .nwa-deny{' + re + '}' +
      '@media print{html[data-nw-dark]{filter:none}html[data-nw-dark] img,html[data-nw-dark] canvas{filter:none}}';
    (document.head || root).appendChild(st);
    applyTheme();
    window.addEventListener('storage', function (ev) { if (ev.key === THEME_KEY) applyTheme(); });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
  })();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function decode(token) {
    try {
      var b = String(token).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      var bin = atob(b), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder('utf-8').decode(bytes));
    } catch (e) { return null; }
  }
  function lastActive() {
    var s = load(), a = 0;
    try { a = Number(localStorage.getItem(IDLE_KEY) || 0); } catch (e) {}
    return Math.max(a, (s && s.at) || 0);   // وقت الدخول يُحسب كنشاط
  }
  function idleExpired() { return Date.now() - lastActive() > IDLE_MS; }
  function current() {
    var s = load();
    if (!s || !s.token) return null;
    var p = decode(s.token);
    if (!p || !p.exp || p.exp <= Date.now()) return null;
    if (idleExpired()) {                      // خمول أكثر من المدة المحددة: خروج
      try { localStorage.removeItem(KEY); } catch (e) {}
      return null;
    }
    return p;
  }
  // صفحات الإدارة (الأداء والإحصائيات والمؤشرات): مفتوحة للمدير والمشرف تلقائياً
  var MGMT_TOOLS = { performance: 1, stats: 1, kpi: 1, drivers: 1, review: 1, housing: 1 };
  function isMgrU(user) { return !!user && (user.r === 'مدير' || user.r === 'مدير تنفيذي'); }
  function gridU(user) { return ((user && user.t) || []).indexOf('grid') > -1; }   // صلاحيات من جدول الأدوات (عرض/تسجيل/كامل)
  function can(user, tool) {
    if (!tool) return true;
    tool = String(tool).toLowerCase();
    if (isMgrU(user)) return true;
    if (!gridU(user)) {                                                   // الطريقة القديمة: صفحات الإدارة تنفتح حسب الدور
      if (MGMT_TOOLS[tool] && user && user.r === 'مشرف') return true;
      if (tool === 'review' && user && user.r === 'جودة') return true;   // الجودة: مراجعة جودة البيانات (اطلاع)
    }
    var t = (user && user.t) || [];
    return t.indexOf('all') > -1 || t.indexOf(tool) > -1;
  }
  /** مستوى الصلاحية في الأداة: '' ممنوع · 'v' عرض · 'r' تسجيل · 'f' كامل (تسجيل + حذف) */
  function level(user, tool) {
    tool = String(tool || '').toLowerCase();
    if (!tool || isMgrU(user)) return 'f';
    if (!can(user, tool)) return '';
    var lv = (user && user.lv) || {};
    if (lv[tool]) return lv[tool];
    if (!gridU(user) && user && user.r === 'مشرف') return 'f';            // قبل الجدول: المشرف يحذف
    return 'r';
  }
  function toLogin() {
    location.replace(LOGIN_URL + '?next=' + encodeURIComponent(location.href));
  }
  function clearPrivate() {   // بيانات السائقين المحفوظة في الجهاز تنمسح مع الخروج
    try { ['nwDrv1', 'nwLvHist1'].forEach(function (k) { sessionStorage.removeItem(k); }); localStorage.removeItem('nwDrvCache1'); } catch (e) {}
  }
  function logout() {
    clearPrivate();
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.replace(LOGIN_URL);
  }

  // رابط نظام الدخول يُقرأ من login.html (مكان واحد للرابط)
  var authUrlP = null;
  function getAuthUrl() {
    if (!authUrlP) authUrlP = fetch(LOGIN_URL).then(function (r) { return r.text(); })
      .then(function (t) { var m = t.match(/AUTH_URL\s*=\s*'([^']+)'/); return m ? m[1] : ''; })
      .catch(function () { return ''; });
    return authUrlP;
  }

  var user = current();
  if (!user) {
    document.documentElement.style.visibility = 'hidden';
    toLogin();
    return;
  }

  // كلاس على <html>: nw-ro = «عرض» فقط · nw-full = «كامل» (البرامج تخفي أزرار التسجيل/الحذف بناءً عليها)
  if (TOOL) { var L0 = level(user, TOOL); document.documentElement.classList.toggle('nw-ro', L0 === 'v'); document.documentElement.classList.toggle('nw-full', L0 === 'f' || (!gridU(user) && !!L0)); }   // قبل الجدول: الحذف مثل ما كان
  // nw-w = زر تسجيل/تعديل (يختفي مع «عرض») · nw-d = زر حذف (يظهر مع «كامل» بس)
  (function () { var st = document.createElement('style');
    st.textContent = 'html.nw-ro .nw-w{display:none!important}html:not(.nw-full) .nw-d{display:none!important}' +
      '.nwa-ro{position:fixed;bottom:12px;inset-inline-end:12px;z-index:99998;background:#1e40af;color:#fff;font:600 13px/1.2 Tahoma,Arial,sans-serif;padding:8px 14px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.25);pointer-events:none}';
    (document.head || document.documentElement).appendChild(st);
    if (TOOL && document.documentElement.classList.contains('nw-ro')) document.addEventListener('DOMContentLoaded', function () {
      var b = document.createElement('div'); b.className = 'nwa-ro';
      b.textContent = (localStorage.getItem('hubLang') === 'en') ? '👁 View only' : '👁 صلاحية عرض فقط';
      document.body.appendChild(b); });
  })();
  var api = {
    user: user,
    name: user.n,
    username: user.u,
    role: user.r,
    garages: user.g || [],                 // كراجات الموظف (فاضي = الكل)
    token: function () { var s = load(); return (s && s.token) || ''; },
    /** يضيف التوكن واسم الموظف للبيانات قبل إرسالها لـ Apps Script */
    attach: function (obj) {
      obj = obj || {};
      obj.authToken = api.token();
      obj.authUser = user.n;
      return obj;
    },
    can: function (tool) { return can(user, tool); },
    /** مستوى الصلاحية: '' · 'v' عرض · 'r' تسجيل · 'f' كامل — بدون tool = البرنامج الحالي */
    level: function (tool) { return level(user, tool || TOOL); },
    canWrite: function (tool) { var l = level(user, tool || TOOL); return l === 'r' || l === 'f'; },
    grid: gridU(user),
    /** يقدر يحذف؟ (مع الجدول: «كامل» فقط · قبله: مثل ما كان — السيرفر يقرر) */
    canDelete: function (tool) { var l = level(user, tool || TOOL); return l === 'f' || (!gridU(user) && !!l); },
    /** تسجيل عملية في «سجل النشاط» (لصفحة نشاط الموظفين) — للبرامج اللي ما لها Apps Script */
    log: function (act, ref, details, tool) {
      return getAuthUrl().then(function (u) {
        if (!u) return;
        return fetch(u, { method: 'POST', keepalive: true, body: JSON.stringify({
          action: 'log', token: api.token(), tool: tool || TOOL, act: act || '', ref: ref || '', details: details || '' }) })
          .catch(function () {});
      });
    },
    /** استدعاء عملية في نظام الدخول (مثل الروستر) — يرجع JSON */
    call: function (action, data) {
      return getAuthUrl().then(function (u) {
        if (!u) throw new Error('NO_URL');
        var body = { action: action, token: api.token() };
        for (var k in (data || {})) body[k] = data[k];
        return fetch(u, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json(); });
      });
    },
    /** قائمة السائقين من النظام بعد الدخول: [إقامة، رقم وظيفي، اسم، جنسية، جوال، كراج، حالة]
        (بدل القوائم المكتوبة داخل الصفحات العامة) — تنحفظ في الجلسة 30 دقيقة، وترسل حدث nw-drivers لما توصل */
    drivers: function () {
      if (api._drvP) return api._drvP;
      var ck = 'nwDrv1', c = null;
      try { c = JSON.parse(sessionStorage.getItem(ck) || 'null'); } catch (e) {}
      if (c && Date.now() - c.at < 30 * 60 * 1000 && c.u === user.u) return (api._drvP = Promise.resolve(c.d));
      // تعذّر التحميل (شبكة الجوال ضعيفة أو الخادم مشغول) → نعيد المحاولة 4 مرات بدل ما تظل الأسماء أرقام إقامة
      var tryOnce = function (n) {
        return api.call('driversBasic', {}).then(function (j) {
          if (j && j.error === 'AUTH') { showExpired(); return null; }
          if (!j || !j.ok || !j.drivers || !j.drivers.length) throw new Error('drv');
          try { sessionStorage.setItem(ck, JSON.stringify({ at: Date.now(), u: user.u, d: j.drivers })); } catch (e) {}
          return j.drivers;
        }).catch(function (e) {
          if (n >= 4) return null;
          return new Promise(function (r) { setTimeout(r, 2000 * (n + 1)); }).then(function () { return tryOnce(n + 1); });
        });
      };
      api._drvP = tryOnce(0).then(function (L) { if (!L) { api._drvP = null; return []; } return L; });
      return api._drvP;
    },
    isAuthError: function (res) { return !!res && res.error === 'AUTH'; },
    relogin: function () { showExpired(); },
    logout: logout
  };
  window.NWAuth = api;
  // صلاحية «إدارة الأسطول» بدون «إدارة الرحلات»: صفحة الرحلات تنفتح على الأسطول بس (#fleet) ولا تطلع منه
  function hasFleet(u) { return !!u && (((u.t || []).indexOf('fleet') > -1) || !!(u.lv && u.lv.fleet)); }
  var FLEET_ONLY = TOOL === 'trip' && !!user && !can(user, 'trip') && hasFleet(user);
  api.fleetOnly = FLEET_ONLY;
  if (FLEET_ONLY) {
    var toFleet = function () { if (location.hash !== '#fleet') { history.replaceState(null, '', location.pathname + location.search + '#fleet'); window.dispatchEvent(new HashChangeEvent('hashchange')); } };
    if (location.hash !== '#fleet') history.replaceState(null, '', location.pathname + location.search + '#fleet');
    window.addEventListener('hashchange', function () { if (location.hash !== '#fleet') setTimeout(toFleet, 0); });
    document.documentElement.classList.add('nw-fleet-only');
  }

  /* ---------- الواجهة ---------- */

  var css =
    '.nwa-bar{position:fixed;bottom:12px;inset-inline-start:12px;z-index:99999;display:flex;align-items:center;gap:8px;' +
    'background:rgba(11,61,92,.92);color:#fff;font:13px/1.2 Tajawal,system-ui,sans-serif;padding:6px 6px 6px 12px;' +
    'border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);direction:rtl;margin-bottom:env(safe-area-inset-bottom)}' +
    '.nwa-bar button,.nwa-ban button{border:0;border-radius:999px;padding:6px 12px;font:inherit;cursor:pointer}' +
    '.nwa-bar button{background:#fff;color:#0b3d5c;font-weight:700}' +
    '.nwa-ban{position:fixed;top:0;left:0;right:0;z-index:100000;background:#b91c1c;color:#fff;direction:rtl;' +
    'font:14px/1.4 Tajawal,system-ui,sans-serif;padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}' +
    '.nwa-ban button{background:#fff;color:#b91c1c;font-weight:700}' +
    '.nwa-deny{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;direction:rtl;' +
    'font-family:Tajawal,system-ui,sans-serif;background:#0b3d5c;color:#fff;text-align:center}' +
    '.nwa-deny a{display:inline-block;margin-top:16px;background:#fff;color:#0b3d5c;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:700}' +
    '.nwa-inline{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.94);color:#1a1a1a;border:1px solid rgba(255,255,255,.6);' +
    'border-radius:999px;padding:4px 4px 4px 12px;font:600 13px/1.2 inherit;box-shadow:0 4px 12px rgba(10,25,55,.15);min-width:0;flex:0 1 auto;overflow:hidden}' +
    '.nwa-inline span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
    '.nwa-inline button{border:0;border-radius:999px;padding:5px 12px;font:inherit;cursor:pointer;background:#fdecea;color:#b3261e;font-weight:700}' +
    'html[data-theme="dark"] .nwa-inline{background:rgba(22,28,40,.92);color:#e5e7eb;border-color:rgba(255,255,255,.12)}' +
    'html[data-theme="dark"] .nwa-inline button{background:#3a1e22;color:#f87171}' +
    '@media print{.nwa-bar,.nwa-ban,.nwa-inline{display:none!important}}';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var banner = null;
  function showExpired() {
    if (banner || !document.body) return;
    banner = el('div', 'nwa-ban',
      '<span>انتهت مدة الدخول — سجّل الدخول مرة ثانية ولن تفقد البيانات المكتوبة · Session expired</span>');
    var b = el('button', '', 'تسجيل الدخول');
    b.onclick = function () { window.open(LOGIN_URL + '?next=close', '_blank'); };
    banner.appendChild(b);
    document.body.appendChild(banner);
  }

  // عند تسجيل الدخول من تبويب آخر: إخفاء التنبيه وتحديث البيانات
  window.addEventListener('storage', function (ev) {
    if (ev.key !== KEY) return;
    var u = current();
    if (u) {
      user = u; api.user = u; api.name = u.n; api.username = u.u; api.role = u.r; api.garages = u.g || [];
      if (banner) { banner.remove(); banner = null; }
      scheduleExpiry();
    } else {
      showExpired();
    }
  });

  var timer = null;
  function scheduleExpiry() {
    clearTimeout(timer);
    var ms = user.exp - Date.now();
    if (ms > 0 && ms < 2147483647) timer = setTimeout(showExpired, ms);
  }

  /* ---------- القفل بعد الخمول ---------- */
  var lastWrite = 0;
  function markActive() {
    if (banner) return;                        // بعد انتهاء الجلسة لا نجدد النشاط
    var now = Date.now();
    if (now - lastWrite < 30000) return;       // تسجيل مرة كل 30 ثانية كحد أقصى
    lastWrite = now;
    try { localStorage.setItem(IDLE_KEY, String(now)); } catch (e) {}
  }
  function checkIdle() {
    if (banner || !load()) return;
    if (idleExpired()) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      showExpired();                           // البيانات المكتوبة تبقى في الصفحة
    }
  }
  function startIdleWatch() {
    ['click', 'keydown', 'touchstart', 'scroll', 'input'].forEach(function (ev) {
      window.addEventListener(ev, markActive, { passive: true, capture: true });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkIdle();   // عند الرجوع للتبويب
    });
    setInterval(checkIdle, 60000);
    markActive();
  }


  /* ================= القائمة الجانبية (الكمبيوتر فقط ≥ 1100px) ================= */
  var SIDE_KEY = 'nwSideMini';
  // ترتيب القائمة حسب طبيعة الشغل · البرامج اللي لها سجل: سهم ▾ تحته «جديد» و«السجل» (بدل قسم السجلات المنفصل)
  /** قسم الأسئلة الشائعة المناسب للصفحة الحالية */
  function faqSec() {
    var p = location.pathname, h = location.hash;
    if (/\/trip\//.test(p)) return h === '#ops' ? 'ops' : h === '#fleet' ? 'fleet' : (h === '#support' || h === '#log') ? 'support' : 'route';
    if (/\/fines\//.test(p)) return 'fines';
    if (/\/shift_handover\//.test(p)) return 'shift';
    if (/\/tasks\//.test(p)) return 'tasks';
    if (/drivers\.html|drvreq\.html/.test(p)) return 'drivers';
    if (/settings\.html/.test(p)) return 'settings';
    if (/reports\.html/.test(p)) return 'home';
    if (/attendance\.html/.test(p)) return 'general';
    return '';
  }
  var SIDE_ITEMS = [
    { ik: 'home', g: 0, t: '',            ic: '🏠', ar: 'الرئيسية',            en: 'Home',              url: HOME_URL },
    // ١) الوردية
    { ik: 'shift', g: 1, t: 'shift', lg: 1, ic: '🔄', ar: 'تسليم واستلام الوردية', en: 'Shift Handover', url: 'https://op.nwbus.sa/shift_handover/',
      sub: [{ ik: 'plus', ar: 'تسليم جديد', en: 'New handover', url: 'https://op.nwbus.sa/shift_handover/', main: 1 },
            { ik: 'folder', ar: 'سجل تسليم الورديات', en: 'Shift Handover Log', url: 'https://op.nwbus.sa/shift_handover/#log' }] },
    { ik: 'tasks', g: 1, t: 'tasks',       ic: '✅', ar: 'إدارة المهام',        en: 'Task Management',             url: 'https://op.nwbus.sa/tasks/' },
    // ٢) الرحلات والحافلات
    { ik: 'ops', g: 2, t: 'trip', hash: '#ops', ops: 1, ic: '🛰️', ar: 'مركز التحكم CDC', en: 'Operations Control Center CDC', url: 'https://op.nwbus.sa/trip/#ops' },
    { ik: 'trip', g: 2, t: 'trip',        ic: '🚌', ar: 'إدارة الرحلات',       en: 'Trip Management',        url: 'https://op.nwbus.sa/trip/' },
    { ik: 'fleet', g: 2, t: 'trip', hash: '#fleet', fleet: 1, ic: '🚍', ar: 'إدارة الأسطول', en: 'Fleet Management', url: 'https://op.nwbus.sa/trip/#fleet' },
    { ik: 'support', g: 2, t: 'trip', hash: '#support', lg: 1, ic: '🛠️', ar: 'إدارة حافلات الإسناد', en: 'Replacement Bus Management', url: 'https://op.nwbus.sa/trip/#support',
      sub: [{ ik: 'support', ar: 'البلاغات المفتوحة', en: 'Open reports', url: 'https://op.nwbus.sa/trip/#support', main: 1 },
            { ik: 'folder', ar: 'سجل حافلات الإسناد', en: 'Support Bus Log', url: 'https://op.nwbus.sa/trip/#log' }] },
    // ٣) السائقين
    { ik: 'drivers', g: 3, t: 'drivers',     ic: '👨‍✈️', ar: 'السائقين',     en: 'Drivers', url: HOME_URL + 'drivers.html', grp: 1,
      sub: [{ ik: 'drivers', ic: '👨‍✈️', ar: 'إدارة السائقين', en: 'Drivers Management', url: HOME_URL + 'drivers.html', main: 1 },
            { ik: 'calendar', ic: '🌴', ar: 'الإجازات والاستعداد', en: 'Leaves & Standby', url: HOME_URL + 'drivers.html#lv' },
            { ik: 'bell', ic: '✉️', ar: 'إشعارات السائقين', en: 'Driver Notifications', url: HOME_URL + 'drivers.html#msg' },
            { ik: 'inbox', ic: '📥', ar: 'طلبات السائقين', en: 'Driver Requests', url: HOME_URL + 'drvreq.html' },
            { ik: 'reports', ic: '📄', ar: 'التقرير الشهري', en: 'Monthly Report', url: HOME_URL + 'drivers.html#rpt' }] },
    { ik: 'housing', g: 3, t: 'housing',     ic: '🏠', ar: 'إدارة سكن السائقين', en: 'Driver Accommodation Management',   url: HOME_URL + 'housing.html' },
    { ik: 'evaluation', g: 3, t: 'evaluation', lg: 1, ic: '⭐', ar: 'تقييم أداء السائقين', en: 'Driver Performance Evaluation', url: 'https://op.nwbus.sa/OP/',
      sub: [{ ik: 'plus', ar: 'تقييم جديد', en: 'New evaluation', url: 'https://op.nwbus.sa/OP/', main: 1 },
            { ik: 'folder', ar: 'سجل التقييمات', en: 'Evaluation Log', url: 'https://op.nwbus.sa/OP/#log' }] },
    { ik: 'violation', g: 3, t: 'violation', lg: 1, ic: '📝', ar: 'محضر مخالفة إدارية',  en: 'Administrative Violation Report',  url: 'https://op.nwbus.sa/violation/',
      sub: [{ ik: 'plus', ar: 'محضر جديد', en: 'New report', url: 'https://op.nwbus.sa/violation/', main: 1 },
            { ik: 'folder', ar: 'سجل المخالفات الإدارية', en: 'Administrative Violation Log', url: 'https://op.nwbus.sa/violation/#log' }] },
    { ik: 'fines', g: 3, t: '', ext: 1, noR: ['غرفة العمليات'], ic: '🚦', ar: 'إدارة المخالفات المرورية', en: 'Traffic Violation Management', url: 'https://op.nwbus.sa/fines/' },
    // ٤) السلامة
    { ik: 'accident', g: 4, t: 'accident', lg: 1, ic: '🚨', ar: 'تقرير حادث',          en: 'Accident Report',   url: 'https://op.nwbus.sa/accident_report/',
      sub: [{ ik: 'plus', ar: 'تقرير جديد', en: 'New report', url: 'https://op.nwbus.sa/accident_report/', main: 1 },
            { ik: 'folder', ar: 'سجل تقارير الحوادث', en: 'Accident Log', url: 'https://op.nwbus.sa/accident_report/#log' }] },
    // ٥) الموظفين
    { ik: 'staff', g: 5, t: 'staff', ic: '🧑‍💼', ar: 'تقييم أداء موظفي التشغيل', en: 'Operations Staff Evaluation', url: HOME_URL + 'staff.html' },
    { ik: 'attendance', g: 5, t: 'staff', ic: '📸', ar: 'إدارة الحضور والانصراف', en: 'Attendance Management', url: HOME_URL + 'attendance.html' },
    { ik: 'performance', g: 5, t: 'performance', ic: '📊', ar: 'نشاط الموظفين',       en: 'Staff Activity Monitoring', url: HOME_URL + 'performance.html' },
    // ٦) التقارير والمؤشرات — التقارير للمدراء والإدارة فقط
    { ik: 'reports', g: 6, t: 'reports', adm: 1, ic: '📑', ar: 'التقارير', en: 'Reports', url: HOME_URL + 'reports.html', grp: 1,
      sub: [{ ik: 'trip', ic: '🚌', ar: 'إدارة الرحلات والترحيل', en: 'Trip Management & Dispatch', url: HOME_URL + 'reports.html#route', main: 1 },
            { ik: 'card', ic: '📍', ar: 'تسجيلات الكباتن', en: 'Captain Check-ins', url: HOME_URL + 'reports.html#capt' },
            { ik: 'ops', ic: '🛰️', ar: 'مركز التحكم CDC', en: 'Control Center CDC', url: HOME_URL + 'reports.html#ops' },
            { ik: 'fines', ic: '🚦', ar: 'المخالفات المرورية', en: 'Traffic Violations', url: HOME_URL + 'reports.html#fines' },
            { ik: 'attendance', ic: '📸', ar: 'إثبات الدوام', en: 'Attendance', url: HOME_URL + 'reports.html#att' },
            { ik: 'fleet', ic: '🚍', ar: 'إدارة الأسطول', en: 'Fleet Management', url: HOME_URL + 'reports.html#fleet' }] },
    { ik: 'stats', g: 6, t: 'stats',       ic: '📈', ar: 'الإحصائيات التشغيلية',      en: 'Operations Statistics',   url: HOME_URL + 'stats.html' },
    { ik: 'kpi', g: 6, t: 'kpi',         ic: '🎯', ar: 'مؤشرات الأداء التشغيلي',  en: 'Operational KPIs',  url: HOME_URL + 'kpi.html' },
    { ik: 'review', g: 6, t: 'review',      ic: '🔎', ar: 'مراجعة جودة البيانات',     en: 'Data Quality Review',       url: HOME_URL + 'review.html' },
    // الإعدادات: للمدير فقط
    { ik: 'settings', g: 7, t: '', adm: 1, ic: '⚙️', ar: 'الإعدادات',           en: 'Settings',          url: HOME_URL + 'settings.html' },
    // المساعدة: الأسئلة الشائعة — تفتح على قسم البرنامج اللي أنت فيه
    { ik: 'help', g: 8, t: '', faq: 1, ic: '❓', ar: 'الأسئلة الشائعة', en: 'FAQ', url: HOME_URL + 'faq.html' }
  ];
  var SIDE_GROUPS = [null, ['الوردية', 'Shift'], ['الرحلات والحافلات', 'Trips & buses'], ['السائقين', 'Drivers'], ['السلامة', 'Safety'], ['الموظفين', 'Staff'], ['التقارير والمؤشرات', 'Reports & KPIs'], ['الإعدادات', 'Settings'], ['المساعدة', 'Help']];
  var ROLE_EN = { 'مشرف الجودة': 'Quality Supervisor', 'مشرف التخطيط': 'Planning Supervisor', 'مشرف المخالفات المرورية': 'Traffic Violations Supervisor', 'مدير': 'Manager', 'مدير تنفيذي': 'Executive Manager', 'جودة': 'Quality', 'علاقات حكومية': 'Government Relations', 'مشرف': 'Supervisor', 'مرحّل': 'Dispatcher', 'مرحل': 'Dispatcher', 'موظف': 'Employee', 'غرفة العمليات': 'Operations Room (CDC)' };
  var sideCss =
    '.nws{display:none}' +
    '@media screen and (min-width:1100px){' +
      'html.nws-on .nws{display:flex}' +
      'html.nws-on .nwa-bar,html.nws-on #nw-user-slot,html.nws-on .lang-bar{display:none!important}' +
      'html.nws-on.nws-r body{margin-right:248px!important}html.nws-on.nws-l body{margin-left:248px!important}' +
      'html.nws-on.nws-mini.nws-r body{margin-right:76px!important}html.nws-on.nws-mini.nws-l body{margin-left:76px!important}' +
    '}' +
    '.nws{position:fixed;top:0;bottom:0;width:248px;z-index:99990;flex-direction:column;background:linear-gradient(180deg,#0f1d38 0%,#0b1529 100%);' +
      'color:#cbd5e1;font:14px/1.35 var(--nw-font,-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif);box-shadow:0 0 0 1px rgba(255,255,255,.04),0 10px 30px rgba(0,0,0,.25);transition:width .2s}' +
    'html.nws-r .nws{right:0}html.nws-l .nws{left:0}html.nws-mini .nws{width:76px}' +
    '.nws *{box-sizing:border-box}' +
    '.nws-top{display:flex;gap:8px;padding:14px 16px 0}' +
    '.nws-btn{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);color:#dbe4f0;' +
      'border-radius:9px;padding:7px 8px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;transition:background .15s}' +
    '.nws-btn:hover{background:rgba(255,255,255,.14);color:#fff}' +
    'html.nws-mini .nws-top{flex-direction:column;padding:12px 10px 0}html.nws-mini .nws-btn .bt{display:none}' +
    '.nws-head{display:flex;align-items:center;gap:10px;padding:18px 16px 16px;border-bottom:1px solid rgba(255,255,255,.07)}' +
    '.nws-logo{width:46px;height:46px;flex-shrink:0;border-radius:13px;background:#fff;display:flex;align-items:center;justify-content:center;padding:5px;box-shadow:0 0 0 1px rgba(255,255,255,.08),0 4px 14px rgba(242,140,40,.25)}.nws-logo img{width:100%;height:100%;object-fit:contain;display:block}' +
    '.nws-search{position:relative;margin:12px 12px 2px}.nws-search input{width:100%;box-sizing:border-box;font:inherit;font-size:13px;color:#e2e8f0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:9px 12px;padding-inline-start:34px;outline:none}' +
    '.nws-search input::placeholder{color:#6b7c97}.nws-search input:focus{border-color:#f97316;background:rgba(255,255,255,.09)}.nws-search svg{position:absolute;top:50%;transform:translateY(-50%);inset-inline-start:11px;color:#6b7c97;pointer-events:none}' +
    '.nws-none{display:none;color:#6b7c97;font-size:12.5px;padding:14px 12px}html.nws-mini .nws-search{display:none}' +
    '.nws-si .sic{display:flex;color:#7f93b3}.nws-si:hover .sic,.nws-si.on .sic{color:#f97316}' +
    '.nws-brand{flex:1;min-width:0}.nws-brand b{display:block;color:#fff;font-size:15px}.nws-brand small{color:#7f8ea8;font-size:12px}' +
    '.nws-tog{background:rgba(255,255,255,.06);border:0;color:#9fb0c9;width:30px;height:30px;border-radius:8px;cursor:pointer;font-size:14px;flex-shrink:0}' +
    '.nws-tog:hover{background:rgba(255,255,255,.12);color:#fff}' +
    '.nws-nav{flex:1;overflow-y:auto;padding:10px 10px}' +
    '.nws-car{margin-inline-start:auto;background:none;border:0;color:inherit;font-size:14px;cursor:pointer;padding:2px 6px;border-radius:6px;transition:transform .15s}.nws-car:hover{background:rgba(255,255,255,.1)}' +
    '.nws-grp.nws-op .nws-car{transform:rotate(180deg)}.nws-sub{display:none;margin:0 0 4px;padding-inline-start:26px}.nws-grp.nws-op .nws-sub{display:block}' +
    '.nws-si{display:flex;align-items:center;gap:8px;padding:7px 10px;margin:1px 0;border-radius:8px;color:#9fb3d1;text-decoration:none;font-size:13.5px;font-weight:600;border-inline-start:2px solid rgba(255,255,255,.1)}' +
    '.nws-si:hover{background:rgba(255,255,255,.06);color:#fff}.nws-si.on{color:#fff;background:rgba(249,115,22,.18);border-inline-start-color:#f97316}' +
    'html.nws-mini .nws-sub,html.nws-mini .nws-car{display:none!important}' +
    '.nws-g{font-size:11px;font-weight:700;color:#5f6f8a;text-transform:uppercase;letter-spacing:.5px;padding:16px 10px 6px}' +
    '.nws-i{display:flex;align-items:center;gap:12px;padding:10px 12px;margin:2px 0;border-radius:10px;color:#cbd5e1;text-decoration:none;font-weight:600;position:relative;transition:background .15s,color .15s}' +
    '.nws-i:hover{background:rgba(255,255,255,.06);color:#fff}' +
    '.nws-i .ic{width:30px;height:30px;flex-shrink:0;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:16px;background:rgba(255,255,255,.05)}' +
    '.nws-i.on{background:rgba(255,255,255,.08);color:#fff}.nws-i.on .ic{background:#f97316;color:#fff}.nws-i .ic{color:#9fb3d1}.nws-i:hover .ic{color:#fff}' +
    '.nws-i.on::before{content:"";position:absolute;top:8px;bottom:8px;width:3px;border-radius:3px;background:#f28c28}' +
    'html.nws-r .nws-i.on::before{right:-10px}html.nws-l .nws-i.on::before{left:-10px}' +
    '.nws-foot{display:flex;align-items:center;gap:10px;padding:14px 14px 16px;border-top:1px solid rgba(255,255,255,.07)}' +
    '.nws-av{width:38px;height:38px;flex-shrink:0;border-radius:50%;background:#1f3f7a;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center}' +
    '.nws-u{flex:1;min-width:0}.nws-u b{display:block;color:#fff;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nws-u small{color:#7f8ea8;font-size:12px}' +
    '.nws-out{background:rgba(239,68,68,.12);color:#fca5a5;border:0;border-radius:8px;padding:7px 10px;cursor:pointer;font:inherit;font-size:12px;font-weight:700;flex-shrink:0}' +
    '.nws-out:hover{background:rgba(239,68,68,.25);color:#fff}' +
    'html.nws-mini .nws .tx,html.nws-mini .nws-brand,html.nws-mini .nws-u,html.nws-mini .nws-out{display:none}' +
    'html.nws-mini .nws-head{flex-direction:column;padding:16px 8px}html.nws-mini .nws-g{font-size:0;padding:8px 0;margin:6px 10px;border-top:1px solid rgba(255,255,255,.08)}' +
    'html.nws-mini .nws-i{justify-content:center;padding:8px 0}html.nws-mini .nws-foot{justify-content:center}' +
    '@media print{.nws{display:none!important}html.nws-on body{margin:0!important}}';

  function toggleTheme() {
    var pb = document.getElementById('theme-btn');           // الصفحة الرئيسية لها زرها الخاص
    if (pb) pb.click();
    else { var t = themeNow() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(THEME_KEY, t); } catch (e) {} applyTheme(); }
    try { window.dispatchEvent(new Event('nw-theme')); } catch (e) {}
  }
  function toggleLang() {
    var en = false; try { en = localStorage.getItem('hubLang') === 'en'; } catch (e) {}
    var pb = document.getElementById('lang-btn');
    if (pb) { pb.click(); }
    else {
      var v = en ? 'ar' : 'en'; try { localStorage.setItem('hubLang', v); } catch (e) {}
      // نفس التبويب ما يوصله حدث storage تلقائياً — نرسله للبرنامج عشان يغيّر لغته
      try { window.dispatchEvent(new StorageEvent('storage', { key: 'hubLang', newValue: v })); } catch (e) {}
    }
    try { window.dispatchEvent(new Event('nw-lang')); } catch (e) {}
  }

  /* ---------- قائمة المستخدم أعلى الصفحة (الكمبيوتر): الاسم + اللغة + الوضع + الإعدادات + الخروج ----------
     تنحط في الشريط العلوي (الصفحة الرئيسية #nw-top-menu أو شريط البرنامج)، وتشيل الأزرار والاسم من القائمة الجانبية */
  var UM = null;
  var umCss =
    '.nwum-q{display:inline-flex;align-items:center;gap:7px;text-decoration:none;font-weight:800;font-size:13.5px;background:var(--nw-card,#fff);color:var(--nw-ink,#0f1e3d);border:1px solid var(--nw-line,#dbe3ef);border-radius:999px;padding:4px 12px 4px 4px;flex-shrink:0}' +
    '[dir="rtl"] .nwum-q,.nwum[dir="rtl"] .nwum-q{padding:4px 4px 4px 12px}' +
    '.nwum-q .qi{width:30px;height:30px;border-radius:50%;background:#f97316;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;line-height:1}' +
    '.nwum-q:hover{box-shadow:0 0 0 3px rgba(249,115,22,.25)}' +
    '@media (max-width:640px){.nwum-q .qt{display:none}.nwum-q,[dir="rtl"] .nwum-q,.nwum[dir="rtl"] .nwum-q{padding:3px}.nwum-q .qi{width:34px;height:34px;font-size:20px}}' +
    '.nwum{display:flex;align-items:center;gap:8px;position:relative;flex-shrink:0;font:14px/1.35 var(--nw-font,-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif)}' +
    '@media screen and (min-width:1100px){html.nws-on.nws-um .nws-top,html.nws-on.nws-um .nws-foot{display:none}}' +
    'html.nws-um .nwa-bar,html.nws-um #nw-user-slot,html.nws-um .top>.lang-bar{display:none!important}' +
    '@media (max-width:640px){html.nws-um .nwh-back,html.nws-um .nwum-host>.back{display:none!important}.nwum .nwum-n,.nwum .nwum-c{display:none}.nwum .nwum-b,[dir="rtl"] .nwum-b,.nwum[dir="rtl"] .nwum-b{padding:3px}.nwum-av{width:34px;height:34px}.nwum-m{min-width:220px;max-width:calc(100vw - 24px)}}' +
    '.nwum *{box-sizing:border-box}' +
    '.nwum-b{display:flex;align-items:center;gap:9px;background:var(--nw-card,#fff);color:var(--nw-ink,#0f1e3d);border:1px solid var(--nw-line,#dbe3ef);border-radius:999px;' +
      'padding:4px 12px 4px 4px;cursor:pointer;font:inherit;transition:box-shadow .15s}' +
    '[dir="rtl"] .nwum-b,.nwum[dir="rtl"] .nwum-b{padding:4px 4px 4px 12px}' +
    '.nwum-b:hover,.nwum.open .nwum-b{box-shadow:0 0 0 3px rgba(249,115,22,.25)}' +
    '.nwum-av{width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#1f3f7a,#2f5aa8);color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '.nwum-n{display:flex;flex-direction:column;text-align:start;line-height:1.15;max-width:170px}.nwum-n b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.nwum-n small{font-size:11px;color:var(--nw-muted,#64748b);font-weight:600}.nwum-c{font-size:11px;color:var(--nw-muted,#64748b);transition:transform .15s}.nwum.open .nwum-c{transform:rotate(180deg)}' +
    '.nwum-m{position:absolute;top:calc(100% + 8px);inset-inline-end:0;min-width:230px;z-index:99995;background:var(--nw-card,#fff);color:var(--nw-ink,#0f1e3d);' +
      'border:1px solid var(--nw-line,#dbe3ef);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.22);padding:6px;display:none}' +
    '.nwum.open .nwum-m{display:block}' +
    '.nwum-h{padding:10px 12px 10px;border-bottom:1px solid var(--nw-line,#dbe3ef);margin-bottom:4px}.nwum-h b{display:block;font-size:14px}.nwum-h small{color:var(--nw-muted,#64748b);font-size:12px}' +
    '.nwum-i{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;color:inherit;font:inherit;font-weight:600;padding:9px 12px;border-radius:9px;cursor:pointer;text-align:start;text-decoration:none}' +
    '.nwum-i:hover{background:rgba(127,127,127,.12)}.nwum-i .v{margin-inline-start:auto;font-size:12px;color:var(--nw-muted,#64748b);font-weight:700}' +
    '.nwum-i.out{color:#dc2626}.nwum-sep{height:1px;background:var(--nw-line,#dbe3ef);margin:4px 6px}' +
    '.nwum-host{display:flex!important;align-items:center;gap:10px;flex-wrap:nowrap!important}.nwum-host>:first-child{margin-inline-end:auto;min-width:0}' +
    '@media print{.nwum{display:none!important}}';
  function buildUserMenu(user) {
    var st = el('style'); st.textContent = umCss; document.head.appendChild(st);
    UM = el('div', 'nwum');
    function render() {
      var en = false; try { en = localStorage.getItem('hubLang') === 'en'; } catch (e) {}
      var dark = themeNow() === 'dark', nm = String(user.n || ''), role = user.rt || user.r || '', rl = esc(en ? (ROLE_EN[role] || ROLE_EN[user.r] || role) : role), open = UM.classList.contains('open');
      UM.setAttribute('dir', en ? 'ltr' : 'rtl');
      UM.innerHTML = '<a class="nwum-q" data-faq="1" href="' + HOME_URL + 'faq.html' + (faqSec() ? '#' + faqSec() : '') + '" title="' + (en ? 'Frequently asked questions' : 'الأسئلة الشائعة') + '"><span class="qi">?</span><span class="qt">' + (en ? 'Help' : 'مساعدة') + '</span></a>' +
        '<button class="nwum-b" type="button" aria-haspopup="true"><span class="nwum-av">' + esc(nm.trim().charAt(0).toUpperCase() || '؟') + '</span>' +
        '<span class="nwum-n"><b dir="auto">' + esc(nm) + '</b><small>' + rl + '</small></span><span class="nwum-c">▾</span></button>' +
        '<div class="nwum-m" role="menu"><div class="nwum-h"><b dir="auto">' + esc(nm) + '</b><small>' + rl + (user.u ? ' · ' + esc(user.u) : '') + '</small></div>' +
        (TOOL || !/\/all-op\/(index\.html)?$/.test(location.pathname) ? '<a class="nwum-i" href="' + HOME_URL + '">🏠 ' + (en ? 'Operations Management Platform' : 'منصة إدارة العمليات') + '</a>' : '') +
        '<button class="nwum-i" type="button" data-um="lang">🌐 ' + (en ? 'Language' : 'اللغة') + '<span class="v">' + (en ? 'English' : 'العربية') + ' ⇄ ' + (en ? 'العربية' : 'English') + '</span></button>' +
        '<button class="nwum-i" type="button" data-um="theme">' + (dark ? '🌙' : '☀️') + ' ' + (en ? 'Appearance' : 'الوضع') + '<span class="v">' + (dark ? (en ? 'Dark' : 'ليلي') : (en ? 'Light' : 'نهاري')) + ' ⇄ ' + (dark ? (en ? 'Light' : 'نهاري') : (en ? 'Dark' : 'ليلي')) + '</span></button>' +
        (user.r === 'مدير' || user.r === 'مدير تنفيذي' ? '<a class="nwum-i" href="' + HOME_URL + 'settings.html">⚙️ ' + (en ? 'Settings' : 'الإعدادات') + '</a>' : '') +
        '<a class="nwum-i" data-faq="1" href="' + HOME_URL + 'faq.html' + (faqSec() ? '#' + faqSec() : '') + '">❓ ' + (en ? 'FAQ' : 'الأسئلة الشائعة') + '</a>' +
        (attRole() ? '<button class="nwum-i" type="button" data-um="lvreq">🌴 ' + (en ? 'Request leave' : 'طلب إجازة') + '</button>' : '') +
        (ATT_ST === 'in' ? '<button class="nwum-i" type="button" data-um="attreq">📝 ' + (en ? 'Request early leave' : 'طلب استئذان') + '</button><button class="nwum-i" type="button" data-um="attout">📸 ' + (en ? 'Check-out proof (end of shift)' : 'إثبات الخروج (نهاية الدوام)') + '</button>' : '') +
        '<div class="nwum-sep"></div><button class="nwum-i out" type="button" data-um="out">🚪 ' + (en ? 'Sign out' : 'تسجيل الخروج') + '</button></div>';
      UM.classList.toggle('open', open);
    }
    UM.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('nwum-b')) { UM.classList.toggle('open'); return; }
      var a = b.getAttribute('data-um');
      if (a === 'lang') { toggleLang(); setTimeout(render, 80); }
      else if (a === 'theme') { toggleTheme(); setTimeout(render, 40); }
      else if (a === 'attout') { UM.classList.remove('open'); attShow('out'); }
      else if (a === 'attreq') { UM.classList.remove('open'); attReqShow(); }
      else if (a === 'lvreq') { UM.classList.remove('open'); lvShow(); }
      else if (a === 'out') { UM.classList.remove('open'); var en = false; try { en = localStorage.getItem('hubLang') === 'en'; } catch (x) {} if (confirm(en ? 'Sign out?' : 'تسجيل الخروج؟')) logout(); }
    });
    document.addEventListener('click', function (e) { if (UM && !UM.contains(e.target)) UM.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') UM.classList.remove('open'); });
    window.addEventListener('storage', function (ev) { if (ev.key === 'hubLang' || ev.key === THEME_KEY) setTimeout(render, 60); });
    window.addEventListener('nw-theme', function () { setTimeout(render, 40); });
    window.addEventListener('nw-att', function () { setTimeout(render, 20); });
    new MutationObserver(function () { render(); }).observe(root, { attributes: true, attributeFilter: ['dir', 'lang', 'data-theme', 'data-nw-dark'] });
    render();
  }
  function mountUserMenu() {
    if (!UM) return false;
    var slot = document.getElementById('nw-top-menu') || document.querySelector('header.nwh');
    if (!slot) {   // صفحات لها شريطها الخاص (إدارة السائقين، الأداء، الإحصائيات، المؤشرات، المراجعة، الإعدادات)
      slot = document.querySelector('body>.wrap>.top,body>.top,body>.wrap>header.top');
      if (slot) slot.classList.add('nwum-host');
    }
    if (!slot) return false;
    slot.appendChild(UM); root.classList.add('nws-um'); return true;
  }

  var FINES_API = 'https://script.google.com/macros/s/AKfycbyhMGws-oWKytVX3_tG_C9SsEwvf6cyLzCJmuiRpm4OyCS3xYcoFmjFfxuRcOrNDTmxfw/exec';
  function finesGate(user) {
    if (!user || user.r === 'مدير' || user.r === 'مدير تنفيذي') return;
    if (!document.getElementById('nwFinesCss')) { var st = document.createElement('style'); st.id = 'nwFinesCss';
      st.textContent = '.nw-nofines a[href*="op.nwbus.sa/fines"],.nw-nofines a[href*="reports.html#fines"],.nw-nofines [data-sk="fines"]{display:none!important}';
      document.head.appendChild(st); }
    var K = 'nwFines_' + user.u, c = null, R = document.documentElement;
    try { c = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
    R.classList.toggle('nw-nofines', !(c && c.ok));
    if (c && Date.now() - c.t < 6 * 3600e3) return;   // نتحقق مرة كل 6 ساعات
    var body = (window.NWAuth && NWAuth.attach) ? NWAuth.attach({ action: '__ping' }) : null; if (!body) return;
    fetch(FINES_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) {
        // غير مفعّل في نظام المخالفات = NO_ACCESS · مفعّل = «unknown action» (طلب خفيف بدون بيانات)
        var ok = !(j && (j.error === 'NO_ACCESS' || j.error === 'AUTH'));
        try { localStorage.setItem(K, JSON.stringify({ ok: ok, t: Date.now() })); } catch (e) {}
        R.classList.toggle('nw-nofines', !ok);
      }).catch(function () {});
  }
  function buildSide(user) {
    var st = el('style'); st.textContent = sideCss; document.head.appendChild(st);
    var nav = el('nav', 'nws'); nav.setAttribute('aria-label', 'menu');
    document.body.appendChild(nav);
    var here = location.href.split('#')[0].split('?')[0];
    function isOn(it) {
      if (TOOL) { var hs = location.hash; if (it.hash) return it.t === TOOL && (hs === it.hash || (!!it.lg && hs === '#log')); return it.t === TOOL && (!!it.lg || !!it.log === (hs === '#log')) && !(it.t === 'trip' && (hs === '#support' || hs === '#ops' || hs === '#fleet')); }
      if (it.adm) return /\/settings\.html$/.test(here);
      if (it.ext) return here.indexOf(it.url) === 0;
      if (!it.t) return /\/all-op\/(index\.html)?$/.test(here);
      return false;
    }
    function render() {
      var en = false; try { en = localStorage.getItem('hubLang') === 'en'; } catch (e) {}
      var dirR = (document.documentElement.getAttribute('dir') || document.dir || 'rtl') !== 'ltr';
      root.classList.toggle('nws-r', dirR); root.classList.toggle('nws-l', !dirR);
      nav.setAttribute('dir', en ? 'ltr' : 'rtl');
      var dark = themeNow() === 'dark';
      var h = '<div class="nws-top"><button class="nws-btn nws-theme" type="button" title="' + (dark ? (en ? 'Light mode' : 'الوضع النهاري') : (en ? 'Dark mode' : 'الوضع الليلي')) + '">' +
        (dark ? '☀️' : '🌙') + '<span class="bt">' + (dark ? (en ? 'Light' : 'نهاري') : (en ? 'Dark' : 'ليلي')) + '</span></button>' +
        '<button class="nws-btn nws-lang" type="button" title="' + (en ? 'العربية' : 'English') + '">🌐<span class="bt">' + (en ? 'العربية' : 'English') + '</span></button></div>' +
        '<div class="nws-head"><div class="nws-logo"><img src="' + HOME_URL + 'logo.png?v=1" alt="Northwest Bus"></div><div class="nws-brand"><b>' + (en ? 'Operations Management Platform' : 'منصة إدارة العمليات') +
        '</b><small>' + (en ? 'Northwest Bus' : 'نورث ويست باص') + '</small></div><button class="nws-tog" type="button" title="' + (en ? 'Collapse' : 'تصغير') + '">☰</button></div><div class="nws-search">' + icon('search', 15) + '<input type="search" placeholder="' + (en ? 'Search programs…' : 'ابحث عن برنامج…') + '" aria-label="' + (en ? 'Search' : 'بحث') + '"></div><div class="nws-nav">';
      var lastG = -1;
      SIDE_ITEMS.forEach(function (it) {
        if (it.t && !can(user, it.t) && !(it.fleet && hasFleet(user))) return;
        if (it.ops && !(isMgrU(user) || user.r === 'غرفة العمليات' || ((user.t || []).indexOf('ops') > -1))) return;
        if (it.fleet && !(isMgrU(user) || ((user.t || []).indexOf('fleet') > -1) || (user.lv && user.lv.fleet))) return;   // إدارة الأسطول: المدير ومن له صلاحية «إدارة الأسطول»   // مركز التحكم CDC: المدير ومن عنده الصلاحية
        if (it.noR && it.noR.indexOf(user.r) > -1) return;   // مخفي عن وظائف معيّنة (مثلاً المخالفات المرورية عن مركز التحكم CDC)
        if (it.adm && user.r !== 'مدير' && user.r !== 'مدير تنفيذي') return;
        if (it.g !== lastG && SIDE_GROUPS[it.g]) h += '<div class="nws-g">' + SIDE_GROUPS[it.g][en ? 1 : 0] + '</div>';
        lastG = it.g;
        var name = en ? it.en : it.ar;
        if (it.sub) {   // قائمة منسدلة تحت البرنامج (مفتوحة تلقائياً لما تكون في صفحته)
          var op = isOn(it); try { var sv = localStorage.getItem('nwSideSub_' + it.ik); if (sv !== null) op = sv === '1' || isOn(it); } catch (e) {}
          h += '<div class="nws-grp' + (op ? ' nws-op' : '') + '" data-sk="' + it.ik + '"><a class="nws-i' + (isOn(it) ? ' on' : '') + '" href="' + (it.grp ? '#' : it.url) + '"' + (it.grp ? ' data-grp="1"' : '') + ' title="' + esc(name) + '"><span class="ic">' + (icon(it.ik, 18) || it.ic) + '</span><span class="tx">' + esc(name) + '</span>' +
            '<button class="nws-car" type="button" title="' + (en ? 'More' : 'المزيد') + '">▾</button></a><div class="nws-sub">' +
            it.sub.map(function (x) { var hs = x.url.split('#')[1] || '', on = here.indexOf(x.url.split('#')[0]) === 0 && (hs ? location.hash === '#' + hs : !!x.main && !location.hash);
              return '<a class="nws-si' + (on ? ' on' : '') + '" href="' + x.url + '"><span class="sic">' + (icon(x.ik, 15) || x.ic) + '</span>' + esc(en ? x.en : x.ar) + '</a>'; }).join('') + '</div></div>';
          return;
        }
        h += '<a class="nws-i' + (isOn(it) ? ' on' : '') + '" href="' + it.url + '"' + (it.faq ? ' data-faq="1"' : '') + ' title="' + esc(name) + '"><span class="ic">' + (icon(it.ik, 18) || it.ic) + '</span><span class="tx">' + esc(name) + '</span></a>';
      });
      var nm = String(user.n || ''), role = user.rt || user.r || '';
      h += '</div><div class="nws-foot"><div class="nws-av">' + esc(nm.trim().charAt(0).toUpperCase() || '؟') + '</div><div class="nws-u"><b dir="auto" title="' + esc(nm) + '">' + esc(nm) +
        '</b><small>' + esc(en ? (ROLE_EN[role] || ROLE_EN[user.r] || role) : role) + '</small></div><button class="nws-out" type="button">' + (en ? 'Sign out' : 'خروج') + '</button></div>';
      nav.innerHTML = h;
      nav.querySelectorAll('[data-faq]').forEach(function (a) { a.onclick = function () { var sec = faqSec(); if (sec) a.href = HOME_URL + 'faq.html#' + sec; }; });
      nav.querySelectorAll('.nws-car,[data-grp]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); var g = b.closest('.nws-grp');
        if (root.classList.contains('nws-mini') && b.matches('[data-grp]')) { var f1 = g.querySelector('.nws-si'); location.href = f1 ? f1.href : HOME_URL; return; }   // القائمة مصغّرة: الأيقونة تفتح إدارة السائقين
        var o = !g.classList.contains('nws-op'); g.classList.toggle('nws-op', o);
        try { localStorage.setItem('nwSideSub_' + g.dataset.sk, o ? '1' : '0'); } catch (x) {} }; });
      var sq = nav.querySelector('.nws-search input'), nv = nav.querySelector('.nws-nav'), none = document.createElement('div');
      none.className = 'nws-none'; none.textContent = en ? 'No matching program' : 'ما فيه برنامج بهالاسم'; nv.appendChild(none);
      sq.oninput = function () { var q = sq.value.trim().toLowerCase(), any = false;
        nv.querySelectorAll('.nws-i,.nws-si').forEach(function (a) { var g = a.closest('.nws-grp'), t = a.textContent.toLowerCase(), ok = !q || t.indexOf(q) > -1;
          if (a.classList.contains('nws-i') && g) ok = ok || [].some.call(g.querySelectorAll('.nws-si'), function (x) { return x.textContent.toLowerCase().indexOf(q) > -1; });
          a.style.display = ok ? '' : 'none'; if (ok) any = true; if (q && g && ok) g.classList.add('nws-op'); });
        nv.querySelectorAll('.nws-g').forEach(function (h) { h.style.display = q ? 'none' : ''; }); none.style.display = any ? 'none' : 'block'; };
      sq.onkeydown = function (e) { if (e.key === 'Enter') { var f = [].find.call(nv.querySelectorAll('.nws-si,.nws-i'), function (a) { return a.style.display !== 'none' && a.getAttribute('href') && a.getAttribute('href') !== '#'; }); if (f) location.href = f.href; } if (e.key === 'Escape') { sq.value = ''; sq.oninput(); } };
      nav.querySelector('.nws-out').onclick = function () { if (confirm(en ? 'Sign out?' : 'تسجيل الخروج؟')) logout(); };
      nav.querySelector('.nws-theme').onclick = function () { toggleTheme(); setTimeout(render, 30); };
      nav.querySelector('.nws-lang').onclick = function () { toggleLang(); setTimeout(render, 60); };
      nav.querySelector('.nws-tog').onclick = function () {
        var mini = !root.classList.contains('nws-mini'); root.classList.toggle('nws-mini', mini);
        try { localStorage.setItem(SIDE_KEY, mini ? '1' : '0'); } catch (e) {}
      };
    }
    try { if (localStorage.getItem(SIDE_KEY) === '1') root.classList.add('nws-mini'); } catch (e) {}
    root.classList.add('nws-on');
    render();
    window.addEventListener('storage', function (ev) { if (ev.key === 'hubLang') setTimeout(render, 50); });
    new MutationObserver(function () { render(); }).observe(root, { attributes: true, attributeFilter: ['dir', 'lang'] });
    // فتح/إغلاق السجل داخل البرنامج يحدّث العنصر النشط في القائمة
    window.addEventListener('hashchange', render);
    window.addEventListener('nw-route', render);
  }

  function init() {
    var style = el('style'); style.textContent = css;
    document.head.appendChild(style);

    if (TOOL && !can(user, TOOL) && !FLEET_ONLY) {
      document.body.innerHTML =
        '<div class="nwa-deny"><div><div style="font-size:48px">🔒</div>' +
        '<h2 style="margin:8px 0">ليس لديك صلاحية لهذا البرنامج</h2>' +
        '<div style="opacity:.8">No permission for this tool · ' + esc(user.n) + '</div>' +
        '<a href="' + HOME_URL + '">الرجوع لأدوات التشغيل</a></div></div>';
      return;
    }

    // إخفاء بطاقات الأدوات غير المسموحة (في الهب): <a data-tool="shift">
    document.querySelectorAll('[data-tool]').forEach(function (n) {
      if (n !== script && !can(user, n.getAttribute('data-tool'))) n.style.display = 'none';
    });
    // بطاقات تحتاج صلاحية إضافية: <a data-need="ops"> مركز التحكم · <a data-need="fleet"> إدارة الأسطول (نفس شروط القائمة الجانبية)
    document.querySelectorAll('[data-need]').forEach(function (n) {
      var k = n.getAttribute('data-need'), t = user.t || [], ok = isMgrU(user) ||
        (k === 'ops' ? (user.r === 'غرفة العمليات' || t.indexOf('ops') > -1) : k === 'fleet' ? (t.indexOf('fleet') > -1 || !!(user.lv && user.lv.fleet)) : true);
      if (!ok) n.style.display = 'none';
    });
    // بطاقات مخفية عن وظائف معيّنة: <a data-hide-roles="غرفة العمليات">
    document.querySelectorAll('[data-hide-roles]').forEach(function (n) {
      if (String(n.getAttribute('data-hide-roles')).split(',').map(function (x) { return x.trim(); }).indexOf(user.r) > -1) n.style.display = 'none';
    });

    // 🚦 المخالفات المرورية: صلاحياتها في نظام المخالفات نفسه (مو جدول الأدوات) — نخفي روابطها عن اللي ما له حساب مفعّل هناك
    try { finesGate(user); } catch (e) { console.error(e); }

    // القائمة الجانبية على الكمبيوتر (مكان واحد لكل البرامج) — تُلغى بـ data-side="off"
    if (!(script && script.getAttribute('data-side') === 'off')) { try { buildSide(user); } catch (e) { console.error(e); } }

    // شريط العنوان الثابت (لكل البرامج) — يُلغى بـ data-head="off"
    try { buildHead(); } catch (e) { console.error(e); }
    // قائمة المستخدم فوق (بدل الاسم والأزرار في القائمة الجانبية) — لو الصفحة فيها مكان لها
    try { buildUserMenu(user); mountUserMenu(); } catch (e) { console.error(e); }

    // تعبئة اسم الموظف تلقائيًا: <input data-auth="name"> أو <span data-auth="name">
    document.querySelectorAll('[data-auth]').forEach(function (n) {
      var key = n.getAttribute('data-auth');
      var val = key === 'name' ? user.n : key === 'username' ? user.u : key === 'role' ? user.r : '';
      if ('value' in n && n.tagName !== 'BUTTON') { n.value = val; n.readOnly = true; }
      else n.textContent = val;
    });

    var slot = document.getElementById('nw-user-slot');   // مكان مخصص في الصفحة (مثل الصفحة الرئيسية)
    if (slot && SHOW_BAR) {
      slot.classList.add('nwa-inline');
      slot.innerHTML = '👤<span dir="auto">' + esc(user.n) + '</span>';
      var out2 = el('button', '', 'خروج');
      out2.type = 'button';
      out2.onclick = function () { if (confirm('تسجيل الخروج؟')) logout(); };
      slot.appendChild(out2);
    } else if (SHOW_BAR) {
      var bar = el('div', 'nwa-bar', '<span>👤 ' + esc(user.n) + '</span>');
      var out = el('button', '', 'خروج');
      out.onclick = function () { if (confirm('تسجيل الخروج؟')) logout(); };
      bar.appendChild(out);
      document.body.appendChild(bar);
    }

    scheduleExpiry();
    startIdleWatch();
    setTimeout(freshCheck, 1500);
    try { attGate(); } catch (e) { console.error(e); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { freshCheck(); try { attGate(); } catch (e) {} } });
  }

  /* ---------- إثبات الدوام (المرحّل والمشرف — لمن فعّله المدير) ----------
     بداية الوردية: شاشة إجبارية — يصوّر جهاز البصمة (Check-In) قبل ما يستخدم أي برنامج
     نهاية الوردية: «إثبات الخروج» من قائمة المستخدم. الوقت ينسجل من السيرفر */
  var ATT_K = 'nwAtt1', ATT_ST = '', ATT_BOX = null;
  var ATT_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ''));
  function attRole() { return ['مرحل', 'مشرف'].indexOf(String(user.r || '').replace(/\u0651/g, '').trim()) > -1; }
  function attCache() { try { var c = JSON.parse(localStorage.getItem(ATT_K) || 'null'); return c && c.u === user.u ? c : null; } catch (e) { return null; } }
  function attSet(j) {
    var c = { u: user.u, at: Date.now(), on: !!j.on, state: j.state || '', until: j.until || 0, inAt: j.inAt || '', shiftStart: j.shiftStart || 0, shiftEnd: j.shiftEnd || 0, shiftName: j.shiftName || '', req: j.req || null, shifts: j.shifts || (attCache() || {}).shifts || [], leave: j.leave || null };
    try { localStorage.setItem(ATT_K, JSON.stringify(c)); } catch (e) {}
    ATT_ST = c.on ? c.state : ''; api.att = c;
    try { window.dispatchEvent(new Event('nw-att')); } catch (e) {}
    attPill(); attBar(); attPeekBar();
    return c;
  }
  function attNeed(c) { return c && c.on && (c.state === 'need' || ((c.state === 'grace' || c.state === 'peek') && Date.now() > c.until)); }
  function attGate(force) {
    attMgrBar();
    if (!attRole()) return;
    lvBox();
    var c = attCache();
    // الحالة المحفوظة تُستخدم بس لما ما تحجب (مداوم/إجازة) — «لازم يثبت» نتأكد منها من السيرفر كل مرة (لو المدير ألغى التفعيل تنفتح فوراً)
    // «غير مفعّل» نصدّقه دقيقة بس (عشان لو المدير فعّله يطلع الإثبات على طول) — «مداوم/إجازة» 10 دقائق
    if (c && !force && !attNeed(c) && Date.now() - c.at < (c.on ? 10 * 60e3 : 60e3)) {
      ATT_ST = c.on ? c.state : ''; api.att = c; attPill(); attBar(); attPeekBar();
      if (attNeed(c)) attShow('in');
      return;
    }
    if (attNeed(c)) attShow('in');                                    // آخر حالة معروفة: لازم يثبت — نعرض الشاشة لين يرد السيرفر
    return api.call('attStatus', {}).then(function (j) {
      if (!j || !j.ok) { if (ATT_BOX && ATT_BOX.getAttribute('data-t') === 'in') attHide(); return; }   // خطأ أو سيرفر قديم: ما نحجب الشغل
      var oldSh = JSON.stringify((api.att || {}).shifts || []);
      c = attSet(j);
      // الشاشة انعرضت من النسخة المحفوظة قبل رد السيرفر: لو الورديات تغيّرت نعيد رسمها (عشان تطلع ورديات كراجه الصحيحة)
      if (attNeed(c) && ATT_BOX && ATT_BOX.getAttribute('data-t') === 'in' && oldSh !== JSON.stringify(c.shifts || [])) attHide();
      if (attNeed(c)) attShow('in'); else if (ATT_BOX && ATT_BOX.getAttribute('data-t') === 'in') attHide();
    }).catch(function () {});                                         // النت مقطوع: ما نوقف الشغل
  }
  // «👁 وضع المراجعة» — شريط أعلى كل صفحة: داخل بدون إثبات دوام (ما ينحسب مداوم) + زر إثبات الدوام الحين
  function attPeekBar() {
    var p = document.getElementById('nwatt-peek'), c = api.att;
    clearTimeout(attPeekBar.t);
    if (!c || !c.on || ATT_ST !== 'peek' || !document.body) { if (p) p.remove(); return; }
    var en = attEn(), left = c.until - Date.now();
    if (left <= 0) { if (p) p.remove(); attGate(true); return; }
    attPeekBar.t = setTimeout(attPeekBar, Math.min(left + 500, 60e3));
    if (!p) { p = el('div'); p.id = 'nwatt-peek'; p.setAttribute('dir', en ? 'ltr' : 'rtl');
      p.style.cssText = 'position:sticky;top:0;z-index:99996;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:7px 12px;background:#7c3aed;color:#fff;font:700 13.5px/1.6 -apple-system,Segoe UI,Tahoma,Arial,sans-serif;text-align:center';
      document.body.insertBefore(p, document.body.firstChild); }
    var until = new Date(c.until).toTimeString().slice(0, 5);
    p.innerHTML = '<span>👁 ' + (en ? 'Review mode — <u>not on duty</u> (no attendance proof) · until ' + until : 'وضع المراجعة — <u>غير مداوم</u> (بدون إثبات دوام) · ينتهي ' + until) + '</span>' +
      '<button type="button" style="font:inherit;font-size:13px;border:0;border-radius:8px;padding:4px 12px;background:#fff;color:#5b21b6;cursor:pointer">📸 ' + (en ? 'Record attendance now' : 'إثبات الدوام الحين') + '</button>';
    p.querySelector('button').onclick = function () { attShow('in'); };
  }
  // زر عائم لإثبات الخروج — للصفحات اللي ما فيها قائمة المستخدم
  function attPill() {
    var p = document.getElementById('nwatt-pill');
    if (ATT_ST !== 'in' || root.classList.contains('nws-um') || !document.body) { if (p) p.remove(); return; }
    if (p) return;
    p = el('button', 'nwatt-pill', '📸 ' + (attEn() ? 'Check-out' : 'إثبات الخروج')); p.id = 'nwatt-pill'; p.type = 'button';
    p.onclick = function () { attShow('out'); }; document.body.appendChild(p);
  }
  // تنبيه الصفحة الرئيسية: «أنت مداوم من …» + زر إثبات الخروج — يصير برتقالي بعد 8 ساعات وأحمر بعد 12
  function attBar() {
    var box = document.getElementById('nw-attbar'); if (!box) return;
    var c = api.att;
    if (c && c.on && ATT_ST === 'leave' && c.leave) { box.innerHTML = '<div style="margin:0 0 14px;padding:12px 14px;border-radius:14px;background:#f0f9ff;color:#075985;border:1px solid #bae6fd;font-size:14px;font-weight:700">🌴 ' +
      (attEn() ? 'You are on ' + esc(c.leave.type) + ' leave until ' + esc(c.leave.to) + ' — no attendance proof needed.' : 'أنت في إجازة ' + esc(c.leave.type) + ' لين ' + esc(c.leave.to) + ' — ما يحتاج إثبات دوام. بالعافية 🌿') + '</div>'; return; }
    if (!c || !c.on || ATT_ST !== 'in') { box.innerHTML = ''; return; }
    var en = attEn(), t0 = Date.parse(String(c.inAt || '').replace(' ', 'T') + ':00+03:00'), h = t0 ? (Date.now() - t0) / 3600e3 : 0;
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60), dur = t0 ? (en ? hh + 'h ' + mm + 'm' : (hh ? hh + ' ساعة ' : '') + mm + ' دقيقة') : '';
    var lv = h >= 12 ? ['#fdecea', '#b91c1c', '#fca5a5'] : h >= 8 ? ['#fff7ed', '#9a3412', '#fdba74'] : ['#ecfdf5', '#065f46', '#a7f3d0'];
    var msg = en ? (h >= 8 ? '⏰ You have been on duty for ' + dur + ' — don\'t forget your check-out proof before you leave.' : '🟢 On duty since ' + String(c.inAt).slice(11) + ' (' + dur + ') — record your check-out proof at the end of the shift.')
      : (h >= 8 ? '⏰ صار لك مداوم ' + dur + ' — لا تنسى <b>إثبات الخروج</b> قبل ما تطلع.' : '🟢 مداوم من الساعة <b>' + String(c.inAt).slice(11) + '</b> (' + dur + ') — في نهاية الوردية سجّل <b>إثبات الخروج</b>.');
    var rq = c.req, rqTxt = '';
    if (rq) rqTxt = '<div style="margin-top:6px;font-size:13px;font-weight:700">' + (rq.st === 'بانتظار الموافقة' ? '📝 ' + (en ? 'Leave request at ' + esc(rq.leave) + ' — waiting for approval' : 'طلب استئذانك الساعة ' + esc(rq.leave) + ' — بانتظار موافقة المدير ⏳')
      : rq.st === 'موافق' ? '✅ ' + (en ? 'Leave approved at ' + esc(rq.leave) + ' — record your check-out proof when you leave' : 'تمت الموافقة على استئذانك الساعة ' + esc(rq.leave) + ' — سجّل إثبات الخروج وقت ما تطلع')
      : rq.st === 'مرفوض' ? '❌ ' + (en ? 'Leave request rejected' : 'طلب الاستئذان مرفوض') : '') + (rq.reply ? ' · ' + esc(rq.reply) : '') + '</div>';
    var bs = 'font:inherit;font-weight:800;font-size:14px;border:0;border-radius:10px;padding:9px 14px;cursor:pointer;white-space:nowrap;';
    box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 14px;padding:12px 14px;border-radius:14px;background:' + lv[0] + ';color:' + lv[1] + ';border:1px solid ' + lv[2] + ';font-size:14px;line-height:1.7">' +
      '<span>' + msg + rqTxt + '</span><span style="display:flex;gap:8px;flex-wrap:wrap">' +
      (rq && /^موافق/.test(rq.st) ? '' : '<button type="button" data-attreq style="' + bs + 'background:transparent;color:' + lv[1] + ';border:1.5px solid ' + lv[1] + '">📝 ' + (rq && rq.st === 'بانتظار الموافقة' ? (en ? 'Edit request' : 'تعديل الطلب') : (en ? 'Request leave' : 'طلب استئذان')) + '</button>') +
      '<button type="button" data-attout style="' + bs + 'background:' + lv[1] + ';color:#fff">📸 ' + (en ? 'Check-out proof' : 'إثبات الخروج') + '</button></span></div>';
    box.querySelector('[data-attout]').onclick = function () { attShow('out'); };
    var rb = box.querySelector('[data-attreq]'); if (rb) rb.onclick = function () { attReqShow(); };
    clearTimeout(attBar.t); attBar.t = setTimeout(attBar, 60e3);
  }
  var ATT_R_LATE = ['ظرف طارئ', 'زحمة / طريق', 'مرض أو مراجعة', 'بتكليف من الإدارة', 'أخرى'];
  var ATT_R_EARLY = ['استئذان بموافقة المشرف / المدير', 'ظرف طارئ', 'مرض أو مراجعة', 'بتكليف من الإدارة', 'أخرى'];
  var GAR_EN = { 'الشميسي': 'Shumaisi', 'الرياض': 'Riyadh', 'المدينة': 'Madinah', 'تبوك': 'Tabuk', 'حائل': 'Hail', 'خميس مشيط': 'Khamis Mushait', 'جازان': 'Jazan', 'البشائر': 'Al Bashayer', 'بريدة': 'Buraydah' };
  var LVT_EN = { 'سنوية': 'Annual', 'مرضية': 'Sick', 'اضطرارية': 'Emergency', 'بدون راتب': 'Unpaid', 'تعويضية': 'Compensatory' };
  function trE(m, v, en) { v = String(v || ''); return en ? (m[v] || m[v.replace(/\u0651/g, '')] || v) : v; }
  var ATT_R_EN = { 'ظرف طارئ': 'Emergency', 'زحمة / طريق': 'Traffic / road', 'مرض أو مراجعة': 'Sick / appointment', 'بتكليف من الإدارة': 'Assigned by management', 'أخرى': 'Other', 'استئذان بموافقة المشرف / المدير': 'Permission from supervisor / manager' };
  // نفس منطق السيرفر: الوردية اللي الدخول فيها بين (البداية − ساعة) والنهاية، والأقرب للبداية
  var ATT_SH_DEF = [{ id: 's1', name: 'A', start: '00:00', end: '08:00' }, { id: 's2', name: 'B', start: '08:00', end: '16:00' }, { id: 's3', name: 'C', start: '16:00', end: '00:00' }];
  function attHm(x) { var p = String(x).split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  function attPick(t, shifts, id) {
    var d = new Date(t), base = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), best = null;
    (shifts && shifts.length ? shifts : ATT_SH_DEF).forEach(function (s) {
      if (id && s.id !== id) return;
      var st0 = attHm(s.start), dur = ((attHm(s.end) - st0 + 1440) % 1440 || 1440) * 60e3;
      [-1, 0, 1].forEach(function (k) { var start = base + k * 864e5 + st0 * 60e3, end = start + dur, w = t >= start - 3600e3 && t < end, sc = w ? Math.abs(t - start) : start <= t + 3600e3 ? 1e12 + (t - start) : 1e15 + (start - t);
        if (!best || sc < best.sc) best = { sc: sc, id: s.id, name: s.name, start: start, end: end }; });
    });
    return best;
  }
  function attDur(min, en) { var h = Math.floor(min / 60), m = min % 60; return en ? (h ? h + 'h ' : '') + m + 'm' : (h ? h + ' ساعة ' : '') + (m ? m + ' دقيقة' : ''); }
  function attReasonHtml(opts, en) {
    return '<select class="nwatt-in" data-rs><option value="">' + (en ? '— choose the reason —' : '— اختر السبب —') + '</option>' + opts.map(function (o) { return '<option value="' + esc(o) + '">' + esc(en ? ATT_R_EN[o] || o : o) + '</option>'; }).join('') + '</select>' +
      '<input class="nwatt-in" data-nt maxlength="300" placeholder="' + (en ? 'Note (who approved / details)' : 'ملاحظة (مين وافق / التفاصيل)') + '">';
  }
  function attReasonGet(b, en) {
    var s = b.querySelector('[data-rs]'); if (!s) return {};
    var r = s.value, n = b.querySelector('[data-nt]').value.trim();
    if (!r) return { err: en ? 'Choose the reason first.' : 'اختر السبب أول.' };
    if ((r === 'أخرى' || /بموافقة/.test(r)) && !n) return { err: r === 'أخرى' ? (en ? 'Write the reason in the note.' : 'اكتب السبب في الملاحظة.') : (en ? 'Write who approved in the note.' : 'اكتب اسم اللي وافق في الملاحظة.') };
    return { reason: r, note: n };
  }
  /* طلب استئذان مسبق — يوصل للمدير، ولو وافق يطلع الموظف بدون ما يُسأل عن السبب */
  function attReqShow() {
    if (!document.getElementById('nwatt-css')) { var st = el('style'); st.id = 'nwatt-css'; st.textContent = attCss; document.head.appendChild(st); }
    var en = attEn(), c = api.att || {}, rq = c.req && c.req.st === 'بانتظار الموافقة' ? c.req : null, d = new Date(Date.now() + 30 * 60e3);
    var def = rq ? rq.leave : String(d.getHours()).padStart(2, '0') + ':' + String(Math.ceil(d.getMinutes() / 5) * 5 % 60).padStart(2, '0');
    var b = el('div', 'nwatt'); b.setAttribute('dir', en ? 'ltr' : 'rtl');
    b.innerHTML = '<div class="nwatt-c"><div class="nwatt-ic">📝</div><h2>' + (en ? 'Request early leave' : 'طلب استئذان') + '</h2>' +
      '<p>' + (en ? 'Your request goes to the manager. If approved, you can check out early without a reason prompt.' : 'الطلب يوصل للمدير، ولو وافق تقدر تطلع قبل نهاية الوردية وتسجّل إثبات الخروج بدون ما يسألك عن السبب.') +
      (c.shiftEnd ? '<br><b>' + (en ? 'Shift ends at ' : 'ورديتك تنتهي الساعة ') + new Date(c.shiftEnd).toTimeString().slice(0, 5) + '</b>' : '') + '</p>' +
      '<label class="nwatt-lb">' + (en ? 'Leave time' : 'وقت الخروج المطلوب') + '</label><input class="nwatt-in" type="time" data-tm value="' + esc(def) + '">' +
      '<label class="nwatt-lb">' + (en ? 'Reason' : 'السبب') + '</label>' + attReasonHtml(ATT_R_EARLY.slice(1), en).replace('placeholder="' + (en ? 'Note (who approved / details)' : 'ملاحظة (مين وافق / التفاصيل)') + '"', 'placeholder="' + (en ? 'Details (optional)' : 'التفاصيل (اختياري)') + '"') +
      '<button class="nwatt-b go" data-a="send">' + (en ? 'Send request' : 'إرسال الطلب') + '</button><button class="nwatt-b lt" data-a="x">' + (en ? 'Cancel' : 'إلغاء') + '</button><div class="nwatt-err"></div></div>';
    document.body.appendChild(b);
    if (rq) { b.querySelector('[data-rs]').value = rq.reason; }
    b.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a]'); if (!t) return;
      if (t.getAttribute('data-a') === 'x') { b.remove(); return; }
      var er = b.querySelector('.nwatt-err'), r = attReasonGet(b, en), tm = b.querySelector('[data-tm]').value;
      if (!tm) r = { err: en ? 'Choose the time.' : 'اختر الوقت.' };
      if (r.err) { er.textContent = r.err; er.style.display = 'block'; return; }
      t.disabled = true; er.style.display = 'none';
      api.call('attReq', { leave: tm, reason: r.reason, note: r.note }).then(function (j) {
        if (j && j.ok) { attSet(Object.assign({ on: true }, j)); b.remove(); attToast(en ? '✓ Request sent to the manager' : '✓ وصل طلبك للمدير — بتشوف الرد في الصفحة الرئيسية'); return; }
        t.disabled = false; er.textContent = (en ? 'Could not send: ' : 'تعذّر الإرسال: ') + ((j && j.error) || ''); er.style.display = 'block';
      }).catch(function () { t.disabled = false; er.textContent = en ? 'No connection — try again.' : 'النت ضعيف — جرّب مرة ثانية.'; er.style.display = 'block'; });
    });
  }
  // المدير والمشرف: طلبات الاستئذان المعلّقة في الرئيسية — موافقة / رفض مباشرة (المشرف: مرحّلين كراجه)
  function attMgrBar() {
    var anchor = document.getElementById('nw-attbar'), role = String(user.r || '').replace(/\u0651/g, '').trim();
    if (!anchor || ['مدير', 'مشرف'].indexOf(role) < 0) return;
    if (attMgrBar.t && Date.now() - attMgrBar.t < 60e3) return; attMgrBar.t = Date.now();
    var box = document.getElementById('nw-attreq');
    if (!box) { box = el('div'); box.id = 'nw-attreq'; anchor.parentNode.insertBefore(box, anchor.nextSibling); }
    api.call('attPending', {}).then(function (j) {
      if (!j || !j.ok || !j.n) { box.innerHTML = ''; return; }
      var en = attEn(), bs = 'font:inherit;font-size:13px;font-weight:800;border-radius:9px;padding:7px 12px;cursor:pointer;';
      var btns = '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-rq="1" style="' + bs + 'border:0;background:#15803d;color:#fff">✅ ' + (en ? 'Approve' : 'موافقة') + '</button>' +
        '<button type="button" data-rq="0" style="' + bs + 'border:1px solid #fca5a5;background:#fff;color:#b91c1c">❌ ' + (en ? 'Reject' : 'رفض') + '</button></div>';
      var lvHtml = (j.lv || []).map(function (r) {
        return '<div data-rid="' + esc(r.id) + '" data-kind="lv" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 0;border-top:1px dashed #bfdbfe">' +
          '<div style="line-height:1.7">🌴 <b dir="auto">' + esc(r.n) + '</b> <span style="opacity:.75;font-size:12.5px">' + esc(trE(ROLE_EN, r.r, en)) + (r.g ? ' · ' + esc(trE(GAR_EN, r.g, en)) : '') + '</span><br>' +
          (r.earn ? (en ? 'Worked on a rest day: <b>' : 'داوم في يوم راحته: <b>') + esc(r.from) + '</b> — ' + (en ? '+1 compensatory day' : 'يستحق يوم تعويضي') +
              (r.worked === true ? ' <span style="color:#15803d;font-weight:800">✓ ' + (en ? 'attendance proof found' : 'أثبت دوامه ذاك اليوم') + '</span>' : r.worked === false ? ' <span style="color:#b91c1c;font-weight:800">⚠️ ' + (en ? 'no attendance proof that day' : 'ما فيه إثبات دوام ذاك اليوم') + '</span>' : '')
            : (en ? 'Leave: ' : 'إجازة ') + '<b>' + esc(trE(LVT_EN, r.type, en)) + '</b> · <span dir="ltr" style="unicode-bidi:isolate">' + esc(r.from) + (r.to !== r.from ? (en ? ' → ' : ' ← ') + esc(r.to) : '') + '</span> (' + r.days + (en ? ' days' : ' يوم') + ')') + (r.note ? ' <span style="opacity:.75">(' + esc(r.note) + ')</span>' : '') +
          (r.file ? ' <button type="button" data-lvf="' + esc(r.id) + '" style="' + bs + 'padding:3px 9px;border:1px solid #bfdbfe;background:#fff;color:#1e40af">📎 ' + (en ? 'Attachment' : 'المرفق') + '</button>' : '') + '</div>' + btns + '</div>';
      }).join('');
      if (!document.getElementById('nwreq-css')) { var cs = el('style'); cs.id = 'nwreq-css';
        cs.textContent = '.nwreq{margin:0 0 14px;padding:12px 14px;border-radius:14px;font-size:14px;background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe}.nwreq a{color:#1e40af}' +
          'html[data-theme=dark] .nwreq{background:rgba(59,130,246,.14);color:#dbeafe;border-color:rgba(96,165,250,.4)}html[data-theme=dark] .nwreq a{color:#93c5fd}';
        document.head.appendChild(cs); }
      box.innerHTML = '<div class="nwreq">' +
        '<div style="font-weight:800;margin-bottom:6px">📝 ' + (en ? j.n + ' request(s) waiting for your approval' : 'عندك ' + j.n + ' طلب (استئذان / إجازة) بانتظار موافقتك') + '</div>' +
        (j.list || []).map(function (r) {
          return '<div data-rid="' + esc(r.id) + '" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 0;border-top:1px dashed #bfdbfe">' +
            '<div style="line-height:1.7"><b dir="auto">' + esc(r.n) + '</b> <span style="opacity:.75;font-size:12.5px">' + esc(trE(ROLE_EN, r.r, en)) + (r.g ? ' · ' + esc(trE(GAR_EN, r.g, en)) : '') + '</span><br>' +
            (en ? 'Leave at ' : 'يطلع الساعة ') + '<b>' + esc(r.leave) + '</b> — ' + esc(trE(ATT_R_EN, r.reason, en)) + (r.note ? ' <span style="opacity:.75">(' + esc(r.note) + ')</span>' : '') + '</div>' +
            '<div style="display:flex;gap:6px"><button type="button" data-rq="1" style="' + bs + 'border:0;background:#15803d;color:#fff">✅ ' + (en ? 'Approve' : 'موافقة') + '</button>' +
            '<button type="button" data-rq="0" style="' + bs + 'border:1px solid #fca5a5;background:#fff;color:#b91c1c">❌ ' + (en ? 'Reject' : 'رفض') + '</button></div></div>';
        }).join('') + lvHtml + (role === 'مدير' || role === 'مدير تنفيذي' ? '<a href="' + HOME_URL + 'attendance.html#req" style="display:inline-block;margin-top:6px;font-size:13px;font-weight:700">' + (en ? 'Open attendance page ›' : 'فتح صفحة إثبات الدوام ‹') + '</a>' : '') + '</div>';
      box.querySelectorAll('[data-lvf]').forEach(function (b) { b.onclick = function () { lvOpenFile(b.getAttribute('data-lvf')); }; });
      box.querySelectorAll('[data-rq]').forEach(function (b) {
        b.onclick = function () {
          var row = b.closest('[data-rid]'), ok = b.getAttribute('data-rq') === '1';
          var reply = prompt(ok ? (en ? 'Note to the employee (optional):' : 'ملاحظة للموظف (اختياري):') : (en ? 'Reason for rejecting (optional):' : 'سبب الرفض (اختياري):'), ''); if (reply === null) return;
          row.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          api.call(row.getAttribute('data-kind') === 'lv' ? 'lvDecide' : 'attReqDecide', { id: row.getAttribute('data-rid'), ok: ok, reply: reply }).then(function (r) {
            if (r && (r.ok || r.error === 'DONE')) { attToast(ok ? (en ? '✓ Approved' : '✓ تمت الموافقة') : (en ? '✓ Rejected' : '✓ تم الرفض')); attMgrBar.t = 0; attMgrBar(); return; }
            alert((en ? 'Could not save: ' : 'تعذّر الحفظ: ') + ((r && r.error) || '')); row.querySelectorAll('button').forEach(function (x) { x.disabled = false; });
          }).catch(function () { row.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); });
        };
      });
    }).catch(function () {});
  }
  /* ---------- إجازات الموظف (المرحّل والمشرف) ---------- */
  function lvOpenFile(id) {
    var w = window.open('', '_blank'); if (w) w.document.write('<p style="font-family:Tahoma;padding:20px">' + (attEn() ? 'Loading...' : 'جاري التحميل...') + '</p>');
    api.call('lvFile', { id: id }).then(function (j) {
      if (!j || !j.ok) { if (w) w.close(); alert(attEn() ? 'Could not open the attachment' : 'تعذّر فتح المرفق'); return; }
      var bin = atob(j.data), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([a], { type: j.mime })); if (w) w.location = url; else location.href = url;
    }).catch(function () { if (w) w.close(); });
  }
  // صندوق «إجازاتي» في الرئيسية: الطلبات المعلّقة والقادمة + زر طلب إجازة
  function lvBox() {
    var anchor = document.getElementById('nw-attbar'); if (!anchor) return;
    if (lvBox.t && Date.now() - lvBox.t < 60e3) return; lvBox.t = Date.now();
    var box = document.getElementById('nw-lv');
    if (!box) { box = el('div'); box.id = 'nw-lv'; anchor.parentNode.insertBefore(box, (document.getElementById('nw-attreq') || anchor).nextSibling); }
    api.call('lvMine', {}).then(function (j) {
      if (!j || !j.ok) { box.innerHTML = ''; return; }
      var en = attEn(), today = new Date(), td = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
      lvBox.comp = j.comp || { left: 0, earn: 0 };
      var L = (j.list || []).filter(function (x) { return x.st === 'بانتظار الموافقة' || (x.st === 'موافق' && x.to >= td) || (x.st === 'مرفوض' && x.to >= td); }).slice(0, 4);
      var stc = function (st) { return st === 'موافق' ? ['#dcfce7', '#166534', '✅'] : st === 'مرفوض' ? ['#fdecea', '#b91c1c', '❌'] : ['#fef3c7', '#92400e', '⏳']; };
      box.innerHTML = '<div style="margin:0 0 14px;padding:10px 14px;border-radius:14px;background:var(--nw-card,#fff);border:1px solid var(--nw-line,#e2e8f0);font-size:13.5px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><b>🌴 ' + (en ? 'My leaves' : 'إجازاتي') + '</b><button type="button" data-lvnew style="font:inherit;font-size:13px;font-weight:800;border:0;border-radius:9px;padding:7px 12px;cursor:pointer;background:#0e7490;color:#fff">+ ' + (en ? 'Request leave' : 'طلب إجازة') + '</button></div>' +
        (lvBox.comp.earn ? (function (c) { var dl = c.exp ? Math.ceil((new Date(c.exp + 'T23:59:59') - today) / 864e5) : 99, warn = c.left > 0 && dl <= 31;
          return '<div style="margin-top:6px;font-weight:700;color:' + (warn ? '#b45309' : '#0e7490') + '">🔁 ' + (en ? 'Compensatory balance: ' : 'رصيد الإجازة التعويضية: ') + c.left + (en ? ' day(s)' : ' يوم') +
            (c.left > 0 ? ' <span style="font-weight:600;font-size:12.5px">— ' + (warn ? '⚠️ ' : '') + (en ? 'use it before ' + esc(c.exp) + ' or it expires' : 'لازم تستخدمه قبل ' + esc(c.exp) + ' (يسقط نهاية السنة)' + (warn ? ' — باقي ' + dl + ' يوم' : '')) + '</span>' : '') + '</div>'; })(lvBox.comp) : '') +
        (L.length ? L.map(function (x) { var c = stc(x.st);
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 0;border-top:1px dashed var(--nw-line,#e2e8f0);margin-top:6px">' +
            '<span>' + (x.earn ? (en ? 'Worked rest day · ' : 'داومت يوم راحة · ') + esc(x.from) : esc(x.type) + ' · ' + esc(x.from) + (x.to !== x.from ? ' → ' + esc(x.to) : '') + ' (' + x.days + (en ? 'd' : ' يوم') + ')') + (x.reply ? ' <span style="opacity:.7">— ' + esc(x.reply) + '</span>' : '') + '</span>' +
            '<span style="display:flex;gap:6px;align-items:center"><span style="font-size:12px;font-weight:800;padding:2px 9px;border-radius:999px;background:' + c[0] + ';color:' + c[1] + '">' + c[2] + ' ' + esc(x.st) + (x.by ? ' · ' + esc(x.by) : '') + '</span>' +
            (x.st === 'بانتظار الموافقة' ? '<button type="button" data-lvx="' + esc(x.id) + '" style="font:inherit;font-size:12px;border:1px solid #fca5a5;background:transparent;color:#b91c1c;border-radius:8px;padding:2px 8px;cursor:pointer">' + (en ? 'Cancel' : 'إلغاء') + '</button>' : '') + '</span></div>';
        }).join('') : '') + '</div>';
      box.querySelector('[data-lvnew]').onclick = function () { lvShow(); };
      box.querySelectorAll('[data-lvx]').forEach(function (b) { b.onclick = function () {
        if (!confirm(en ? 'Cancel this request?' : 'إلغاء طلب الإجازة؟')) return; b.disabled = true;
        api.call('lvCancel', { id: b.getAttribute('data-lvx') }).then(function () { lvBox.t = 0; lvBox(); });
      }; });
    }).catch(function () {});
  }
  function lvShow() {
    if (!document.getElementById('nwatt-css')) { var st = el('style'); st.id = 'nwatt-css'; st.textContent = attCss; document.head.appendChild(st); }
    var en = attEn(), d = new Date(), td = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var EARN = 'عمل في يوم الراحة', comp = lvBox.comp || { left: 0 };
    var T = { 'سنوية': 'Annual', 'مرضية': 'Sick', 'اضطرارية': 'Emergency', 'بدون راتب': 'Unpaid', 'تعويضية': 'Compensatory (for a worked rest day)' };
    T[EARN] = 'I worked on my rest day (earn a compensatory day)';
    var b = el('div', 'nwatt'); b.setAttribute('dir', en ? 'ltr' : 'rtl');
    b.innerHTML = '<div class="nwatt-c"><div class="nwatt-ic">🌴</div><h2>' + (en ? 'Request leave' : 'طلب إجازة') + '</h2>' +
      '<p>' + (en ? 'Your request goes to your supervisor / the manager for approval.' : 'الطلب يوصل للمشرف أو المدير للموافقة، وتشوف الرد في الصفحة الرئيسية.') + '</p>' +
      '<label class="nwatt-lb">' + (en ? 'Leave type' : 'نوع الإجازة') + '</label><select class="nwatt-in" data-ty>' + ['سنوية', 'مرضية', 'اضطرارية', 'بدون راتب', 'تعويضية'].map(function (t) { return '<option value="' + t + '">' + (en ? T[t] : t === 'تعويضية' ? 'تعويضية (عن يوم راحة داومت فيه) — رصيدك ' + comp.left + ' يوم' : t) + '</option>'; }).join('') +
        '<option value="' + EARN + '">' + (en ? T[EARN] : '📌 داومت في يوم راحتي (تسجيل استحقاق يوم تعويضي)') + '</option></select>' +
      '<div data-dates style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div><label class="nwatt-lb" data-frl>' + (en ? 'From' : 'من') + '</label><input class="nwatt-in" type="date" data-fr value="' + td + '"></div>' +
      '<div data-tow><label class="nwatt-lb">' + (en ? 'To' : 'إلى') + '</label><input class="nwatt-in" type="date" data-to value="' + td + '"></div></div>' +
      '<div data-dy style="margin-top:8px;font-weight:800;color:#0e7490"></div>' +
      '<label class="nwatt-lb" data-fl>' + (en ? 'Attachment' : 'المرفق') + ' <span data-req style="color:#b91c1c"></span></label><input class="nwatt-in" type="file" data-fi accept="image/*,application/pdf">' +
      '<label class="nwatt-lb">' + (en ? 'Note' : 'ملاحظة') + '</label><input class="nwatt-in" data-nt maxlength="300" placeholder="' + (en ? 'Optional' : 'اختياري') + '">' +
      '<button class="nwatt-b go" data-a="send">' + (en ? 'Send request' : 'إرسال الطلب') + '</button><button class="nwatt-b lt" data-a="x">' + (en ? 'Cancel' : 'إلغاء') + '</button><div class="nwatt-err"></div></div>';
    document.body.appendChild(b);
    var q = function (x) { return b.querySelector(x); }, er = q('.nwatt-err');
    function days() { var a = q('[data-fr]').value, z = q('[data-to]').value; if (!a || !z) return 0; return Math.round((new Date(z + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5) + 1; }
    function sync() { var ty = q('[data-ty]').value, ea = ty === EARN;
      q('[data-tow]').style.display = ea ? 'none' : ''; q('[data-dates]').style.gridTemplateColumns = ea ? '1fr' : '1fr 1fr';
      q('[data-frl]').textContent = ea ? (en ? 'The rest day you worked' : 'يوم الراحة اللي داومت فيه') : (en ? 'From' : 'من');
      q('[data-fr]').max = ea ? td : ''; if (ea) q('[data-to]').value = q('[data-fr]').value;
      var n = days();
      q('[data-dy]').innerHTML = ea ? (en ? 'After approval you get 1 compensatory day.' : 'بعد الموافقة ينضاف لرصيدك يوم تعويضي، وتطلبه بعدين كإجازة «تعويضية».')
        : n > 0 ? (en ? n + ' day(s)' : 'المدة: ' + n + ' يوم') + (ty === 'تعويضية' ? ' · ' + (en ? 'balance ' : 'رصيدك ') + comp.left + (n > comp.left ? ' <span style="color:#b91c1c">⚠️ ' + (en ? 'not enough' : 'ما يكفي') + '</span>' : '') : '') : (en ? '"To" must be after "From"' : 'تاريخ النهاية لازم بعد البداية');
      q('[data-req]').textContent = ty === 'مرضية' ? (en ? '* medical report required' : '* التقرير الطبي إجباري') : (en ? '(optional)' : '(اختياري)'); }
    ['[data-ty]', '[data-fr]', '[data-to]'].forEach(function (x) { q(x).addEventListener('change', function () { if (x === '[data-fr]' && (q('[data-to]').value < q('[data-fr]').value || q('[data-ty]').value === EARN)) q('[data-to]').value = q('[data-fr]').value; sync(); }); }); sync();
    function readFile(f) { return new Promise(function (res, rej) {
      if (!f) return res('');
      if (f.type === 'application/pdf') { if (f.size > 4.5 * 1024 * 1024) return rej(en ? 'PDF too large (max 4.5MB)' : 'ملف PDF كبير (الحد 4.5MB)'); var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej('read'); }; fr.readAsDataURL(f); return; }
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { var k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.8)); };
      im.onerror = function () { rej(en ? 'Could not read the image' : 'تعذّر قراءة الصورة'); }; im.src = u; }); }
    b.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a]'); if (!t) return;
      if (t.getAttribute('data-a') === 'x') { b.remove(); return; }
      var ty = q('[data-ty]').value, f = q('[data-fi]').files[0], fail = function (m) { er.textContent = m; er.style.display = 'block'; };
      if (days() < 1) return fail(en ? 'Check the dates.' : 'تأكد من التواريخ.');
      if (ty === 'مرضية' && !f) return fail(en ? 'Attach the medical report.' : 'أرفق التقرير الطبي.');
      if (ty === 'تعويضية' && q('[data-to]').value.slice(0, 4) !== q('[data-fr]').value.slice(0, 4)) return fail(en ? 'Compensatory leave must be within the same year.' : 'الإجازة التعويضية لازم تكون داخل نفس السنة — الرصيد يسقط نهاية السنة.');
      if (ty === 'تعويضية' && days() > comp.left) return fail(en ? 'Not enough compensatory balance (' + comp.left + ').' : 'رصيدك التعويضي ما يكفي (' + comp.left + ' يوم) — سجّل أول يوم الراحة اللي داومت فيه.');
      if (ty === EARN && q('[data-fr]').value > td) return fail(en ? 'Pick a past date.' : 'اختر يوم داومت فيه (اليوم أو قبل).');
      t.disabled = true; er.style.display = 'none'; t.textContent = en ? 'Sending...' : 'جاري الإرسال...';
      readFile(f).then(function (data) {
        return api.call('lvReq', { type: ty, from: q('[data-fr]').value, to: q('[data-to]').value, note: q('[data-nt]').value, file: data });
      }).then(function (j) {
        if (j && j.ok) { b.remove(); attToast(en ? '✓ Leave request sent' : '✓ وصل طلب الإجازة — بتشوف الرد في الرئيسية'); lvBox.t = 0; lvBox(); return; }
        var M = { CROSS_YEAR: en ? 'Compensatory leave must be within the same year.' : 'الإجازة التعويضية لازم تكون داخل نفس السنة.', NO_CREDIT: en ? 'Not enough compensatory balance.' : 'رصيدك التعويضي ما يكفي.', OVERLAP: en ? 'You already have a leave request in these dates.' : 'عندك طلب إجازة في نفس التواريخ.', NEED_REPORT: en ? 'Attach the medical report.' : 'أرفق التقرير الطبي.', TOO_LONG: en ? 'Max 90 days.' : 'الحد 90 يوم.', TOO_BIG: en ? 'File too large.' : 'الملف كبير.', BAD_DATE: en ? 'Check the dates.' : 'تأكد من التواريخ.' };
        t.disabled = false; t.textContent = en ? 'Send request' : 'إرسال الطلب'; fail(M[j && j.error] || ((en ? 'Could not send: ' : 'تعذّر الإرسال: ') + ((j && j.error) || '')));
      }).catch(function (m) { t.disabled = false; t.textContent = en ? 'Send request' : 'إرسال الطلب'; fail(typeof m === 'string' ? m : (en ? 'No connection — try again.' : 'النت ضعيف — جرّب مرة ثانية.')); });
    });
  }
  function attEn() { try { return localStorage.getItem('hubLang') === 'en'; } catch (e) { return false; } }
  var attCss = '.nwatt{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,.82);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif}' +
    '.nwatt-c{background:#fff;color:#0f172a;border-radius:20px;max-width:440px;width:100%;padding:22px 18px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.4)}' +
    'html[data-theme="dark"] .nwatt-c{background:#111a2b;color:#e5e7eb}' +
    '.nwatt-c h2{margin:6px 0 6px;font-size:20px}.nwatt-c p{margin:0 0 12px;font-size:14px;line-height:1.8;color:#475569}html[data-theme="dark"] .nwatt-c p{color:#94a3b8}' +
    '.nwatt-ic{font-size:44px;line-height:1}.nwatt-who{font-size:13px;font-weight:700;color:#64748b;margin-bottom:12px}' +
    '.nwatt-img{display:none;width:100%;max-height:42vh;object-fit:contain;border-radius:12px;border:2px solid #e2e8f0;margin:0 0 12px;background:#f8fafc}' +
    '.nwatt-b{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:16px;font-weight:800;border:0;border-radius:14px;padding:15px;margin-top:8px;cursor:pointer;background:#13274f;color:#fff}' +
    '.nwatt-b.go{background:#15803d}.nwatt-b.lt{background:#f1f5f9;color:#0f172a;border:1px solid #e2e8f0}html[data-theme="dark"] .nwatt-b.lt{background:#1e293b;color:#e5e7eb;border-color:#334155}' +
    '.nwatt-b:disabled{opacity:.55;cursor:wait}.nwatt-err{display:none;margin-top:10px;padding:10px;border-radius:10px;background:#fdecea;color:#b91c1c;font-size:13.5px;font-weight:700;line-height:1.7}' +
    '.nwatt-out{display:inline-block;margin-top:14px;font-size:12.5px;color:#64748b;background:none;border:0;text-decoration:underline;cursor:pointer;font-family:inherit}' +
    '.nwatt-pill{position:fixed;bottom:14px;inset-inline-start:14px;z-index:99990;border:0;border-radius:999px;padding:10px 16px;background:#13274f;color:#fff;font:700 13px Tahoma,Arial,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.25);cursor:pointer}' +
    '.nwatt-in{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:15px;padding:11px;border:1px solid #cbd5e1;border-radius:10px;margin-top:8px;background:#fff;color:#0f172a}html[data-theme="dark"] .nwatt-in{background:#0b1220;color:#e5e7eb;border-color:#334155}' +
    '.nwatt-lb{display:block;text-align:start;font-size:12.5px;font-weight:700;color:#64748b;margin-top:10px}' +
    '.nwatt-rs{text-align:start;margin:0 0 12px;padding:12px;border-radius:12px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-size:14px;font-weight:700}html[data-theme="dark"] .nwatt-rs{background:#3a2a10;border-color:#9a3412;color:#fdba74}' +
    '.nwatt-ok{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:14px;font-weight:700}' +
    '@media print{.nwatt-pill{display:none}}';
  // سبب التأخير (دخول بعد بداية الوردية بأكثر من ساعة) أو الخروج المبكر (قبل النهاية بأكثر من 15 دقيقة)
  function attNeedReason(out, en) {
    var now = Date.now(), c = api.att || {};
    if (!out) { if (!attShow.sid) return ''; var pk = attPick(now, c.shifts, attShow.sid), late = pk ? Math.round((now - pk.start) / 60000) : 0; if (late <= 60) return '';
      return '<div class="nwatt-rs">⏱ ' + (en ? 'You are ' + attDur(late, en) + ' late for your shift — why?' : 'متأخر عن بداية ورديتك ' + attDur(late, en) + ' — وش السبب؟') + attReasonHtml(ATT_R_LATE, en) + '</div>'; }
    var end = c.shiftEnd || now;
    if (attShow.osid) { var it = attInT(), op = it ? attPick(it, c.shifts, attShow.osid) : null; if (op) end = op.end; }
    var early = Math.round((end - now) / 60000); if (early <= 15) return '';
    if (c.req && c.req.st === 'موافق') return '<div class="nwatt-ok">✅ ' + (en ? 'Your early leave is approved.' : 'استئذانك معتمد — تقدر تطلع.') + '</div>';
    return '<div class="nwatt-rs">⏱ ' + (en ? 'You are leaving ' + attDur(early, en) + ' before the end of your shift — why?' : 'خروجك قبل نهاية الوردية بـ ' + attDur(early, en) + ' — وش السبب؟') + attReasonHtml(ATT_R_EARLY, en) + '</div>';
  }
  function attInT() { var c = api.att || {}; return c.inAt ? Date.parse(String(c.inAt).replace(' ', 'T') + ':00+03:00') || 0 : 0; }
  // شاشة الخروج: يشوف ورديته المسجّلة — ولو غلط يصحّحها (تنحسب من وقت دخوله)
  function attOutSel(en) {
    var c = api.att || {}, L = c.shifts && c.shifts.length ? c.shifts : ATT_SH_DEF; attShow.osid = '';
    if (L.length < 2) return '';
    var cur = L.filter(function (s) { return s.name === c.shiftName; })[0];
    return '<label class="nwatt-lb">' + (en ? 'Your shift (change it if wrong)' : 'ورديتك (غيّرها لو غلط)') + '</label><select class="nwatt-in" data-osh style="margin-bottom:12px">' +
      (cur ? '' : '<option value="">' + esc(c.shiftName || '—') + '</option>') +
      L.map(function (s) { return '<option value="' + esc(s.id) + '"' + (cur && s.id === cur.id ? ' selected' : '') + '>' + esc(s.name) + ' (' + esc(s.start) + ' – ' + esc(s.end) + ')</option>'; }).join('') + '</select>';
  }
  // اختيار الوردية في شاشة الدخول: تبدأ فاضية والموظف لازم يختار ورديته بنفسه (لو فيه وردية وحدة بس تنختار تلقائياً)
  function attShiftSel(en) {
    var c = api.att || {}, L = c.shifts && c.shifts.length ? c.shifts : ATT_SH_DEF;
    var keep = ''; try { var k0 = JSON.parse(sessionStorage.getItem('nwattSid') || 'null'); if (k0 && Date.now() - k0.t < 30 * 60e3 && L.some(function (s) { return s.id === k0.id; })) keep = k0.id; } catch (e) {}
    attShow.sid = L.length === 1 ? L[0].id : keep;   // الوردية اللي اختارها تبقى لو انعادت تحميل الصفحة (بعض الجوالات تقفل الصفحة لما تفتح الكاميرا)
    if (L.length < 2) return '';
    return '<label class="nwatt-lb">' + (en ? 'Your shift' : 'ورديتك') + ' <span style="color:#dc2626">*</span></label><select class="nwatt-in" data-sh style="margin-bottom:12px">' +
      '<option value=""' + (keep ? '' : ' selected') + '>' + (en ? '— Choose your shift —' : '— اختر ورديتك —') + '</option>' +
      L.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === keep ? ' selected' : '') + '>' + esc(s.name) + ' (' + esc(s.start) + ' – ' + esc(s.end) + ')</option>'; }).join('') + '</select>';
  }
  function attHide() { if (ATT_BOX) { ATT_BOX.remove(); ATT_BOX = null; document.documentElement.style.overflow = ''; } }
  function attShow(type) {
    if (ATT_BOX && ATT_BOX.getAttribute('data-t') === type) return;
    attHide();
    if (!document.getElementById('nwatt-css')) { var st = el('style'); st.id = 'nwatt-css'; st.textContent = attCss; document.head.appendChild(st); }
    var en = attEn(), out = type === 'out';
    var T = en ? { h: out ? 'Check-out proof' : 'Attendance proof — start of shift',
        p: 'Scan your finger on the attendance device, then take a photo of its screen showing <b>the time and ' + (out ? 'Check-Out' : 'Check-In') + '</b>.',
        cam: '📷 Open camera', again: '📷 Retake', send: '✅ Send proof', cancel: 'Cancel', pc: 'On a computer: send the proof from your phone, then tap «I did it».', chk: '🔄 I did it — check', so: 'Sign out' }
      : { h: out ? 'إثبات الخروج — نهاية الدوام' : 'إثبات الدوام — بداية الوردية',
        p: 'ابصم على جهاز البصمة، وبعدها صوّر شاشة الجهاز وهي تعرض <b>الوقت و' + (out ? 'Check-Out' : 'Check-In') + '</b>.' + (out ? '' : '<br>ما تقدر تستخدم البرامج قبل إرسال الإثبات.'),
        cam: '📷 فتح الكاميرا والتصوير', again: '📷 إعادة التصوير', send: '✅ إرسال الإثبات', cancel: 'إلغاء', pc: 'على الكمبيوتر: أرسل الإثبات من جوالك، وبعدها اضغط «سجّلت من الجوال».', chk: '🔄 سجّلت من الجوال — تحقّق', so: 'تسجيل الخروج من الحساب' };
    var b = el('div', 'nwatt'); b.setAttribute('data-t', type); b.setAttribute('dir', en ? 'ltr' : 'rtl');
    b.innerHTML = '<div class="nwatt-c"><div class="nwatt-ic">' + (out ? '🏁' : '📸') + '</div><h2>' + T.h + '</h2>' +
      '<div class="nwatt-who">👤 ' + esc(user.n) + ' · ' + esc(user.rt || user.r || '') + '</div><p>' + T.p + '</p>' +
      (out ? attOutSel(en) : attShiftSel(en)) + '<div data-rsbox>' + attNeedReason(out, en) + '</div>' +
      '<img class="nwatt-img" alt="">' +
      (ATT_MOBILE ? '<input type="file" accept="image/*" capture="environment" hidden><button class="nwatt-b" data-a="cam">' + T.cam + '</button>' +
        '<button class="nwatt-b go" data-a="send" style="display:none">' + T.send + '</button>'
        : '<p style="font-weight:700">' + T.pc + '</p><button class="nwatt-b" data-a="chk">' + T.chk + '</button>') +
      (out ? '<button class="nwatt-b lt" data-a="x">' + T.cancel + '</button>' : '') +
      '<div class="nwatt-err"></div>' + (out || ATT_ST === 'peek' ? '' : '<button class="nwatt-b lt" data-a="peek" style="font-size:14px;font-weight:700;padding:11px;margin-top:14px">👁 ' + (en ? 'Open for review only (no attendance proof)' : 'دخول للمراجعة فقط (بدون إثبات دوام)') + '</button>') +
      (out ? '' : ATT_ST === 'peek' ? '<button class="nwatt-b lt" data-a="x">' + T.cancel + '</button>' : '<button class="nwatt-out" data-a="so">' + T.so + '</button>') + '</div>';
    document.body.appendChild(b); ATT_BOX = b; document.documentElement.style.overflow = 'hidden';
    var q = function (s) { return b.querySelector(s); }, inp = q('input[type=file]'), img = q('.nwatt-img'), shot = null;
    var oSel = q('[data-osh]'); if (oSel) oSel.onchange = function () { var cur = (((api.att || {}).shifts || []).filter(function (s) { return s.name === (api.att || {}).shiftName; })[0] || {}).id;
      attShow.osid = oSel.value && oSel.value !== cur ? oSel.value : ''; q('[data-rsbox]').innerHTML = attNeedReason(out, en); };
    var shSel = q('[data-sh]'); if (shSel) shSel.onchange = function () { attShow.sid = shSel.value; try { sessionStorage.setItem('nwattSid', JSON.stringify({ id: shSel.value, t: Date.now() })); } catch (e) {} shSel.style.borderColor = ''; err(''); q('[data-rsbox]').innerHTML = attNeedReason(out, en); };
    function err(m) { var e = q('.nwatt-err'); e.innerHTML = m || ''; e.style.display = m ? 'block' : 'none'; }
    b.addEventListener('click', function (e) {
      var t = e.target.closest('[data-a]'); if (!t) return; var a = t.getAttribute('data-a');
      // لازم يختار ورديته قبل التصوير / الإرسال
      if ((a === 'cam' || a === 'chk' || a === 'send') && !out && q('[data-sh]') && !attShow.sid) { err(en ? 'Choose your shift first' : 'اختر ورديتك أول'); var ss = q('[data-sh]'); ss.focus(); ss.style.borderColor = '#dc2626'; return; }
      if (a === 'cam') { err(''); inp.value = '';
        // الكاميرا داخل الصفحة نفسها (بدل تطبيق الكاميرا) — لأن بعض جوالات أندرويد تقفل الصفحة وتعيد تحميلها لما يفتح تطبيق الكاميرا فتضيع الصورة
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) attLiveCam(en).then(function (d) { if (d) setShot(d, 0); }).catch(function () { inp.click(); });
        else inp.click(); }
      else if (a === 'x') attHide();
      else if (a === 'so') { if (confirm(en ? 'Sign out?' : 'تسجيل الخروج؟')) logout(); }
      else if (a === 'peek') attPeekAsk(b, en);
      else if (a === 'chk') { t.disabled = true; attGate(true).then(function () { t.disabled = false; if (ATT_BOX === b) err(en ? 'No proof yet — send it from your phone first.' : 'ما وصلنا إثبات للحين — أرسله من جوالك أول.'); }); }
      else if (a === 'send') attSend(t);
    });
    if (inp) inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var age = f.lastModified ? Math.round((Date.now() - f.lastModified) / 1000) : 0;
      if (age > 600) { err(en ? 'This photo is old — take a new photo now with the camera.' : 'الصورة قديمة ❌ — صوّر الحين من الكاميرا مباشرة (مو من الاستديو).'); return; }
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); setShot(c.toDataURL('image/jpeg', 0.72), Math.max(0, age));
      };
      im.onerror = function () { err(en ? 'Could not read the photo — try again.' : 'تعذّر قراءة الصورة — جرّب مرة ثانية.'); };
      im.src = u;
    };
    function setShot(d, age) { shot = { img: d, age: age || 0, t0: Date.now() }; img.src = d; img.style.display = 'block'; q('[data-a=cam]').textContent = T.again; q('[data-a=send]').style.display = 'block'; }
    function attSend(btn) {
      if (!shot) return; var rs = attReasonGet(b, en); if (rs.err) { err(rs.err); return; }
      btn.disabled = true; btn.textContent = en ? 'Sending...' : 'جاري الإرسال...'; err('');
      api.call('attSave', { type: out ? 'out' : 'in', shiftId: out ? (attShow.osid || '') : (attShow.sid || ''), reason: rs.reason || '', note: rs.note || '', img: shot.img, age: shot.age + Math.round((Date.now() - shot.t0) / 1000 || 0), dev: navigator.userAgent.slice(0, 120) }).then(function (j) {
        if (j && j.ok) { attSet(Object.assign({ on: true }, j)); attHide(); attToast(out ? (en ? '✓ Check-out recorded' : '✓ تم إثبات الخروج — يعطيك العافية') : (en ? '✓ Attendance recorded' : '✓ تم إثبات الدوام')); return; }
        var e = (j && j.error) || '';
        if (e === 'NOT_ENABLED' || /UNKNOWN_ACTION/.test(e)) { attSet({ on: false }); attHide(); return; }
        if (e === 'NOT_IN') { attGate(true); attHide(); return; }
        btn.disabled = false; btn.textContent = T.send;
        err(e === 'OLD_PHOTO' ? (en ? 'Photo too old — retake it.' : 'الصورة قديمة — صوّر من جديد.') : e === 'NO_PHOTO' ? (en ? 'Photo not clear — retake it.' : 'الصورة ما وصلت كاملة — صوّر من جديد.') : (en ? 'Could not send: ' : 'تعذّر الإرسال: ') + esc(e || (en ? 'connection' : 'تأكد من النت')) + (j && j.msg ? ' — ' + esc(j.msg) : ''));
      }).catch(function () { btn.disabled = false; btn.textContent = T.send; err(en ? 'No connection — try again.' : 'النت ضعيف — جرّب مرة ثانية.'); });
    }
  }
  /* 📷 كاميرا مباشرة داخل الصفحة: معاينة + زر «التقاط» — ترجع الصورة (JPEG حتى 1280px) أو null لو ألغى.
     لو المتصفح رفض الكاميرا (صلاحية/قديم) ترفض الـPromise ونرجع لتطبيق الكاميرا العادي */
  function attLiveCam(en) {
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }).then(function (stream) {
      return new Promise(function (done) {
        var w = el('div'); w.setAttribute('style', 'position:fixed;inset:0;z-index:2147483600;background:#000;display:flex;flex-direction:column');
        w.innerHTML = '<video playsinline autoplay muted style="flex:1;width:100%;min-height:0;object-fit:contain;background:#000"></video>' +
          '<div style="display:flex;gap:12px;justify-content:center;align-items:center;padding:16px 12px calc(16px + env(safe-area-inset-bottom));background:#000">' +
          '<button data-c="x" style="font:700 16px Tahoma,Arial,sans-serif;padding:14px 18px;border-radius:12px;border:0;background:#334155;color:#fff">' + (en ? 'Cancel' : 'إلغاء') + '</button>' +
          '<button data-c="go" style="font:800 18px Tahoma,Arial,sans-serif;padding:16px 28px;border-radius:999px;border:4px solid #fff;background:#16a34a;color:#fff">📸 ' + (en ? 'Capture' : 'التقاط') + '</button></div>' +
          '<div style="position:absolute;top:12px;left:0;right:0;text-align:center;color:#fff;font:700 14px Tahoma,Arial,sans-serif;text-shadow:0 1px 4px #000">' + (en ? 'Point at the device screen (time + Check-In)' : 'وجّه الكاميرا على شاشة جهاز البصمة (الوقت + Check-In)') + '</div>';
        document.body.appendChild(w); var v = w.querySelector('video'); v.srcObject = stream;
        var end = function (d) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} w.remove(); done(d); };
        w.querySelector('[data-c=x]').onclick = function () { end(null); };
        w.querySelector('[data-c=go]').onclick = function () {
          var W = v.videoWidth, H = v.videoHeight; if (!W || !H) return;
          var k = Math.min(1, 1280 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); end(c.toDataURL('image/jpeg', 0.72)); };
      });
    });
  }
  // تأكيد «دخول للمراجعة»: تنبيه واضح إنه ما ينحسب مداوم
  function attPeekAsk(b, en) {
    var c0 = b.querySelector('.nwatt-c'), keep = c0.innerHTML;
    c0.innerHTML = '<div class="nwatt-ic">👁</div><h2>' + (en ? 'Review only — not on duty' : 'دخول للمراجعة — بدون إثبات دوام') + '</h2>' +
      '<div class="nwatt-rs" style="background:#f5f3ff;border-color:#c4b5fd;color:#5b21b6">⚠️ ' + (en ? 'You are entering without attendance proof. This <u>will not be counted</u> as a working day, you will not appear among on-duty staff, and the manager will see this entry.'
        : 'أنت داخل بدون إثبات دوام. هذا الدخول <u>ما ينحسب لك دوام</u>، وما يظهر اسمك مع المداومين، ويظهر للمدير إنك دخلت للمراجعة.') +
      '<br>' + (en ? 'Valid for 1 hour.' : 'صالح لمدة ساعة، وتقدر تسوي إثبات الدوام في أي وقت.') + '</div>' +
      '<input class="nwatt-in" data-pn maxlength="300" placeholder="' + (en ? 'Why? (optional)' : 'وش تبي تراجع؟ (اختياري)') + '">' +
      '<button class="nwatt-b" data-pk="go" style="background:#7c3aed">' + (en ? 'Understood — continue' : 'فاهم، أكمل') + '</button><button class="nwatt-b lt" data-pk="back">' + (en ? 'Back' : 'رجوع') + '</button><div class="nwatt-err"></div>';
    c0.querySelector('[data-pk=back]').onclick = function (e) { e.stopPropagation(); c0.innerHTML = keep; var sh = c0.querySelector('[data-sh]'); if (sh) sh.onchange = function () { attShow.sid = sh.value; c0.querySelector('[data-rsbox]').innerHTML = attNeedReason(false, en); }; };
    c0.querySelector('[data-pk=go]').onclick = function (e) {
      e.stopPropagation(); var t = this; t.disabled = true; t.textContent = en ? 'Please wait...' : 'لحظة...';
      var local = function () { attSet({ on: true, state: 'peek', until: Date.now() + 3600e3, shifts: (api.att || {}).shifts }); attHide(); };
      api.call('attPeek', { note: (c0.querySelector('[data-pn]').value || '').trim(), dev: navigator.userAgent.slice(0, 120) }).then(function (j) {
        if (j && j.ok && j.state === 'in') { attSet(Object.assign({ on: true }, j)); attHide(); return; }
        if (j && j.ok) { attSet(Object.assign({ on: true, shifts: (api.att || {}).shifts }, j)); attHide(); return; }
        if (j && j.error === 'NOT_ENABLED') { attSet({ on: false }); attHide(); return; }
        local();                                                       // سيرفر قديم: نسمح محلياً (ما نوقف الشغل)
      }).catch(local);
    };
  }
  function attToast(m) { var t = el('div', 'nwa-ro', esc(m)); t.style.background = '#15803d'; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); }

  /* ---------- تحديث تلقائي: يمنع المتصفح من عرض نسخة قديمة محفوظة ----------
     يجيب أحدث نسخة من الصفحة وملفاتها من GitHub، ولو فيه تحديث يعيد تحميل الصفحة مرة وحدة */
  function freshCheck() {
    if (location.protocol === 'file:' || !window.fetch) return;
    var path = location.pathname;
    try {
      var k = 'nwFresh_' + path, last = Number(sessionStorage.getItem(k) || 0);
      if (Date.now() - last < 60000) return;                 // مرة كل دقيقة كحد أقصى
      sessionStorage.setItem(k, String(Date.now()));
    } catch (e) {}
    function reloadOnce() {
      try {
        var rk = 'nwReloaded_' + path, r = Number(sessionStorage.getItem(rk) || 0);
        if (Date.now() - r < 120000) return;                 // ما يعيد التحميل أكثر من مرة
        sessionStorage.setItem(rk, String(Date.now()));
      } catch (e) { return; }
      location.reload();
    }
    var docLM = Date.parse(document.lastModified);
    fetch(location.href.split('#')[0], { cache: 'reload', credentials: 'same-origin' }).then(function (r) {
      var lm = Date.parse(r.headers.get('last-modified') || '');
      if (lm && docLM && lm > docLM + 1000) reloadOnce();
    }).catch(function () {});
    var me = script && script.src;
    if (me) fetch(me, { cache: 'reload' }).then(function (r) { return r.text(); }).then(function (txt) {
      var m = txt.match(/AUTH_VERSION\s*=\s*'([^']+)'/);
      if (m && m[1] !== AUTH_VERSION) reloadOnce();
    }).catch(function () {});
    // باقي ملفات الصفحة (مثل stats-widget.js): تتحدث بهدوء للمرة الجاية
    document.querySelectorAll('script[src],link[rel="stylesheet"]').forEach(function (n) {
      var u = n.src || n.href;
      if (u && u !== me && u.indexOf(location.origin) === 0) fetch(u, { cache: 'reload' }).catch(function () {});
    });
  }

  /* ---------- شريط عنوان ثابت موحّد لكل البرامج (نفس شكل صفحة المؤشرات) ---------- */
  var OWN_HEAD = { stats: 1, kpi: 1, performance: 1, drivers: 1, review: 1, housing: 1, staff: 1 };        // صفحات لها شريطها الخاص
  // عنوان البرنامج القديم (الشعار + الاسم) يتخفى لأن الشريط الجديد يعرضه
  var HIDE_OLD = {
    accident:   '.e-logo,.e-title,.e-sub',
    violation:  '.wrap>div:first-child:has(>img[alt="Northwest Bus"]),.wrap>h2:first-of-type,.wrap>h2:first-of-type+p',
    shift:      '.wrap>.top',
    evaluation: '.wrap>.top>img,.wrap>.top>h1',
    tasks:      '.wrap>.top',
    trip:       '.wrap>div:first-child:has(>img[alt="Northwest Bus"]),#page-title'
  };
  var headCss =
    'html,body{overflow-x:clip!important}' +          /* overflow-x:hidden يعطّل التثبيت — clip يمنع التمرير الجانبي بدون ما يعطّله */
    '.nwh{position:sticky;top:0;z-index:900;display:flex;align-items:center;justify-content:space-between;gap:10px;' +
      'margin:0 0 16px;padding:12px 16px;border-radius:0 0 16px 16px;color:#fff;direction:rtl;' +
      'background:rgba(31,63,122,.9);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 6px 20px rgba(0,0,0,.18);' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Tahoma,Arial,sans-serif;box-sizing:border-box}' +
    '.nwh[dir="ltr"]{direction:ltr}' +
    '.nwh-t{display:flex;align-items:center;gap:10px;min-width:0}' +
    '.nwh-ic{font-size:22px;line-height:1}' +
    '.nwh h1{margin:0;font-size:20px;line-height:1.25;font-weight:800;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.35);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.nwh small{display:block;font-size:12px;opacity:.8;font-weight:500}' +
    '.nwh-back{color:#fff!important;text-decoration:none!important;font-size:14px;font-weight:600;background:rgba(255,255,255,.16);padding:8px 14px;border-radius:999px;white-space:nowrap;flex-shrink:0}' +
    '.nwh-back:hover{background:rgba(255,255,255,.26)}' +
    '.nwh .nwh-back{margin-inline-start:auto}.nwh .nwum-b{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.22);color:#fff}.nwh .nwum-n small{color:rgba(255,255,255,.75)}' +
    'html[data-nw-dark] .nwh,html[data-theme="dark"] .nwh{background:rgba(11,18,32,.88);border-bottom:1px solid #263042}' +
    '@media (max-width:600px){.nwh{padding:10px 12px}.nwh h1{font-size:17px}.nwh-back{font-size:13px;padding:7px 11px}}' +
    '@media print{.nwh{display:none!important}}' +
    /* شكل الصفحة الرئيسية (شعار + اسم + شريط فاتح شفاف) — موحّد لكل البرامج */
    '.nwhm{position:sticky!important;top:0!important;z-index:900!important;display:flex!important;align-items:center!important;justify-content:space-between;gap:12px;flex-wrap:nowrap;' +
      'padding:10px 16px!important;border-radius:0!important;color:var(--nw-ink,#0f1e3d)!important;box-shadow:0 4px 14px rgba(15,30,61,.06)!important;' +
      'background:color-mix(in srgb,var(--nw-bg,#eef2f8) 86%,transparent)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
      'border:0!important;border-bottom:1px solid var(--nw-line,#e2e8f0)!important;font-family:var(--nw-font,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif)}' +
    '.nwhm .nwbrand{display:flex;align-items:center;gap:12px;min-width:0}' +
    '.nwhm .nwlogo{height:46px;width:auto;background:#fff;border-radius:12px;padding:4px 8px;box-shadow:0 1px 2px rgba(15,30,61,.06),0 4px 16px rgba(15,30,61,.08);display:block;flex-shrink:0;box-sizing:content-box}' +
    '.nwhm h1{margin:0!important;font-size:19px!important;line-height:1.3!important;font-weight:800!important;color:var(--nw-ink,#0f1e3d)!important;text-shadow:none!important;display:block!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.nwhm h1 .tIc,.nwhm h1 #tIc{display:none!important}' +
    '.nwhm small,.nwhm .en{display:block;color:var(--nw-muted,#64748b)!important;font-size:12.5px!important;opacity:1!important;margin-top:2px;font-weight:500;text-shadow:none!important}' +
    '.nwhm .back,.nwhm .nwh-back{background:var(--nw-card,#fff)!important;color:var(--nw-ink,#0f1e3d)!important;border:1px solid var(--nw-line,#e2e8f0)!important;font-size:13px!important;font-weight:700!important;padding:7px 14px!important;border-radius:999px!important;text-decoration:none!important;white-space:nowrap}' +
    '.nwhm .nwum-b{background:var(--nw-card,#fff)!important;color:var(--nw-ink,#0f1e3d)!important;border-color:var(--nw-line,#e2e8f0)!important}.nwhm .nwum-n small{color:var(--nw-muted,#64748b)!important}' +
    'html[data-nw-dark] .nwhm{--nw-bg:#0b1220;--nw-card:#141c2e;--nw-ink:#e6ecf7;--nw-muted:#8b9ab5;--nw-line:#24304a}html[data-nw-dark] .nwhm img{filter:none!important}' +
    '@media (max-width:640px){.nwhm{padding:8px 12px!important;gap:8px}.nwhm .nwlogo{height:34px}.nwhm h1{font-size:16px!important}.nwhm small,.nwhm .en{display:none!important}.nwhm .back,.nwhm .nwh-back{font-size:12px!important;padding:6px 10px!important}}' +
    '@media print{.nwhm{display:none!important}}';
  function nwLogo() { var i = el('img', 'nwlogo'); i.src = HOME_URL + 'logo.png?v=1'; i.alt = 'Northwest Bus'; return i; }
  // الصفحات اللي لها شريطها الخاص: نعطيها نفس شكل الرئيسية (شعار + ألوان فاتحة) بدون ما نغيّر محتواها
  function styleOwnHead() {
    var t = document.querySelector('body>.top,body>.wrap>.top,body>.container>.top,.top');
    if (!t || t.classList.contains('nwhm')) return;
    var st = el('style'); st.textContent = headCss; document.head.appendChild(st);
    t.classList.add('nwhm');
    var first = t.firstElementChild; if (!first) return;
    var b = el('div', 'nwbrand'); t.insertBefore(b, first); b.appendChild(nwLogo()); b.appendChild(first);
    first.style.minWidth = '0';
  }
  function buildHead() {
    if (TOOL && OWN_HEAD[TOOL] && !(script && script.getAttribute('data-head') === 'off')) { styleOwnHead(); return; }
    if (!TOOL || OWN_HEAD[TOOL] || (script && script.getAttribute('data-head') === 'off')) return;
    var it = null;
    SIDE_ITEMS.forEach(function (x) { if (x.t === TOOL && !x.log && !x.hash && !it) it = x; });
    if (!it) return;
    if (it.grp && it.sub) it = Object.assign({}, it, { ar: it.sub[0].ar, en: it.sub[0].en });   // عنوان الصفحة «إدارة السائقين» (القائمة اسمها «السائقين»)
    var st = el('style'); st.textContent = headCss + (HIDE_OLD[TOOL] ? HIDE_OLD[TOOL] + '{display:none!important}' : '');
    document.head.appendChild(st);
    var h = el('header', 'nwh nwhm');
    function render() {
      var en = false; try { en = localStorage.getItem('hubLang') === 'en'; } catch (e) {}
      h.setAttribute('dir', en ? 'ltr' : 'rtl');
      h.innerHTML = '<div class="nwbrand"><img class="nwlogo" src="' + HOME_URL + 'logo.png?v=1" alt="Northwest Bus"><div style="min-width:0"><h1>' + esc(en ? it.en : it.ar) +
        '</h1><small>' + (en ? 'Northwest Bus · Operations Management Platform' : 'نورث ويست باص · منصة إدارة العمليات') + '</small></div></div>' +
        '<a class="nwh-back" href="' + HOME_URL + '">' + (en ? '← Operations Management Platform' : '← منصة إدارة العمليات') + '</a>';
      if (UM && root.classList.contains('nws-um')) h.appendChild(UM);
    }
    render();
    document.body.insertBefore(h, document.body.firstChild);
    window.addEventListener('storage', function (ev) { if (ev.key === 'hubLang') render(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
