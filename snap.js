/* 📊 الصفحة الرئيسية: «وضع التشغيل الحين»
   الأرقام تجي من صفحة إدارة الرحلات نفسها (تنفتح مخفية بـ ?snap=1) — نفس حسابات مركز التحكم CDC والأسطول بالضبط.
   آخر نسخة تنحفظ في الجهاز وتطلع فوراً لين يوصل الجديد، وتتحدث كل دقيقة. */
(function(){
  var $=function(i){return document.getElementById(i)};
  var TRIP='https://op.nwbus.sa/trip/';
  var G_EN={'الشميسي':'Al-Shumaisi','الرياض':'Riyadh','المدينة':'Madinah','تبوك':'Tabuk','حائل':'Hail','خميس مشيط':'Khamis Mushait','جازان':'Jazan','البشائر':'Al-Bashayer','بريدة':'Buraydah','الغربية':'Western'};
  var D=null, FR=null, FR_AT=0, FR_KILL=0, KEY='nwSnap1', started=false;
  function en(){ return document.documentElement.lang==='en'; }
  function T(a,e){ return en()?e:a; }
  function esc(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}); }
  function gName(g){ return en()?(G_EN[g]||g):g; }
  function ic(k){ return window.NWIcon?NWIcon(k,17):''; }
  function vis(sel){ var n=document.querySelector(sel); return !!n&&n.style.display!=='none'; }
  function mins(n){ n=Math.max(0,Math.round(n)); var h=Math.floor(n/60), m=n%60; return en()?(h?h+'h ':'')+m+'m':(h?h+' س ':'')+m+' د'; }
  function ago(t){ var m=Math.round((Date.now()-t)/60000); return m<1?T('الحين','just now'):T('قبل ','')+mins(m)+T('',' ago'); }
  function hm(t){ var d=new Date(t); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  function user(){ var A=window.NWAuth||{}; return String(A.user||A.u||A.name||''); }

  var WHY={hard:['🔧 عطل أو حادث','🔧 Breakdown or accident'],open:['📲 لم يفتح السائق رابط الرحلة',"📲 Driver hasn't opened the trip link"],
    dep:['🚩 لم تُسجَّل مغادرة محطة الانطلاق','🚩 Departure from origin not recorded'],arr:['🏁 تجاوز موعد الوصول المجدول للمحطة النهائية','🏁 Scheduled arrival at final stop exceeded'],
    cap:['🚨 بلاغ من الكابتن','🚨 Captain report'],iss:['⚠️ بلاغ مفتوح','⚠️ Open issue'],mid:['📍 متأخرة عن محطة وسطية','📍 Late at a middle stop'],
    late:['⏱ متأخرة','⏱ Running late'],early:['↩️ غادر قبل الموعد','↩️ Left before schedule']};
  var COV={def:['🔴 عجز','🔴 Shortage','#dc2626'],none:['⚪ لا يوجد احتياطي مطلوب','⚪ No spare needed','#94a3b8'],zero:['🟠 دون احتياطي','🟠 No spare','#ea580c'],part:['🟡 غير مكتمل','🟡 Incomplete','#ca8a04'],ok:['🟢 مكتمل','🟢 Complete','#16a34a']};

  function level(d){
    var c=d.cdc||{}, s=d.sup||{}, f=d.fleet&&!d.fleet.no?d.fleet:null, why=[];
    var shortG=f?f.rows.filter(function(r){return r.cov==='def'}):[], partG=f?f.rows.filter(function(r){return r.cov==='part'||r.cov==='zero'}):[];
    var red=(c.urg||0)>0||(s.nosup||0)>0||shortG.length>0||(f&&f.sur<0);
    if(c.urg) why.push(c.urg+T(' حالة تتطلب تدخلاً فوريًا',' cases requiring immediate action'));
    if(s.nosup) why.push(s.nosup+T(' عطل بدون حافلة إسناد',' breakdowns without a backup bus'));
    shortG.forEach(function(r){ why.push(T('عجز حافلات في ','Bus shortage at ')+gName(r.g)); });
    var yel=!red&&((c.sec||0)>0||(s.open||0)>0||partG.length>0||(d.shift&&d.shift.route>0&&d.shift.to-Date.now()<90*60e3));
    if(c.sec) why.push(c.sec+T(' حالة تتطلب المتابعة',' cases requiring follow-up'));
    if(s.open&&!s.nosup) why.push(s.open+T(' بلاغ إسناد مفتوح',' open backup reports'));
    partG.forEach(function(r){ why.push(T('الاحتياطي غير مكتمل في ','Incomplete spares at ')+gName(r.g)); });
    if(d.shift&&d.shift.route>0&&d.shift.to-Date.now()<90*60e3) why.push(d.shift.route+T(' مسار باقي قبل نهاية الوردية',' routes left before shift end'));
    if(!d.cdc&&!f&&!d.sup) return {k:'n',why:[]};
    return {k:red?'r':yel?'y':'g',why:why};
  }

  function tile(href,c,icon,title,val,unit,lines,vc){
    return '<a class="sk" href="'+href+'" style="--c:'+c+(vc?';--v:'+vc:'')+'"><div class="sk-top"><span class="sk-ic">'+(window.NWIcon?NWIcon(icon,22):'')+'</span><div class="sk-tt"><div class="sk-h">'+esc(title)+'</div><div class="sk-v">'+val+(unit?'<small>'+esc(unit)+'</small>':'')+'</div></div></div><div class="sk-l">'+lines.filter(Boolean).join('<br>')+'</div></a>';
  }
  // 🍩 دائرة حالة الرحلات
  function donut(t){ var P=[[t.wait,'#94a3b8',T('لم تبدأ','Not started')],[t.run,'#3b82f6',T('جارية','Running')],[t.done,'#22c55e',T('مكتملة','Done')]], tot=t.n||0, R=52, C=2*Math.PI*R, off=0;
    var arcs=P.map(function(p){ var f=tot?p[0]/tot:0, a='<circle cx="70" cy="70" r="'+R+'" fill="none" stroke="'+p[1]+'" stroke-width="20" stroke-dasharray="'+(C*f).toFixed(1)+' '+C.toFixed(1)+'" stroke-dashoffset="'+(-off).toFixed(1)+'" transform="rotate(-90 70 70)"/>'; off+=C*f; return f?a:''; }).join('');
    return '<div class="sp sp-d"><h3>'+T('حالة الرحلات','Trip status')+'<a href="'+TRIP+'#ops">'+T('مركز التحكم','Control Center')+' ‹</a></h3><div class="dn"><svg viewBox="0 0 140 140" class="dn-s" role="img" aria-label="'+esc(T('رحلات اليوم ','Trips today ')+tot)+'"><circle cx="70" cy="70" r="'+R+'" fill="none" stroke="var(--nw-line,#e2e8f0)" stroke-width="20"/>'+arcs+'<text x="70" y="70" text-anchor="middle" font-size="30" font-weight="800" fill="currentColor">'+tot+'</text><text x="70" y="92" text-anchor="middle" font-size="12" fill="currentColor" opacity=".65">'+esc(T('رحلة','trips'))+'</text></svg>'+
      '<div class="dn-l">'+P.map(function(p){ return '<div><i style="background:'+p[1]+'"></i><span>'+esc(p[2])+'</span><b>'+p[0]+'</b></div>'; }).join('')+(t.ontime!=null?'<div class="dn-o '+(t.ontime>=90?'g':t.ontime>=75?'y':'r')+'">'+T('نسبة الالتزام بالمواعيد','On-time rate')+' <bdi dir="ltr">'+t.ontime+'%</bdi></div>':'')+'</div></div></div>'; }

  function render(){
    var box=$('snap'); if(!box||!D) return;
    var d=D, L=level(d), hasOps=vis('a.card[data-need="ops"]'), hasFl=vis('a.card[data-need="fleet"]'), hasDrv=vis('a.card[data-tool="drivers"]');
    if(d.err&&!d.trips){ $('snap-bar').className='snap-bar lv-n'; $('snap-bar').innerHTML='<span class="sb-i">⚠️</span><span class="sb-t"><b>'+T('تعذّر تحميل وضع التشغيل','Could not load operations status')+'</b><small>'+esc(d.err)+'</small></span><span class="sb-u"><button type="button" data-snapr>'+T('🔄 إعادة المحاولة','🔄 Retry')+'</button></span>'; return; }
    var ICO={r:'🔴',y:'🟡',g:'🟢',n:'⚪'}, TTL={r:T('التشغيل يتطلب تدخلاً عاجلاً','Operations require urgent action'),y:T('التشغيل يحتاج متابعة','Operations need follow-up'),g:T('التشغيل مستقر','Operations are stable'),n:T('وضع التشغيل','Operations status')};
    var scope=d.gar?gName(d.gar):(d.lim&&d.lim.length?d.lim.map(gName).join(T('، ',', ')):T('كل الكراجات','All depots'));
    var sub=L.why.length?L.why.slice(0,3).join(' · '):(L.k==='g'?T('ما فيه شي يحتاج تدخل الحين','Nothing needs action right now'):'');
    var stale=Date.now()-d.at>3*60e3;
    $('snap-bar').className='snap-bar lv-'+L.k;
    $('snap-bar').innerHTML='<span class="sb-i">'+ICO[L.k]+'</span><span class="sb-t"><b>'+esc(TTL[L.k])+'</b><small>'+esc(sub)+'</small></span>'+
      '<span class="sb-u">'+esc(scope)+'<br>'+(stale?'⚠️ ':'')+T('آخر تحديث ','Updated ')+esc(hm(d.at))+(stale?' ('+esc(ago(d.at))+')':'')+'<br><button type="button" data-snapr>'+T('🔄 تحديث','🔄 Refresh')+'</button></span>';

    var K=[], t=d.trips||{}, c=d.cdc, f=d.fleet&&!d.fleet.no?d.fleet:null, s=d.sup, v=d.drv||{}, sh=d.shift;
    var ops=hasOps&&d.ops;
    // 1) رحلات اليوم
    if(t.done!=null) K.push(tile(TRIP+(ops?'#ops':''),'#0d9488','trip',T('رحلات اليوم',"Today's trips"),t.n,T('رحلة','trips'),[
      T('جارية ','Running ')+'<b>'+t.run+'</b> · '+T('مكتملة ','Done ')+'<b>'+t.done+'</b> · '+T('لم تبدأ ','Not started ')+'<b>'+t.wait+'</b>',
      t.ontime!=null&&!(t.n)?'<span class="'+(t.ontime>=90?'g':t.ontime>=75?'y':'r')+'">'+T('نسبة الالتزام بالمواعيد ','On-time rate ')+'<bdi dir="ltr">'+t.ontime+'%</bdi></span>':'']));
    else if(t.n!=null) K.push(tile(TRIP,'#0d9488','trip',T('رحلات اليوم',"Today's trips"),t.n,T('رحلة','trips'),[T('في ','In ')+'<b>'+t.duties+'</b>'+T(' واجب',' duties')]));
    // 2) مركز التحكم
    if(ops&&c) K.push(tile(TRIP+'#ops',c.urg?'#dc2626':c.sec?'#ca8a04':'#16a34a','ops',T('مركز التحكم CDC','Control Center (CDC)'),c.urg,T('تدخل فوري','immediate'),[
      c.urg?T('مغادرة ','Departure ')+'<b>'+c.dep+'</b> · '+T('وصول ','Arrival ')+'<b>'+c.arr+'</b> · '+T('عطل ','Breakdown ')+'<b>'+c.hard+'</b>':'<span class="g">'+T('ما فيه تدخل فوري','No immediate actions')+'</span>',
      '<span class="'+(c.sec?'y':'')+'">'+T('حالات تتطلب المتابعة ','Follow-up cases ')+c.sec+'</span>'+(c.rev?' · '+T('حالات قيد المراجعة ','Under review ')+c.rev:'')+(c.cap?' · <span class="r">'+T('بلاغات ','Reports ')+c.cap+'</span>':'')],c.urg?'#dc2626':''));
    // 3) الأسطول
    if(hasFl&&f){ var rd=f.tot?Math.round(f.ok/f.tot*100):0; K.push(tile(TRIP+'#fleet',rd>=90?'#16a34a':rd>=80?'#ca8a04':'#dc2626','fleet',T('الأسطول','Fleet'),rd+'%',T('جاهزية','ready'),[
      '<b>'+f.ok+'</b>'+T(' جاهزة · ',' ready · ')+'<b>'+f.stop+'</b>'+T(' غير متاحة',' unavailable'),
      '<span class="'+(f.sur>=0?'g':'r')+'">'+T('صافي الفائض ','Net surplus ')+'<bdi dir="ltr">'+(f.sur>=0?'+':'−')+Math.abs(f.sur)+'</bdi></span>'])); }
    // 4) حافلات الإسناد
    if(s&&s.ok) K.push(tile(TRIP+'#support',s.nosup?'#dc2626':s.open?'#ca8a04':'#16a34a','support',T('حافلات الإسناد','Backup buses'),s.open,T('مفتوح','open'),[
      T('بلاغات اليوم ','Today ')+'<b>'+s.today+'</b>'+(s.resp!=null?' · '+T('متوسط الاستجابة ','Avg response ')+'<b>'+mins(s.resp)+'</b>':''),
      s.nosup?'<span class="r">'+s.nosup+T(' بدون حافلة إسناد',' without a backup bus')+'</span>':(s.open?'':'<span class="g">'+T('لا توجد بلاغات أعطال مفتوحة','No open breakdown reports')+'</span>')],s.nosup?'#dc2626':''));
    // 5) السائقين
    if(v.caps!=null) K.push(tile(hasDrv?'drivers.html':TRIP,'#0369a1','drivers',T('السائقين','Drivers'),v.caps,T('كابتن','captains'),[T('على رحلات اليوم',"on today's trips"),
      (v.nodrv?'<span class="r">'+v.nodrv+T(' واجب بدون كابتن',' duties without a captain')+'</span>':'<span class="g">'+T('جميع المهام التشغيلية مغطاة بالسائقين','All operational duties are covered by drivers')+'</span>'),
      T('تبديلات ','Swaps ')+'<b>'+v.subs+'</b> · '+T('ملغاة ','Cancelled ')+'<b>'+v.canc+'</b>']));
    // 6) الوردية
    if(sh){ var left=(sh.to-Date.now())/60000; K.push(tile(TRIP,'#d97706','shift',T('الوردية ','Shift ')+sh.name,(sh.route+sh.bus)||'✓',(sh.route+sh.bus)?T('مهمة باقية','tasks left'):T('مهام الوردية مكتملة','shift tasks done'),[
      T('مسارات للإرسال ','Routes to send ')+'<b>'+sh.route+'</b> · '+T('باصات وجداول ','Buses & sheets ')+'<b>'+sh.bus+'</b>',
      T('المسارات اليوم ','Routes today ')+'<b>'+v.sent+'/'+v.of+'</b> · '+(left>0?T('باقي ','')+mins(left)+T('',' left'):'')])); }
    $('snap-k').innerHTML=K.join('');

    // الحالات اللي تتطلب تدخلاً: رقم الرحلة · المشكلة · الكراج · المدة
    var A=[];
    (d.alerts||[]).forEach(function(x){ var w=WHY[x.k]||['','']; A.push({c:x.lv==='u'?'#dc2626':'#ca8a04',h:TRIP+'#ops',id:x.trip,p:en()?w[1]:w[0],g:(x.g?gName(x.g):'')+(x.y?T(' · من أمس',' · yesterday'):''),dur:x.v?mins(x.v):''}); });
    if(s&&s.ok) (s.items||[]).filter(function(x){return !x.sup}).forEach(function(x){ A.push({c:'#dc2626',h:TRIP+'#support',id:T('حافلة ','Bus ')+x.bus,p:T('🛠 عطل بدون حافلة إسناد','🛠 Breakdown without backup bus'),g:x.g?gName(x.g):'',dur:x.at?mins((Date.now()-Date.parse(String(x.at).replace(' ','T')))/60000):''}); });
    if(hasFl&&f) f.rows.filter(function(r){return r.cov==='def'}).forEach(function(r){ A.push({c:'#dc2626',h:TRIP+'#fleet',id:T('الأسطول','Fleet'),p:T('🚌 عجز ','🚌 Short by ')+(-r.sp)+T(' حافلة',' buses'),g:gName(r.g),dur:''}); });
    if(hasFl&&f) f.rows.filter(function(r){return r.cov==='part'||r.cov==='zero'}).forEach(function(r){ A.push({c:'#ca8a04',h:TRIP+'#fleet',id:T('الأسطول','Fleet'),p:T('🟡 الاحتياطي ','🟡 Spare ')+Math.max(0,r.sp)+T(' من ',' of ')+r.res,g:gName(r.g),dur:''}); });
    if(sh&&sh.route) A.push({c:sh.to-Date.now()<90*60e3?'#dc2626':'#ca8a04',h:TRIP,id:T('الوردية ','Shift ')+sh.name,p:sh.route+T(' مسار باقي للإرسال',' routes left to send'),g:'',dur:sh.to>Date.now()?T('باقي ','')+mins((sh.to-Date.now())/60000)+T('',' left'):''});
    A.sort(function(a,b){ return (a.c==='#dc2626'?0:1)-(b.c==='#dc2626'?0:1); });
    var AH='<div class="sp sp-a"><h3><span>⚠️ '+T('الحالات التي تتطلب تدخلاً فوريًا','Cases requiring immediate action')+'</span>'+(A.length>6?'<a href="'+TRIP+(ops?'#ops':'')+'">'+T('عرض جميع الحالات','View all cases')+' ('+A.length+') ‹</a>':'')+'</h3>'+
      (A.length?'<table class="at"><thead><tr><th>'+T('الرحلة','Trip')+'</th><th>'+T('المشكلة','Issue')+'</th><th>'+T('الكراج','Depot')+'</th><th>'+T('المدة','For')+'</th></tr></thead><tbody>'+
        A.slice(0,6).map(function(x){ return '<tr data-href="'+x.h+'" tabindex="0" style="--c:'+x.c+'"><td><i class="dot"></i><b dir="ltr">'+esc(x.id)+'</b></td><td>'+esc(x.p)+'</td><td>'+esc(x.g||'—')+'</td><td>'+esc(x.dur||'—')+'</td></tr>'; }).join('')+'</tbody></table>'
       :'<div class="al-ok">✅ '+T('لا توجد حالات تتطلب تدخلاً فوريًا','No cases require immediate action')+'</div>')+'</div>';
    var DH=(t.done!=null&&t.n)?donut(t):'';

    // الحالة التشغيلية للكراجات: الرحلات · التدخل · الجاهز · المطلوب · الاحتياطي · صافي الفائض
    var G={}; (d.gars||[]).forEach(function(r){ G[r.g]={g:r.g,n:r.n,done:r.done,u:r.urg,s:r.sec}; });
    if(hasFl&&f) f.rows.forEach(function(r){ var o=G[r.g]||(G[r.g]={g:r.g}); o.cov=r.cov; o.ok=r.ok; o.out=r.out; o.dn=r.dn; o.res=r.res; o.diff=r.diff; });
    var GL=Object.keys(G).map(function(k){return G[k]}).filter(function(o){ return o.g&&o.g!=='—'&&(o.n||o.ok||o.dn); }).sort(function(a,b){ return (b.dn||b.n||0)-(a.dn||a.n||0); });
    if(d.gar) GL=GL.filter(function(o){ return o.g===d.gar; });
    var GH='', FL=hasFl&&f, TR=!!d.gars;
    if(GL.length&&(GL.length>1||FL)){
      var col=function(o){ return (o.u||o.cov==='def')?'#dc2626':(o.s||o.cov==='part'||o.cov==='zero')?'#ca8a04':'#16a34a'; };
      var pill=function(v){ if(v==null) return '—'; var k=v>0?'p':v<0?'m':'z'; return '<span class="np '+k+'" dir="ltr">'+(v>0?'+':v<0?'−':'')+Math.abs(v)+'</span>'; };
      GH='<div class="sp sp-g"><h3><span>🏢 '+T('الحالة التشغيلية للكراجات','Depot operational status')+'</span>'+(FL?'<a href="'+TRIP+'#fleet">'+T('التوازن التشغيلي','Fleet balance')+' ‹</a>':'')+'</h3><div class="gtw"><table class="gt"><thead><tr><th>'+T('الكراج','Depot')+'</th>'+
        (TR?'<th>'+T('الرحلات المكتملة','Trips done')+'</th>':'')+(FL?'<th>'+T('الجاهز','Ready')+'</th><th>'+T('غير جاهز','Not ready')+'</th><th>'+T('المطلوب','Required')+'</th><th>'+T('الاحتياطي المطلوب','Spare required')+'</th><th>'+T('صافي الفائض','Net surplus')+'</th>':'')+'</tr></thead><tbody>'+
        GL.map(function(o){ return '<tr><td><span class="dot" style="--c:'+col(o)+'"></span>'+esc(gName(o.g))+'</td>'+
          (TR?'<td>'+(o.n?'<b>'+(o.done||0)+'</b>'+T(' من ',' of ')+o.n:'—')+'</td>':'')+
          (FL?'<td>'+(o.ok!=null?o.ok:'—')+'</td><td>'+(o.out?'<b class="cu">'+o.out+'</b>':'<span class="c0">'+(o.out===0?0:'—')+'</span>')+'</td><td>'+(o.dn!=null?o.dn:'—')+'</td><td>'+(o.res==null?(o.ok!=null?'<b>'+Math.max(0,o.ok-(o.dn||0))+'</b> <span class="c0">'+T('المتواجد في الكراج','at the depot')+'</span>':'—'):o.res)+'</td><td>'+pill(o.diff)+'</td>':'')+'</tr>'; }).join('')+'</tbody></table></div></div>';
    }
    $('snap-2').innerHTML=AH+DH+GH;
    $('snap-2').classList.toggle('nod',!DH);
  }

  function save(){ try{ localStorage.setItem(KEY,JSON.stringify({u:user(),d:D})); }catch(_){} }
  function load(){ try{ var c=JSON.parse(localStorage.getItem(KEY)||'null'); if(c&&c.d&&c.u===user()&&new Date(c.d.at).toDateString()===new Date().toDateString()) return c.d; }catch(_){} return null; }

  function frame(){
    clearTimeout(FR_KILL); if(FR) FR.remove();
    FR=document.createElement('iframe'); FR_AT=Date.now();
    FR.src=TRIP+'?snap=1&v='+Math.floor(Date.now()/36e5);
    FR.setAttribute('aria-hidden','true'); FR.tabIndex=-1; FR.title='snap';
    FR.style.cssText='position:fixed;top:0;left:0;width:1200px;height:800px;opacity:0;pointer-events:none;border:0;z-index:-1;visibility:hidden;clip-path:inset(50%)';
    document.body.appendChild(FR);
  }
  window.addEventListener('message',function(e){
    if(e.origin!==location.origin||!e.data||e.data.type!=='nw-snap'||!FR||e.source!==FR.contentWindow) return;
    var d=e.data.d; if(!d) return;
    if(d.err&&D&&D.trips){ return; }   // خطأ مؤقت: نخلي آخر نسخة
    D=d; if(!d.err) save(); render();
    // اللقطة كاملة (الرحلات + الأسطول) ← نشيل الإطار المخفي بعد لحظات: كان يبقى شغّال ويثقّل الصفحة (تعليق في الأجهزة الضعيفة)
    if(!d.err&&d.trips&&d.fleet){ clearTimeout(FR_KILL); FR_KILL=setTimeout(function(){ if(FR){ FR.remove(); FR=null; } },4000); }
  });
  document.addEventListener('click',function(e){ var tr=e.target.closest&&e.target.closest('tr[data-href]'); if(tr){ location.href=tr.getAttribute('data-href'); return; } });
  document.addEventListener('keydown',function(e){ var tr=e.target.closest&&e.target.closest('tr[data-href]'); if(tr&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); location.href=tr.getAttribute('data-href'); } });
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-snapr]'); if(!b) return;
    b.disabled=true; b.textContent='⏳'; if(FR&&FR.contentWindow&&Date.now()-FR_AT<30*60e3) FR.contentWindow.postMessage({type:'nw-snap-req'},location.origin); else frame();   // بعد ما ينشال الإطار: يفتح من جديد
    setTimeout(function(){ b.disabled=false; },8000); });

  function start(){
    if(started) return; var A=window.NWAuth; if(!A||!A.can) return;
    started=true;
    var hasTrip=vis('a.card[data-tool="trip"]'), det=$('allp'), disp=String(A.role||'').replace(/\u0651/g,'').trim()==='مرحل';
    if(!hasTrip||disp){   // المرحّل: الرئيسية تعرض برامجه بس (بدون لوحة التشغيل)
      try{ localStorage.setItem('nwHomeSnap','0'); }catch(_){} $('snap').hidden=true;
 if(det) det.open=true; return; }   // ما عنده إدارة الرحلات: الرئيسية تبقى البرامج زي ما هي
    $('snap').hidden=false; document.body.classList.add('has-snap'); try{ localStorage.setItem('nwHomeSnap','1'); }catch(_){}
    var op=null; try{ op=localStorage.getItem('nwAllProgOpen'); }catch(_){}
    if(det){ det.open=op==='1'; det.addEventListener('toggle',function(){ try{ localStorage.setItem('nwAllProgOpen',det.open?'1':'0'); }catch(_){} }); }
    D=load(); if(D) render();
    frame();
    setInterval(function(){ if(document.visibilityState==='visible'&&(Date.now()-FR_AT>5*60e3||(D&&new Date(D.at).toDateString()!==new Date().toDateString()))) frame(); else render(); },60e3);
  }
  function cnt(){ var n=[].filter.call(document.querySelectorAll('main.groups a.card'),function(a){return a.style.display!=='none'}).length, el=$('allp-n'); if(el) el.textContent=n?'('+n+')':''; }
  var tries=0, tm=setInterval(function(){ cnt(); if(document.readyState==='complete'&&window.NWAuth&&NWAuth.can){ start(); } if(started||++tries>60){ clearInterval(tm); cnt(); } },300);
  new MutationObserver(function(){ if(D) render(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-theme']});
})();
