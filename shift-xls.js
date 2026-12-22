/* إصدار «ورديات الموظفين حسب البصمة» Excel من برنامج التقارير (للموارد البشرية)
   الوردية تنحسب من وقت بصمة الدخول على تعريف الورديات الحالي لكراج الموظف (الأقرب لبداية الوردية) */
(function () {
  const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const PAL = ['DBEAFE', 'DCFCE7', 'FEF3C7', 'E0E7FF', 'F3E8FF', 'FCE7F3', 'CCFBF1', 'FEE2E2', 'FFEDD5', 'E2E8F0', 'D1FAE5', 'FEF9C3'];
  const GORD = ['الرياض', 'الشميسي', 'المدينة', 'تبوك', 'حائل', 'جازان', 'خميس مشيط', 'البشائر', 'بريدة'];
  const hm = t => { const m = /(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const fmt = m => String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0') + ':' + String(((m % 60) + 60) % 60).padStart(2, '0');
  const cd = (a, b) => Math.min(((a - b) % 1440 + 1440) % 1440, ((b - a) % 1440 + 1440) % 1440);
  const isTest = s => /^test$/i.test(String(s[1] || '').trim()) || /^12345/.test(String(s[0]));
  const loadLib = () => window.ExcelJS ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

  window.shiftXls = async function (from, to) {
    const [j] = await Promise.all([NWAuth.call('rptGet', { kind: 'shifts', from, to }), loadLib()]);
    if (!j || !j.ok) throw new Error((j && (j.msg || j.error)) || 'NET');
    const SH = j.shifts.map((s, i) => ({ name: s[0], start: s[1], end: s[2], g: s[3] || [], sup: !!s[4], d: s[6] || [], open: !!s[7], i }));
    const SHD = {}; SH.forEach(s => SHD[s.name] = s);
    const FILL = {}; SH.forEach((s, i) => FILL[s.name] = PAL[i % PAL.length]);
    const staff = {}; j.staff.forEach(s => { if (!isTest(s)) staff[s[0]] = { e: s[0], name: s[1], role: s[2], g: s[3] || '', shs: s[4] || [] }; });
    // تجميع البصمات: موظف + تاريخ وردية + اسم الوردية المحفوظ (دخول أول · خروج آخر)
    const G = {};
    j.recs.forEach(r => { const [u, sd, ty, at, sn] = r; if (!staff[u]) return; const k = u + '|' + sd + '|' + sn, o = G[k] = G[k] || { u, sd, sn, tin: null, tout: null };
      if (ty === 'i') { if (!o.tin || at < o.tin) o.tin = at; } else if (!o.tout || at > o.tout) o.tout = at; });
    const assign = (p, x) => {
      const gen = SH.filter(s => !s.g.length).length ? SH.filter(s => !s.g.length) : SH.filter(s => !s.sup && s.g.length >= 4);   // بدون كراج: الورديات العامة (A/B/C)
      const cand = (p.shs.length ? p.shs.map(n => SHD[n]) : gen).filter(Boolean);
      const L0 = cand.length ? cand : SH, dw = new Date(x.sd + 'T12:00:00Z').getUTCDay();
      const L = L0.filter(s => !s.d.length || s.d.includes(dw)).length ? L0.filter(s => !s.d.length || s.d.includes(dw)) : L0;   // ورديات هذا اليوم بس (مثل الفترتين الخميس–السبت)
      let t = x.tin ? hm(x.tin.slice(11)) : null;
      if (t == null) { if (L.some(s => s.name === x.sn)) return x.sn; if (x.tout) t = hm(x.tout.slice(11)) - 480; else return x.sn || L[0].name; }
      return L.slice().sort((a, b) => cd(t, hm(a.start)) - cd(t, hm(b.start)) || a.sup - b.sup)[0].name;
    };
    const per = {}; Object.values(G).forEach(x => { x.sh = assign(staff[x.u], x); (per[x.u] = per[x.u] || []).push(x); });
    const avg = (ts, anchor) => { const v = ts.filter(Boolean).map(t => hm(t.slice(11))); if (!v.length) return ''; const a = hm(anchor);
      return fmt(Math.round(a + v.reduce((s, x) => s + ((x - a + 720 + 1440) % 1440 - 720), 0) / v.length)); };
    const rows = Object.values(staff).map(p => {
      const rs = per[p.e] || [];
      if (!rs.length) return Object.assign({}, p, { main: '', rs, other: '—', note: 'لا يوجد حضور في الفترة', late: 0, ain: '', aout: '' });
      const c = {}; rs.forEach(x => c[x.sh] = (c[x.sh] || 0) + 1);
      const main = Object.keys(c).sort((a, b) => c[b] - c[a] || SHD[a].i - SHD[b].i)[0], s = SHD[main];
      const mine = rs.filter(x => x.sh === main);
      const other = Object.keys(c).filter(k => k !== main).sort((a, b) => SHD[a].i - SHD[b].i).map(k => `${k} (${SHD[k].start}–${SHD[k].end}) × ${c[k]}`).join('، ') || '—';
      const note = [p.g ? '' : 'بدون كراج مسجّل', s.sup ? 'وردية مساندة' : ''].filter(Boolean).join('، ') || '—';
      const late = rs.filter(x => x.tin && !SHD[x.sh].open && ((hm(x.tin.slice(11)) - hm(SHD[x.sh].start) + 720 + 1440) % 1440 - 720) > 15).length;
      return Object.assign({}, p, { main, rs, other, note, late, ain: avg(mine.map(x => x.tin), s.start), aout: avg(mine.map(x => x.tout), s.end) });
    });
    const gi = g => { const i = GORD.indexOf(g); return i < 0 ? (g ? 50 : 99) : i; };
    rows.sort((a, b) => gi(a.g) - gi(b.g) || (a.main ? SHD[a.main].i : 99) - (b.main ? SHD[b.main].i : 99) || a.name.localeCompare(b.name));
    // الأيام
    const DAYS = []; for (let d = new Date(from + 'T12:00:00Z'); d <= new Date(to + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) DAYS.push(d.toISOString().slice(0, 10));
    const dmy = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), period = dmy(from) + ' إلى ' + dmy(to);

    const wb = new ExcelJS.Workbook(); wb.calcProperties.fullCalcOnLoad = true;
    const F = { name: 'Arial', size: 11 }, HF = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    const bd = { style: 'thin', color: { argb: 'FFCBD5E1' } }, BD = { top: bd, left: bd, bottom: bd, right: bd };
    const AL = { horizontal: 'center', vertical: 'middle', wrapText: true };
    const fill = c => c ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } } : undefined;
    const mk = (name, frozen) => wb.addWorksheet(name, { views: [{ rightToLeft: true, state: 'frozen', xSplit: frozen[0], ySplit: frozen[1] }] });
    const head = (ws, r, vals) => vals.forEach((v, i) => { const c = ws.getCell(r, i + 1); c.value = v; c.font = HF; c.alignment = AL; c.border = BD; c.fill = fill('1F3F7A'); });
    const put = (ws, r, ci, v, o = {}) => { const c = ws.getCell(r, ci); c.value = v; c.font = Object.assign({}, F, o.bold ? { bold: true } : {}); c.alignment = AL; c.border = BD; if (o.fmt) c.numFmt = o.fmt; if (o.fill) c.fill = fill(o.fill); return c; };
    const col = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

    const ws1 = mk('ورديات الموظفين', [3, 3]), ws2 = mk('حسب اليوم', [6, 3]), ws3 = wb.addWorksheet('تعريف الورديات', { views: [{ rightToLeft: true }] }), ws4 = mk('سجل البصمات', [3, 1]);
    // حسب اليوم
    ws2.getCell(1, 1).value = 'الوردية حسب اليوم (حسب وقت بصمة الدخول وتعريف الورديات الحالي؛ فارغ = لا يوجد حضور) — ' + period; ws2.getCell(1, 1).font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FF1F3F7A' } };
    head(ws2, 3, ['م', 'الاسم', 'الرقم الوظيفي', 'الكراج', 'الوردية الغالبة', 'أيام الحضور'].concat(DAYS.map(d => d.slice(8, 10) + '/' + d.slice(5, 7) + '\n' + WD[new Date(d + 'T12:00:00Z').getUTCDay()])));
    const D0 = 7, D1 = 6 + DAYS.length;
    rows.forEach((r, i) => { const rr = 4 + i; r.row2 = rr;
      put(ws2, rr, 1, i + 1); put(ws2, rr, 2, r.name); put(ws2, rr, 3, /^\d+$/.test(r.e) ? +r.e : r.e); put(ws2, rr, 4, r.g || 'غير محدد'); put(ws2, rr, 5, r.main || '—', { bold: true, fill: FILL[r.main] });
      put(ws2, rr, 6, { formula: `COUNTA(${col(D0)}${rr}:${col(D1)}${rr})` });
      const byd = {}; r.rs.forEach(x => (byd[x.sd] = byd[x.sd] || new Set()).add(x.sh));
      DAYS.forEach((d, k) => { const v = byd[d] ? [...byd[d]].sort((a, b) => SHD[a].i - SHD[b].i).join('/') : null; put(ws2, rr, D0 + k, v, { fill: v && FILL[v] }); }); });
    ws2.columns.forEach((c, i) => c.width = [5, 26, 13, 13, 11, 11][i] || 9); ws2.getRow(3).height = 34;
    // الملخص
    ws1.getCell(1, 1).value = 'ورديات موظفي التشغيل حسب إثبات الدوام (البصمة) — الفترة ' + period; ws1.getCell(1, 1).font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FF1F3F7A' } };
    ws1.getCell(2, 1).value = 'الوردية الغالبة = أكثر وردية حضر فيها الموظف، محسوبة من وقت بصمة الدخول على تعريف الورديات الحالي لكراجه.'; ws1.getCell(2, 1).font = { name: 'Arial', size: 10, italic: true, color: { argb: 'FF64748B' } };
    head(ws1, 3, ['م', 'الاسم', 'الرقم الوظيفي', 'الصلاحية', 'الكراج', 'الوردية الغالبة', 'وقت الوردية', 'أيام الحضور', 'متوسط الدخول الفعلي', 'متوسط الخروج الفعلي', 'مرات التأخير (أكثر من 15 د)', 'ورديات أخرى (عدد الأيام)', 'ملاحظة']);
    rows.forEach((r, i) => { const rr = 4 + i, s = SHD[r.main];
      put(ws1, rr, 1, i + 1); put(ws1, rr, 2, r.name); put(ws1, rr, 3, /^\d+$/.test(r.e) ? +r.e : r.e); put(ws1, rr, 4, r.role); put(ws1, rr, 5, r.g || 'غير محدد');
      put(ws1, rr, 6, r.main || '—', { bold: true, fill: FILL[r.main] }); put(ws1, rr, 7, s ? s.start + ' – ' + s.end : '—'); put(ws1, rr, 8, { formula: `'حسب اليوم'!F${r.row2}` });
      put(ws1, rr, 9, r.ain || '—'); put(ws1, rr, 10, r.aout || '—'); put(ws1, rr, 11, r.late); put(ws1, rr, 12, r.other); put(ws1, rr, 13, r.note); });
    ws1.columns.forEach((c, i) => c.width = [5, 26, 13, 10, 13, 12, 15, 11, 14, 14, 14, 30, 22][i] || 12); ws1.getRow(3).height = 34;
    const last1 = 3 + rows.length;
    // تعريف الورديات
    head(ws3, 1, ['الوردية', 'من', 'إلى', 'النوع', 'الكراجات', 'عدد الموظفين (وردية غالبة)']);
    SH.forEach((s, i) => { const rr = 2 + i; put(ws3, rr, 1, s.name, { bold: true, fill: FILL[s.name] }); put(ws3, rr, 2, s.start); put(ws3, rr, 3, s.end); put(ws3, rr, 4, s.sup ? 'مساندة' : 'أساسية');
      put(ws3, rr, 5, s.g.length ? s.g.join('، ') : 'كل الكراجات'); put(ws3, rr, 6, { formula: `COUNTIF('ورديات الموظفين'!$F$4:$F$${last1},A${rr})` }); });
    const tr = 2 + SH.length; put(ws3, tr, 5, 'الإجمالي', { bold: true }); put(ws3, tr, 6, { formula: `SUM(F2:F${tr - 1})` }, { bold: true });
    ws3.columns.forEach((c, i) => c.width = [10, 9, 9, 10, 46, 22][i] || 10);
    // تغطية الكراجات: فراغات الورديات الأساسية خلال الـ24 ساعة
    const gaps = []; [...new Set(Object.values(staff).map(p => p.g).filter(Boolean))].sort((a, b) => gi(a) - gi(b)).forEach(g => {
      const shs = (Object.values(staff).find(p => p.g === g) || {}).shs || [], cov = new Array(1440).fill(0);
      shs.map(n => SHD[n]).filter(s => s && !s.sup).forEach(s => { const a = hm(s.start), b = hm(s.end); for (let m = a; m !== b; m = (m + 1) % 1440) cov[m] = 1; });
      if (!shs.length) { gaps.push(g + ': ما لها ورديات'); return; }
      let st = -1; const out = []; for (let m = 0; m <= 1440; m++) { const z = m < 1440 && !cov[m]; if (z && st < 0) st = m; if (!z && st >= 0) { out.push(fmt(st) + '–' + fmt(m)); st = -1; } }
      if (out.length) gaps.push(g + ': بدون وردية أساسية ' + out.join(' و ')); });
    if (gaps.length) { const c = ws3.getCell(tr + 2, 1); c.value = 'تنبيه — ' + gaps.join(' · '); c.font = { name: 'Arial', size: 10, color: { argb: 'FFB91C1C' } }; }
    // سجل البصمات
    head(ws4, 1, ['الاسم', 'الرقم الوظيفي', 'الكراج', 'اليوم', 'الوردية', 'بداية الوردية', 'نهاية الوردية', 'بصمة الدخول', 'بصمة الخروج', 'ساعات العمل']);
    let k = 2; const asDate = s => s ? new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13), +s.slice(14, 16))) : null;
    rows.forEach(r => r.rs.slice().sort((a, b) => a.sd.localeCompare(b.sd) || SHD[a.sh].i - SHD[b.sh].i).forEach(x => { const s = SHD[x.sh];
      put(ws4, k, 1, r.name); put(ws4, k, 2, /^\d+$/.test(r.e) ? +r.e : r.e); put(ws4, k, 3, r.g || 'غير محدد'); put(ws4, k, 4, asDate(x.sd + ' 00:00'), { fmt: 'dd/mm/yyyy' });
      put(ws4, k, 5, x.sh, { fill: FILL[x.sh] }); put(ws4, k, 6, s.start); put(ws4, k, 7, s.end);
      put(ws4, k, 8, asDate(x.tin), { fmt: 'dd/mm hh:mm' }); put(ws4, k, 9, asDate(x.tout), { fmt: 'dd/mm hh:mm' });
      put(ws4, k, 10, { formula: `IF(AND(H${k}<>"",I${k}<>""),(I${k}-H${k})*24,"")` }, { fmt: '0.0' }); k++; }));
    ws4.columns.forEach((c, i) => c.width = [26, 13, 13, 12, 9, 12, 12, 15, 15, 11][i] || 10);
    ws4.autoFilter = 'A1:J' + Math.max(1, k - 1);

    const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `ورديات_الموظفين_حسب_البصمة_${from}_${to}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return { emps: rows.length, recs: k - 2 };
  };
})();
