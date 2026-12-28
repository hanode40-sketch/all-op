/* ✉️ إشعارات السائقين — إدارة السائقين
   المشرف والمرحل يرسلون للسائقين (المعروضين حسب الفلاتر) رسالة واتساب جاهزة بلغة السائق:
   - إشعار استعداد (المدة من الروستر + الكراج + وقت الدوام اختياري)
   - وقت الدوام في الكراج (يحدده المرسل)
   - رسالة حرة
   كل رسالة تنسجل في السيرفر (drvMsgLog) وتظهر تحت اسم السائق «✉️ آخر رسالة». */
(function () {
  'use strict';
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T2 = (a, e) => (typeof LANG !== 'undefined' && LANG === 'en') ? e : a;
  const KIND = { sb: 'إشعار استعداد', hrs: 'وقت الدوام في الكراج', call: 'استدعاء', free: 'رسالة' };
  const KIND_EN = { sb: 'Standby notice', hrs: 'Garage duty time', call: 'Summons', free: 'Message' };
  window.MSGLAST = window.MSGLAST || {};

  /* لغة السائق حسب الجنسية */
  function langOf(nat) {
    const n = String(nat || '');
    if (/pakistan|india|bangla|nepal|afghan|باكستان|الهند|بنغلاد|نيبال|أفغان/i.test(n)) return 'ur';
    if (/egypt|sudan|yemen|jordan|syria|saudi|leban|tunis|morocc|palest|iraq|algeri|libya|مصر|سودان|يمن|أردن|سوري|سعود|لبنان|تونس|مغرب|فلسطين|عراق|جزائر|ليبيا/i.test(n)) return 'ar';
    return 'en';
  }
  const GUR = [[/shumaysi|shumaisi/i, 'شمیسی'], [/madinah|medina/i, 'مدینہ'], [/tabuk/i, 'تبوک'], [/riyadh/i, 'ریاض'], [/jazan|jizan/i, 'جازان'], [/khamis|mushait/i, 'خمیس مشیط'], [/bashayer/i, 'البشائر'], [/buraydah|qassim/i, 'بریدہ'], [/hail/i, 'حائل']];
  const GAR = { ar: d => (typeof DEP !== 'undefined' && DEP[d]) || d, en: d => d, ur: d => { const m = GUR.find(x => x[0].test(d || '')); return m ? m[1] : d; } };
  const WD = { ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], ur: ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  const dmy = d => d ? d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';

  /* القوالب — {name} {days} {from} {to} {garage} {t1} {t2} {hours} */
  const TPL = {
    sb: {
      ar: 'السلام عليكم {name}\nنود إبلاغك أن جدولك حالياً على *الاستعداد* لمدة {days} أيام، من {from} إلى {to}.\nخلال هذه الفترة تكون متواجداً في كراج {garage} لتنفيذ المهام المطلوبة منك في الكراج.{hours}\nشاكرين تعاونك — نورث ويست باص',
      ur: 'السلام علیکم {name}\nآپ کو مطلع کیا جاتا ہے کہ آپ کا شیڈول اس وقت *اسٹینڈ بائی* پر ہے، {days} دن کے لیے، {from} سے {to} تک۔\nاس دوران آپ {garage} گیراج میں موجود رہیں گے تاکہ گیراج میں آپ کو دیے گئے کام انجام دے سکیں۔{hours}\nتعاون کا شکریہ — نارتھ ویسٹ بس',
      en: 'Hello {name},\nPlease be informed that you are currently on *STANDBY* for {days} days, from {from} to {to}.\nDuring this period you will be at {garage} garage to carry out the tasks assigned to you there.{hours}\nThank you — Northwest Bus'
    },
    sbH: { ar: '\nوقت تواجدك في الكراج: من {t1} إلى {t2}.', ur: '\nگیراج میں آپ کی ڈیوٹی کا وقت: {t1} سے {t2} تک۔', en: '\nYour duty time at the garage: {t1} to {t2}.' },
    call: {
      ar: 'السلام عليكم {name}\nمطلوب حضورك إلى *المكتب* في كراج {garage} *حالاً*.\nنرجو عدم التأخير — نورث ويست باص',
      ur: 'السلام علیکم {name}\nآپ کو *فوراً* {garage} گیراج کے *دفتر* میں حاضر ہونے کا کہا جاتا ہے۔\nبراہ کرم تاخیر نہ کریں — نارتھ ویسٹ بس',
      en: 'Hello {name},\nYou are required to come to the *office* at {garage} garage *immediately*.\nPlease do not delay — Northwest Bus'
    },
    hrs: {
      ar: 'السلام عليكم {name}\nوقت دوامك في كراج {garage} يوم {wd} {day}: من الساعة *{t1}* إلى الساعة *{t2}*.\nنرجو الالتزام بالحضور في الوقت المحدد — نورث ويست باص',
      ur: 'السلام علیکم {name}\n{wd} {day} کو {garage} گیراج میں آپ کی ڈیوٹی کا وقت: *{t1}* سے *{t2}* تک۔\nبراہ کرم وقت پر حاضری یقینی بنائیں — نارتھ ویسٹ بس',
      en: 'Hello {name},\nYour duty time at {garage} garage on {wd} {day} is from *{t1}* to *{t2}*.\nPlease make sure to be on time — Northwest Bus'
    }
  };
  /* فتح واتساب بنفس طريقة «إرسال المسار»: الكمبيوتر = تطبيق واتساب مباشرة (أو واتساب ويب لو اختاره في مسار الرحلة)، الجوال = wa.me */
  const MOB = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  function waGo2(ph, text) {
    let how = 'wa'; if (!MOB) { let v = ''; try { v = localStorage.getItem('nwWaHow') || ''; } catch (e) {} how = v === 'web' ? 'web' : 'app'; }
    const t = encodeURIComponent(text || '');
    if (how === 'app') location.href = 'whatsapp://send?phone=' + ph + '&text=' + t;
    else if (how === 'web') window.open('https://web.whatsapp.com/send/?phone=' + ph + '&text=' + t + '&type=phone_number&app_absent=0', 'nwWaWeb');
    else window.open('https://wa.me/' + ph + '?text=' + t, '_blank');
  }
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

  /* آخر رسالة لكل سائق — تظهر تحت الاسم */
  window.msgTag = function (r) {
    const m = MSGLAST[String(r[C.IQ])]; if (!m) return '';
    const k = Object.keys(KIND).find(x => KIND[x] === m.kind);
    const dm = x => { x = String(x || ''); return /^\d{4}-\d{2}-\d{2}/.test(x) ? x.slice(8, 10) + '/' + x.slice(5, 7) : ''; };
    const f = dm(m.from), t = dm(m.to), per = f ? (t && t !== f ? f + '–' + t : f) : '';
    const what = [per, m.hours ? '<span dir="ltr" style="unicode-bidi:isolate">' + E(m.hours) + '</span>' : ''].filter(Boolean).join(' · ');
    const sent = dm(m.at) + ' ' + String(m.at).slice(11, 16);
    return `<small style="display:block;color:#7c3aed" title="${E(m.by || '')}">✉️ ${E(k ? T2(KIND[k], KIND_EN[k]) : m.kind)}${what ? ': <b>' + what + '</b>' : ''}</small>` +
      `<small style="display:block;color:var(--nw-muted,#94a3b8);font-size:11px">${T2('أُرسلت', 'Sent')} ${E(sent)}${m.by ? ' · ' + E(m.by) : ''}</small>`;
  };
  async function loadLog() {
    try {
      const j = await NWAuth.call('drvMsgList', { from: addD($('fDate').value || today(), -60) });
      if (!j || !j.ok) return;
      const L = {}; (j.items || []).forEach(x => { const q = String(x.iqama); if (!L[q] || x.at > L[q].at) L[q] = x; });
      window.MSGLAST = L; if (typeof renderList === 'function') renderList();
    } catch (e) {}
  }
  window.msgLoadLog = loadLog;
  window.msgOpen = iq => open(iq == null ? '' : iq);   // من القائمة الجانبية (drivers.html#msg): نافذة فاضية + بحث

  /* النافذة */
  function open(only) {
    const rows = only === '' ? [] : only ? D.filter(r => String(r[C.IQ]) === String(only)) : (window.NW_ROWS || []).slice();
    if (!rows.length && only !== '') return alert(T2('ما فيه سائقين في القائمة — غيّر الفلاتر أول', 'No drivers in the list — change the filters first'));
    const d0 = $('fDate').value || today();
    // البداية الافتراضية: لسائق واحد على الاستعداد = بداية استعداده من الروستر، وإلا التاريخ المختار — والنهاية بعد 6 أيام
    const one = only && rows[0] ? String(rows[0][C.IQ]) : '', s0 = one && typeof SINCE !== 'undefined' && SINCE[one] && SINCE[one] <= d0 && typeof isStandby === 'function' && isStandby(rows[0]) ? SINCE[one] : d0;
    const ov = document.createElement('div'); ov.className = 'msov';
    ov.innerHTML = `<div class="msbox">
      <div class="mshd"><h3>✉️ ${T2('إشعارات السائقين', 'Driver messages')} <small>(${rows.length})</small></h3><button class="btn light" data-x>→ ${T2('رجوع لإدارة السائقين', 'Back to drivers')}</button></div>
      <div class="msgrid">
        <label>${T2('نوع الرسالة', 'Message type')}<select id="msK"><option value="sb">🟣 ${T2('إشعار استعداد', 'Standby notice')}</option><option value="hrs">🕒 ${T2('وقت الدوام في الكراج', 'Garage duty time')}</option><option value="call">📣 ${T2('استدعاء للمكتب', 'Summons to office')}</option><option value="free">✍️ ${T2('رسالة حرة', 'Free message')}</option></select></label>
        <label data-k="sb">${T2('من تاريخ', 'From')}<input type="date" id="msF" value="${s0}"></label>
        <label data-k="sb">${T2('إلى تاريخ', 'To')}<input type="date" id="msT" value="${addD(s0, 5)}"></label>
        <label data-k="sb">${T2('المدة', 'Duration')}<span id="msDur" class="msdur"></span></label>
        <label data-k="hrs">${T2('التاريخ', 'Date')}<input type="date" id="msD" value="${d0}"></label>
        <label data-k="sb hrs">${T2('الدوام من', 'Duty from')}<input type="time" id="msT1" value="08:00"></label>
        <label data-k="sb hrs">${T2('الدوام إلى', 'Duty to')}<input type="time" id="msT2" value="16:00"></label>
        <label data-k="sb" class="mschk"><input type="checkbox" id="msHon" checked> ${T2('أضف وقت الدوام للرسالة', 'Include duty time')}</label>
        <label data-k="free" style="grid-column:1/-1">${T2('نص الرسالة — تقدر تستخدم {name} و {garage}', 'Text — you can use {name} and {garage}')}<textarea id="msTx" rows="4"></textarea></label>
      </div>
      <div class="mstb"><label class="mschk"><input type="checkbox" id="msAll" checked> ${T2('تحديد الكل', 'Select all')}</label><span id="msCnt"></span></div>
      <div class="mslist" id="msList"></div><datalist id="msDl">${D.filter(r => r[C.ST] === 'operation' || r[C.ST] === 'Not Returned').map(r => `<option value="${E(r[C.NAME])} — ${E(r[C.IQ])}">`).join('')}</datalist>
      <div class="msft">${T2('اضغط «إرسال» جنب كل سائق — ينفتح واتساب والرسالة جاهزة، وتنسجل في السجل.', 'Tap «Send» next to each driver — WhatsApp opens with the message ready, and it is logged.')}</div>
    </div>`;
    document.body.appendChild(ov);
    const q = s => ov.querySelector(s), SEL = new Set(rows.map(r => String(r[C.IQ]))), LG = {}, DONE = {}, NM = {};   // NM: اسم معدّل يدوي للرسالة
    rows.forEach(r => { LG[r[C.IQ]] = langOf(r[C.NAT]); });
    // صفحة كاملة: زر الرجوع في الجوال/المتصفح يقفلها
    document.body.classList.add('ms-open'); try { history.pushState({ ms: 1 }, '', '#messages'); } catch (e) {}
    const shut = () => { ov.remove(); document.body.classList.remove('ms-open'); window.removeEventListener('popstate', onPop); };
    const onPop = () => shut(); window.addEventListener('popstate', onPop);
    const close = () => { if (history.state && history.state.ms) history.back(); else shut(); };
    q('[data-x]').onclick = close;

    const vars = r => {
      const iq = String(r[C.IQ]), k = q('#msK').value, lg = LG[iq], g = (typeof curDep === 'function' ? curDep(r) : r[C.DEP]) || r[C.DEP] || '';
      const t1 = q('#msT1').value, t2 = q('#msT2').value;
      let from = q('#msF').value || d0, to = q('#msT').value || from; if (to < from) to = from;
      const days = Math.round((new Date(to + 'T12:00:00') - new Date(from + 'T12:00:00')) / 864e5) + 1;
      const dd = q('#msD').value || d0, v = { name: NM[iq] != null ? NM[iq] : r[C.NAME], days, from: dmy(from), to: dmy(to), garage: GAR[lg](g), t1, t2, hours: '', day: dmy(dd), wd: WD[lg][new Date(dd + 'T12:00:00').getDay()] };
      if (k === 'hrs') { from = dd; to = dd; }
      if (k === 'sb' && q('#msHon').checked && t1 && t2) v.hours = fill(TPL.sbH[lg], v);
      return { v, from, to, g, lg, k };
    };
    const textOf = r => { const x = vars(r); if (x.k === 'free') return fill(q('#msTx').value || '', x.v); return fill(TPL[x.k][x.lg], x.v); };
    const phone = r => { let d = String(r[C.WA] || r[C.MOB] || '').replace(/\D/g, '').replace(/^00/, ''); if (/^05\d{8}$/.test(d)) d = d.slice(1); if (/^5\d{8}$/.test(d)) d = '966' + d; return d.length >= 9 ? d : ''; };

    const draw = () => {
      const k = q('#msK').value, f = q('#msF').value, t = q('#msT').value, nd = f && t && t >= f ? Math.round((new Date(t + 'T12:00:00') - new Date(f + 'T12:00:00')) / 864e5) + 1 : 0;
      q('#msDur').textContent = nd ? T2(nd === 1 ? 'يوم واحد' : nd === 2 ? 'يومين' : nd + ' أيام', nd + (nd === 1 ? ' day' : ' days')) : T2('حدد التاريخ', 'Pick dates');
      ov.querySelectorAll('[data-k]').forEach(el => { el.style.display = el.dataset.k.split(' ').includes(k) ? '' : 'none'; });
      q('#msCnt').textContent = T2(`المحدد: ${SEL.size} من ${rows.length}`, `Selected: ${SEL.size} of ${rows.length}`) + (Object.keys(DONE).length ? ' · ✓ ' + Object.keys(DONE).length : '');
      ov.querySelector('.mshd small').textContent = '(' + rows.length + ')';
      if (!rows.length) { q('#msList').innerHTML = `<div class="msrow"><span></span><div class="msnm"><input class="msname" list="msDl" data-n="" autocomplete="off" placeholder="🔎 ${T2('حدد السائق — ابحث بالاسم أو رقم الإقامة', 'Pick the driver — search name or iqama')}" style="width:min(420px,100%)"></div><span></span></div>`; setTimeout(() => { const i = q('.msname'); if (i) i.focus(); }, 50); return; }
      q('#msList').innerHTML = rows.map(r => {
        const iq = String(r[C.IQ]), on = SEL.has(iq), ph = phone(r), lg = LG[iq], m = MSGLAST[iq];
        const sb = typeof isStandby === 'function' && isStandby(r) ? `<span class="mstag">🟣 ${T2('استعداد', 'Standby')}${typeof SINCE !== 'undefined' && SINCE[iq] ? ' ' + T2('من', 'since') + ' ' + E(SINCE[iq].slice(8) + '/' + SINCE[iq].slice(5, 7)) : ''}</span>` : '';
        return `<div class="msrow${on ? '' : ' off'}${DONE[iq] ? ' done' : ''}">
          <label class="mschk"><input type="checkbox" data-s="${E(iq)}"${on ? ' checked' : ''}></label>
          <div class="msnm"><input class="msname" list="msDl" data-n="${E(iq)}" value="${E(NM[iq] != null ? NM[iq] : r[C.NAME])}" placeholder="🔎 ${T2('ابحث بالاسم أو رقم الإقامة', 'Search name or iqama')}" title="${T2('ابحث واختر سائق ثاني، أو عدّل الاسم اللي يظهر في الرسالة', 'Search to pick another driver, or edit the name in the message')}" autocomplete="off"> ${sb}<small>${E(iq)} · ${ph ? '💬 ' + E(ph) : '<span style="color:#dc2626">' + T2('ما له رقم', 'No number') + '</span>'}${m ? ' · ✉️ ' + E(m.kind) + ' ' + E(String(m.at).slice(5, 10)) : ''}</small>
            ${on ? `<pre class="mspv" data-pv="${E(iq)}">${E(textOf(r))}</pre>` : ''}</div>
          <div class="msact"><select data-l="${E(iq)}" title="${T2('لغة الرسالة', 'Message language')}"><option value="ur"${lg === 'ur' ? ' selected' : ''}>اردو</option><option value="ar"${lg === 'ar' ? ' selected' : ''}>عربي</option><option value="en"${lg === 'en' ? ' selected' : ''}>English</option></select>
            ${on && ph ? `<button class="btn" data-go="${E(iq)}" style="background:${DONE[iq] ? '#16a34a' : '#25d366'}">${DONE[iq] ? '✓ ' + T2('انرسل', 'Sent') : '📲 ' + T2('إرسال', 'Send')}</button>` : ''}</div></div>`;
      }).join('');
    };
    q('.msgrid').addEventListener('input', draw); q('.msgrid').addEventListener('change', draw);
    q('#msAll').onchange = e => { SEL.clear(); if (e.target.checked) rows.forEach(r => SEL.add(String(r[C.IQ]))); draw(); };
    // تعديل الاسم: نحدّث المعاينة بس (بدون إعادة رسم عشان ما يضيع المؤشر)
    q('#msList').addEventListener('input', e => { const n = e.target.closest('[data-n]'); if (!n) return;
      // اختيار من قائمة البحث «الاسم — الإقامة»: نبدّل السائق في هالسطر
      const m = String(n.value).match(/—\s*(\d{6,})\s*$/), nr = m && D.find(x => String(x[C.IQ]) === m[1]);
      if (nr && !n.dataset.n) { const k2 = String(nr[C.IQ]); rows.push(nr); SEL.add(k2); LG[k2] = langOf(nr[C.NAT]); draw(); return; }   // صفحة فاضية: أول اختيار
      if (nr) { const i = rows.findIndex(x => String(x[C.IQ]) === n.dataset.n); if (i > -1 && !rows.some(x => String(x[C.IQ]) === m[1])) {
        SEL.delete(n.dataset.n); delete NM[n.dataset.n]; rows[i] = nr; const k2 = String(nr[C.IQ]); SEL.add(k2); LG[k2] = langOf(nr[C.NAT]); } draw(); return; }
      if (!n.dataset.n) return; NM[n.dataset.n] = n.value;
      const r = rows.find(x => String(x[C.IQ]) === n.dataset.n), pv = q(`[data-pv="${n.dataset.n}"]`); if (r && pv) pv.textContent = textOf(r); });
    q('#msList').addEventListener('change', e => {
      const s = e.target.closest('[data-s]'); if (s) { if (s.checked) SEL.add(s.dataset.s); else SEL.delete(s.dataset.s); draw(); return; }
      const l = e.target.closest('[data-l]'); if (l) { LG[l.dataset.l] = l.value; draw(); }
    });
    q('#msList').addEventListener('click', async e => {
      const b = e.target.closest('[data-go]'); if (!b) return;
      const iq = b.dataset.go, r = rows.find(x => String(x[C.IQ]) === iq); if (!r) return;
      const k = q('#msK').value;
      if (k === 'free' && !q('#msTx').value.trim()) return alert(T2('اكتب نص الرسالة', 'Write the message text'));
      if (k === 'hrs' && (!q('#msT1').value || !q('#msT2').value || !q('#msD').value)) return alert(T2('حدد التاريخ ووقت الدوام', 'Set the date and duty time'));
      if (k === 'sb' && (!q('#msF').value || !q('#msT').value || q('#msT').value < q('#msF').value)) return alert(T2('حدد الفترة من – إلى صح', 'Pick a valid date range'));
      const text = textOf(r), x = vars(r), ph = phone(r);
      waGo2(ph, text);
      DONE[iq] = 1; draw();
      try {
        const j = await NWAuth.call('drvMsgLog', { iqama: iq, name: r[C.NAME], kind: KIND[k], from: k === 'sb' || k === 'hrs' ? x.from : '', to: k === 'sb' || k === 'hrs' ? x.to : '', hours: ((k === 'sb' && q('#msHon').checked) || k === 'hrs') ? q('#msT1').value + '–' + q('#msT2').value : '', garage: x.g, lang: x.lg, text });
        if (j && j.ok) { MSGLAST[iq] = { at: j.at, iqama: iq, kind: KIND[k], by: '' }; if (typeof renderList === 'function') renderList(); }
        else if (j && j.error && j.error !== 'AUTH') console.warn('drvMsgLog', j.error);
      } catch (err) {}
    });
    draw();
  }

  function init() {
    const bar = $('bExport'); if (!bar || $('bMsg')) return;
    const b = document.createElement('button'); b.className = 'btn light'; b.id = 'bMsg'; b.textContent = '✉️ ' + T2('رسالة للسائقين', 'Message drivers');
    b.title = T2('رسالة واتساب جاهزة للسائقين المعروضين (حسب الفلاتر): إشعار استعداد، وقت الدوام، أو رسالة حرة', 'Ready WhatsApp message to the listed drivers');
    bar.parentNode.insertBefore(b, bar); b.onclick = () => open();
    // زر ✉️ قدام كل سائق في القائمة: نفس النافذة لهالسائق بس
    $('list').addEventListener('click', e => { const m = e.target.closest('[data-msg]'); if (m) { e.preventDefault(); e.stopPropagation(); open(m.dataset.msg); } }, true);
    const st = document.createElement('style');
    st.textContent = `.msov{position:fixed;inset:0;z-index:99990;background:var(--nw-bg,#eef2f8);overflow:auto}
      html[data-theme="dark"] .msov{background:#0b1220}
      .msbox{color:var(--ink,#0f172a);max-width:1100px;margin:0 auto;padding:0 16px 30px;min-height:100%;box-sizing:border-box}
      html[data-theme="dark"] .msbox{color:#e6ecf7}
      .mshd{position:sticky;top:0;z-index:2;padding:14px 0;background:inherit;background:var(--nw-bg,#eef2f8);border-bottom:1px solid var(--line,#e2e8f0);margin-bottom:14px!important}
      html[data-theme="dark"] .mshd{background:#0b1220;border-color:#24304a}
      body.ms-open{overflow:hidden}
      .mshd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}.mshd h3{margin:0}.mshd small{color:var(--muted)}
      .msgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-bottom:10px}
      .msgrid label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700}
      .msgrid input,.msgrid select,.msgrid textarea{font:inherit;font-weight:500;padding:7px 9px;border-radius:9px;border:1px solid var(--line,#cbd5e1);background:var(--card,#fff);color:inherit}
      html[data-theme="dark"] .msgrid input,html[data-theme="dark"] .msgrid select,html[data-theme="dark"] .msgrid textarea,html[data-theme="dark"] .msact select{background:#1b2436;border-color:#3a4760;color:#e6ecf7;color-scheme:dark}
      .mschk{flex-direction:row!important;align-items:center;gap:6px!important;cursor:pointer}
      .mstb{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid var(--line,#e2e8f0);font-size:13px;font-weight:700}
      .mslist{display:flex;flex-direction:column;gap:8px}
      .msrow{background:var(--nw-card,#fff)}html[data-theme="dark"] .msrow{background:#141c2e}
      .msrow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:start;padding:10px;border:1px solid var(--line,#e2e8f0);border-radius:12px}
      .msrow.off{opacity:.55}.msrow.done{border-color:#16a34a}
      .msname{font:inherit;font-weight:800;font-size:15px;padding:4px 8px;border-radius:8px;border:1px dashed var(--line,#cbd5e1);background:transparent;color:inherit;min-width:0;width:min(320px,100%)}
      .msname:focus{border-style:solid;border-color:#25d366;outline:0}
      .msnm small{display:block;color:var(--muted,#64748b);margin-top:2px}
      .mstag{font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:#ede9fe;color:#5b21b6}
      .mspv{white-space:pre-wrap;font:13px/1.6 inherit;font-family:inherit;margin:8px 0 0;padding:8px 10px;border-radius:9px;background:var(--soft,#f1f5f9);unicode-bidi:plaintext;text-align:start}
      html[data-theme="dark"] .mspv{background:#1b2436}
      .msact{display:flex;flex-direction:column;gap:6px;align-items:stretch}.msact select{font:inherit;font-size:12px;padding:4px 6px;border-radius:8px;border:1px solid var(--line,#cbd5e1)}
      .msact .btn{color:#fff;border:0;white-space:nowrap}
      .msdur{padding:8px 10px;border-radius:9px;background:#ede9fe;color:#5b21b6;font-weight:800;text-align:center}
      html[data-theme="dark"] .msdur{background:rgba(139,92,246,.2);color:#c4b5fd}
      .msadd input{width:100%;box-sizing:border-box;font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--line,#cbd5e1);background:var(--card,#fff);color:inherit;margin-bottom:6px}
      html[data-theme="dark"] .msadd input{background:#1b2436;border-color:#3a4760;color:#e6ecf7}
      .msempty{padding:24px;text-align:center;color:var(--muted,#64748b);font-weight:700}
      .msft{margin-top:10px;font-size:12px;color:var(--muted,#64748b)}
      @media (max-width:640px){.msrow{grid-template-columns:auto minmax(0,1fr)}.msact{grid-column:1/-1;flex-direction:row}}`;
    document.head.appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
