/* NOOR UI 1.3 — progress between the previous and next prayer, shown inside the "next prayer" card. */
(function(){'use strict';
var card=document.getElementById('prayerNext');if(!card)return;
function mins(s){var m=/(\d{1,2}):(\d{2})/.exec(String(s||''));return m?(+m[1])*60+(+m[2]):null}
function update(){try{var N=window.ALI_NEXT_PRAYER&&window.ALI_NEXT_PRAYER();if(!N)return;
 var rows=document.querySelectorAll('#prayerTimes .prayer-row .pr-time'),t=[];rows.forEach(function(e){var m=mins(e.textContent);if(m!=null)t.push(m)});if(t.length<2)return;t.sort(function(a,b){return a-b});
 var now=new Date(),nm=now.getHours()*60+now.getMinutes()+now.getSeconds()/60,prev=null,i;
 for(i=0;i<t.length;i++)if(t[i]<=nm)prev=t[i];if(prev==null)prev=t[t.length-1]-1440;
 var base=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime(),pa=base+prev*6e4,total=N.at-pa,frac=total>0?Math.min(1,Math.max(0,(now.getTime()-pa)/total)):0;
 var bar=card.querySelector('.np-prog');if(!bar){bar=document.createElement('div');bar.className='np-prog';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','المدة المنقضية منذ الصلاة السابقة');bar.innerHTML='<i></i>';card.appendChild(bar)}
 bar.firstChild.style.width=Math.round(frac*100)+'%';bar.setAttribute('aria-valuenow',Math.round(frac*100))}catch(_){}}
setInterval(update,15000);document.addEventListener('alislah:tab',function(e){if(e.detail==='prayer')setTimeout(update,400)});setTimeout(update,1500);
})();