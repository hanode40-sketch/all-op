/* «أدائي والتزامي» — بطاقة في الصفحة الرئيسية لكل موظف تشغيل (مشرف / مرحّل / موظف)
   تعرض مؤشراته هو فقط هذا الشهر من البرامج + مقارنة بالشهر الماضي + نصيحة على أضعف مؤشر */
(function () {
  var box = document.getElementById('nw-myperf');
  if (!box || !window.NWAuth || !NWAuth.call) return;
  var ROLES = ['مشرف', 'مرحّل', 'موظف'];
  if (ROLES.indexOf(String(NWAuth.role || '').trim()) < 0) return;
  var EN = (function () { try { return localStorage.getItem('hubLang') === 'en'; } catch (e) { return false; } })();
  var L = function (a, e) { return EN ? e : a; };
  var MA = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
      ME = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var mName = function (m) { var p = String(m).split('-'); return (EN ? ME : MA)[+p[1] - 1] || m; };
  var K = [
    ['ho', '🔄', 'تسليم الوردية في الوقت', 'Handovers on time', 'https://hanode40-sketch.github.io/shift_handover/',
      function (x) { return L((x[1] - x[0]) + ' تسليم تأخّر عن نهاية الوردية — سلّم قبل نهايتها بـ 15 دقيقة', (x[1] - x[0]) + ' handover(s) after the shift ended — hand over 15 minutes before the end'); }],
    ['tk', '✅', 'المهام في وقتها', 'Tasks on time', 'https://hanode40-sketch.github.io/tasks/',
      function (x) { return L((x[1] - x[0]) + ' مهمة تأخرت عن موعدها — ابدأ بالعاجلة وأنجزها قبل الموعد', (x[1] - x[0]) + ' task(s) past due — start with urgent ones and finish before the deadline'); }],
    ['ck', '📋', 'القائمة اليومية', 'Daily checklist', 'https://hanode40-sketch.github.io/tasks/',
      function (x) { return L((x[1] - x[0]) + ' بند من القائمة اليومية ما تعلّم — علّمها أول بأول من برنامج المهام', (x[1] - x[0]) + ' checklist item(s) not marked — tick them as you go in Tasks'); }],
    ['rt', '🚌', 'إرسال المسارات قبل الموعد', 'Routes sent on time', 'https://hanode40-sketch.github.io/trip/',
      function (x) { return L((x[1] - x[0]) + ' مسار انرسل بعد موعد الإرسال — تابع «لم يُرسل» في لوحة الإرسال', (x[1] - x[0]) + ' route(s) sent after the deadline — watch “Not sent” on the board'); }]
  ];
  var col = function (p) { return p >= 90 ? '#16a34a' : p >= 75 ? '#d97706' : '#dc2626'; };
  var st = document.createElement('style');
  st.textContent =
    '#nw-myperf{margin:14px 0}' +
    '.mp{background:var(--nw-card,#fff);border:1px solid var(--nw-line,#e5e7eb);border-radius:var(--nw-radius,16px);box-shadow:var(--nw-shadow,0 6px 18px rgba(10,25,55,.08));padding:16px 18px}' +
    '.mp-h{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}' +
    '.mp-t{font-weight:800;font-size:16px;color:var(--nw-ink,#0f172a);display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.mp-m{font:inherit;font-weight:800;font-size:15px;color:var(--nw-ink,#0f172a);background:var(--nw-soft,#f1f5f9);border:1px solid var(--nw-line,#e5e7eb);border-radius:10px;padding:4px 8px;cursor:pointer}' +
    '.mp-x{}.mp-s{font-size:12.5px;color:var(--nw-muted,#64748b);margin-top:2px}' +
    '.mp-big{display:flex;align-items:center;gap:12px}' +
    '.mp-ring{--p:0;--c:#16a34a;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--p)*1%),var(--nw-soft,#eef2f7) 0)}' +
    '.mp-ring b{width:50px;height:50px;border-radius:50%;display:grid;place-items:center;background:var(--nw-card,#fff);font-size:16px;font-weight:900;color:var(--nw-ink,#0f172a)}' +
    '.mp-tr{font-size:13px;font-weight:800}' +
    '.mp-g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}' +
    '.mp-k{display:block;text-decoration:none;color:inherit;background:var(--nw-soft,#f8fafc);border:1px solid var(--nw-line,#e5e7eb);border-radius:12px;padding:10px 12px}' +
    '.mp-k .n{font-size:12.5px;color:var(--nw-muted,#64748b);font-weight:700}.mp-k .v{font-size:20px;font-weight:900;margin:2px 0}' +
    '.mp-k .bar{height:6px;border-radius:4px;background:var(--nw-line,#e5e7eb);overflow:hidden}.mp-k .bar i{display:block;height:100%;border-radius:4px}' +
    '.mp-k .c{font-size:11.5px;color:var(--nw-muted,#64748b);margin-top:4px}' +
    '.mp-tip{margin-top:12px;padding:10px 12px;border-radius:12px;background:rgba(217,119,6,.1);color:var(--nw-ink,#0f172a);font-size:13.5px;line-height:1.7}' +
    '.mp-tip.ok{background:rgba(22,163,74,.1)}' +
    '@media(max-width:760px){.mp-g{grid-template-columns:1fr 1fr}}';
  document.head.appendChild(st);

  var SEL = '';
  function load(month) {
  if (month) box.style.opacity = '.55';
  NWAuth.call('staffMe', month ? { month: month } : {}).then(function (j) {
    box.style.opacity = '';
    if (!j || !j.ok || !j.staff || !j.kpi) return;
    SEL = j.month;
    var sel = '<select class="mp-m" aria-label="' + L('الشهر', 'Month') + '">' + (j.months || [j.month]).map(function (m) {
      return '<option value="' + m + '"' + (m === j.month ? ' selected' : '') + '>' + mName(m) + ' ' + m.slice(0, 4) + '</option>'; }).join('') + '</select>';
    var k = j.kpi, have = K.filter(function (x) { return k[x[0]] && k[x[0]][1] > 0; });
    var pct = j.auto == null ? null : Math.round(j.auto / 40 * 100);
    var prev = j.prevAuto == null ? null : Math.round(j.prevAuto / 40 * 100);
    var tr = (pct != null && prev != null) ? (pct - prev) : null;
    var weak = have.slice().sort(function (a, b) { return k[a[0]][0] / k[a[0]][1] - k[b[0]][0] / k[b[0]][1]; })[0];
    var wp = weak ? Math.round(k[weak[0]][0] / k[weak[0]][1] * 100) : 100;
    box.innerHTML = '<div class="mp"><div class="mp-h"><div><div class="mp-t">📈 ' + L('أدائي والتزامي — ', 'My performance — ') + sel + '</div>' +
      '<div class="mp-s">' + (j.month === (j.months || [])[0] ? L('من شغلك في البرامج هذا الشهر', 'From your work in the programs this month') : L('من شغلك في البرامج خلال ', 'From your work in the programs in ') + mName(j.month)) + (k.days ? ' · ' + k.days + L(' يوم عمل', ' work days') : '') + '</div></div>' +
      (pct == null ? '' : '<div class="mp-big"><div class="mp-ring" style="--p:' + pct + ';--c:' + col(pct) + '"><b>' + pct + '%</b></div><div><div style="font-weight:800">' + L('نسبة الالتزام', 'Commitment') + '</div>' +
        (tr == null ? '' : '<div class="mp-tr" style="color:' + (tr >= 0 ? '#16a34a' : '#dc2626') + '">' + (tr >= 0 ? '⬆️ ' : '⬇️ ') + Math.abs(tr) + '% ' + L('عن ', 'vs ') + mName(j.prevMonth) + '</div>') + '</div></div>') +
      '</div>' +
      (!have.length ? '<div class="mp-tip">' + L('ما فيه بيانات كافية هذا الشهر للحين — تظهر مؤشراتك أول ما تشتغل في البرامج.', 'Not enough data this month yet — your indicators appear as you work in the programs.') + '</div>' :
      '<div class="mp-g">' + K.map(function (x) {
        var v = k[x[0]];
        if (!v || !v[1]) return '<div class="mp-k" style="opacity:.55"><div class="n">' + x[1] + ' ' + L(x[2], x[3]) + '</div><div class="v">—</div><div class="c">' + L('ما فيه بيانات', 'No data') + '</div></div>';
        var p = Math.round(v[0] / v[1] * 100);
        return '<a class="mp-k" href="' + x[4] + '"><div class="n">' + x[1] + ' ' + L(x[2], x[3]) + '</div><div class="v" style="color:' + col(p) + '">' + p + '%</div>' +
          '<div class="bar"><i style="width:' + p + '%;background:' + col(p) + '"></i></div><div class="c">' + v[0] + ' ' + L('من', 'of') + ' ' + v[1] + '</div></a>';
      }).join('') + '</div>' +
      (weak && wp < 95 ? '<div class="mp-tip">💡 ' + weak[5](k[weak[0]]) + '</div>' : '<div class="mp-tip ok">🌟 ' + L('ممتاز! التزامك عالي في كل المؤشرات — استمر.', 'Excellent! You are on track in every indicator — keep it up.') + '</div>')) +
      '</div>';
    var se = box.querySelector('.mp-m'); if (se) se.onchange = function () { load(se.value); };
  }).catch(function () { box.style.opacity = ''; });
  }
  load('');
})();
