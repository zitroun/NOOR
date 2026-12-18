/* NOOR UI 1.3 — tap counters for adhkar (per day, per set), progress summary. */
(function(){'use strict';
var host=document.getElementById('adhkar');if(!host)return;
var KEY='noor_adhkar_cnt_v1',PAT=[['عشر مرات',10],['ثلاثًا وثلاثين',33],['ثلاث مرات',3],['ثلاثًا',3],['مئة مرة',100],['مرة واحدة',1]];
function day(){var A=window.ALI;try{return A&&A.today?A.today():new Date().toISOString().slice(0,10)}catch(_){return new Date().toISOString().slice(0,10)}}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}}
function save(o){try{var k=Object.keys(o).sort();while(k.length>14)delete o[k.shift()];localStorage.setItem(KEY,JSON.stringify(o))}catch(_){}}
function target(t){var best=0,at=1e9;PAT.forEach(function(p){var i=t.indexOf(p[0]);if(i>=0&&i<at){at=i;best=p[1]}});return best}
function setKey(){var b=host.querySelector('#adhTabs .on');return b?b.dataset.k:''}
function get(set,i){var a=load(),d=a[day()];return (d&&d[set]&&d[set][i])||0}
function put(set,i,n){var a=load(),d=a[day()]=a[day()]||{};(d[set]=d[set]||{})[i]=n;save(a)}
var C=2*Math.PI*21;
function paint(el,btn,n,t){var p=Math.min(1,n/t);el.classList.toggle('dh-done',n>=t);
 btn.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" class="bg"/><circle cx="24" cy="24" r="21" class="fg" style="stroke-dasharray:'+C.toFixed(1)+';stroke-dashoffset:'+(C*(1-p)).toFixed(1)+'"/></svg><span>'+(n>=t?'✓':n+'/'+t)+'</span>'}
function summary(){var list=host.querySelector('.list'),set=setKey();if(!list||!set)return;var els=list.querySelectorAll('.dhikr[data-target]'),done=0,tot=els.length,sum=host.querySelector('.dh-summary');
 els.forEach(function(e){if(e.classList.contains('dh-done'))done++});
 if(!sum){sum=document.createElement('div');sum.className='dh-summary';list.parentNode.insertBefore(sum,list)}
 sum.innerHTML='<div class="dh-sum-top"><b>'+done+' من '+tot+' أذكار</b><button type="button" class="dh-reset">إعادة العدّ</button></div><div class="dh-bar"><i style="width:'+(tot?Math.round(done/tot*100):0)+'%"></i></div>';
 var btn=host.querySelector('#adhDone');if(btn)btn.classList.toggle('dh-pulse',tot>0&&done===tot&&btn.classList.contains('primary'))}
function enhance(){var list=host.querySelector('.list'),set=setKey();if(!list||!set||list.dataset.enh)return;list.dataset.enh='1';
 list.querySelectorAll('.dhikr').forEach(function(el,i){var chip=el.querySelector('.meta .chip'),t=chip?target(chip.textContent):0;if(!t)return;
  el.dataset.target=t;el.dataset.i=i;var b=document.createElement('button');b.type='button';b.className='dh-count';b.setAttribute('aria-label','عدّ الذكر');el.appendChild(b);paint(el,b,get(set,i),t)});summary()}
host.addEventListener('click',function(e){var set=setKey();
 var r=e.target.closest('.dh-reset');if(r){var a=load();if(a[day()])delete a[day()][set];save(a);host.querySelectorAll('.dhikr[data-target]').forEach(function(el){paint(el,el.querySelector('.dh-count'),0,+el.dataset.target)});summary();return}
 var b=e.target.closest('.dh-count');if(!b)return;var el=b.parentNode,i=+el.dataset.i,t=+el.dataset.target,n=get(set,i);if(n>=t)return;n++;put(set,i,n);paint(el,b,n,t);
 try{if(navigator.vibrate)navigator.vibrate(n>=t?[18,40,18]:12)}catch(_){}summary()});
var raf=0,obs=new MutationObserver(function(){cancelAnimationFrame(raf);raf=requestAnimationFrame(enhance)});
obs.observe(host,{childList:true,subtree:true});enhance();
})();