/* NOOR UI 1.3 — Hijri month grid (Umm al-Qura via Intl) injected into the calendar screen. */
(function(){'use strict';
var host=document.getElementById('calendar'),H=window.ALI_HIJRI;if(!host||!H||!H.parts)return;
var DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'],MS=864e5,off=0,sel=null;
var SPECIAL={'1-1':'رأس السنة الهجرية','1-10':'عاشوراء','9-1':'أول رمضان','10-1':'عيد الفطر','12-9':'يوم عرفة','12-10':'عيد الأضحى'};
function at(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);return x}
function first(d){var p=H.parts(d);return p?at(d,-(p.day-1)):null}
function monthStart(o){var f=first(new Date(new Date().setHours(12,0,0,0)));if(!f)return null;for(var i=0;i<Math.abs(o);i++)f=o>0?first(at(f,31)):first(at(f,-1));return f}
function build(){var f=monthStart(off);if(!f)return '';var p0=H.parts(f),cells=[],d=f,n=0;
 while(n<31){var p=H.parts(d);if(!p||p.month!==p0.month)break;cells.push({d:d,p:p});d=at(d,1);n++}
 var lead=(f.getDay()+1)%7,today=new Date().setHours(12,0,0,0),h='';
 for(var i=0;i<lead;i++)h+='<i class="cg-blank"></i>';
 cells.forEach(function(c){var w=c.d.getDay(),t=c.d.getTime()===today,key=p0.month+'-'+c.p.day,tags=[];
  if(SPECIAL[key])tags.push('s');if(c.p.day>=13&&c.p.day<=15&&p0.month!==9&&p0.month!==12)tags.push('w');if(w===1||w===4)tags.push('f');
  h+='<button type="button" class="cg-cell'+(t?' today':'')+(w===5?' fri':'')+(sel===c.d.getTime()?' sel':'')+(SPECIAL[key]?' spec':'')+'" data-t="'+c.d.getTime()+'" data-k="'+key+'" data-p="'+c.p.day+'"><b>'+c.p.day+'</b><small>'+c.d.getDate()+'</small>'+(tags.length?'<em>'+tags.map(function(x){return '<u class="'+x+'"></u>'}).join('')+'</em>':'')+'</button>'});
 var end=cells[cells.length-1].d;
 return '<div class="cg-head"><button type="button" class="cg-nav" data-o="1" aria-label="الشهر التالي">‹</button><div class="cg-title"><b>'+H.names[p0.month-1]+' '+p0.year+' هـ</b><small>'+f.toLocaleDateString('ar',{month:'long',year:'numeric'})+(f.getMonth()!==end.getMonth()?' – '+end.toLocaleDateString('ar',{month:'long'}):'')+'</small></div><button type="button" class="cg-nav" data-o="-1" aria-label="الشهر السابق">›</button></div>'+
  '<div class="cg-week">'+DAYS.map(function(x){return '<span>'+x.replace('ال','')+'</span>'}).join('')+'</div><div class="cg-grid">'+h+'</div>'+
  '<div class="cg-legend"><span><u class="s"></u>مناسبة</span><span><u class="w"></u>الأيام البيض</span><span><u class="f"></u>اثنين وخميس</span></div><div class="cg-info" id="cgInfo">'+info(sel)+'</div>'+(off?'<button type="button" class="cg-today">العودة إلى اليوم</button>':'')}
function info(t){if(!t)return 'المسي يومًا لعرض تفاصيله.';var d=new Date(t),p=H.parts(d),k=p?p.month+'-'+p.day:'',w=d.getDay(),n=[];
 if(SPECIAL[k])n.push(SPECIAL[k]);if(p&&p.day>=13&&p.day<=15&&p.month!==9&&p.month!==12)n.push('من الأيام البيض: يُستحب الصيام');if(w===1||w===4)n.push('يوم '+(w===1?'الاثنين':'الخميس')+': يُستحب الصيام');if(w===5)n.push('يوم الجمعة');
 return '<b>'+d.toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</b><span>'+(p?p.day+' '+H.names[p.month-1]+' '+p.year+' هـ':'')+'</span>'+(n.length?'<span>'+n.join(' · ')+'</span>':'')}
function inject(){if(host.querySelector('.cg-panel'))return;var first=host.querySelector('.panel');if(!first)return;var pn=document.createElement('div');pn.className='panel cg-panel';pn.innerHTML=build();first.insertAdjacentElement('afterend',pn)}
function redraw(){var pn=host.querySelector('.cg-panel');if(pn)pn.innerHTML=build()}
host.addEventListener('click',function(e){var n=e.target.closest('.cg-nav');if(n){off+=Number(n.dataset.o);sel=null;redraw();return}
 if(e.target.closest('.cg-today')){off=0;sel=null;redraw();return}
 var c=e.target.closest('.cg-cell');if(c){sel=Number(c.dataset.t);host.querySelectorAll('.cg-cell.sel').forEach(function(x){x.classList.remove('sel')});c.classList.add('sel');var i=host.querySelector('#cgInfo');if(i)i.innerHTML=info(sel)}});
var raf=0;new MutationObserver(function(){cancelAnimationFrame(raf);raf=requestAnimationFrame(inject)}).observe(host,{childList:true});inject();
})();