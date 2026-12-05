/* Adhkar screen (reading list + "done today" tracking). */
(function(){
  'use strict';
  var A=window.ALI,D=window.ALI_ADHKAR,host=document.getElementById('adhkar');
  if(!A||!D||!host)return;
  var cur='';
  function pick(){var h=new Date().getHours();return h<15?'morning':h<21?'evening':'sleep'}
  function done(set){var d=A.data.worship.dhikrDone[A.today()];return !!(d&&d[set])}
  function streak(set){
    var n=0,d=new Date();if(!done(set))d.setDate(d.getDate()-1);
    while(n<3650){var k=A.ymd(d),x=A.data.worship.dhikrDone[k];if(x&&x[set]){n++;d.setDate(d.getDate()-1)}else break}
    return n;
  }
  function render(){
    if(!cur)cur=pick();
    var set=D.sets[cur],ok=done(cur),st=streak(cur);
    host.innerHTML='<div class="panel"><h3>🤲 الأذكار</h3><div class="segmented" id="adhTabs" role="group" aria-label="مجموعات الأذكار" style="margin-top:0">'+D.order.map(function(k){return '<button type="button" data-k="'+k+'" class="'+(k===cur?'on':'')+'">'+D.sets[k].icon+' '+D.sets[k].name.replace('أذكار ','')+'</button>'}).join('')+'</div>'+
      '<div class="list" style="margin-top:12px">'+set.items.map(function(it){return '<div class="dhikr"><div class="dhikr-text" lang="ar">'+A.esc(it.t).replace(/\n/g,'<br>')+'</div><div class="meta"><span class="chip">🔁 '+A.esc(it.n)+'</span><span class="chip gray">'+A.esc(it.s)+'</span></div></div>'}).join('')+'</div>'+
      '<button class="btn '+(ok?'soft':'primary')+' block" id="adhDone" type="button" style="margin-top:14px">'+(ok?'✓ قرأتُ '+set.name+' اليوم — إلغاء':'تمت قراءة '+set.name+' اليوم')+'</button>'+
      '<details class="opts" style="margin-top:12px"><summary>🔔 تذكيرات الأذكار اليومية</summary>'+['morning','evening','sleep'].map(function(k){var r=(A.data.settings.adhkarReminders||{})[k]||{};var label=k==='morning'?'الصباح':k==='evening'?'المساء':'قبل النوم';var fallback=k==='morning'?'06:30':k==='evening'?'17:30':'22:00';return '<div class="toggle-row"><span><strong>أذكار '+label+'</strong><small>إشعار يومي على هاتفك</small></span><input type="checkbox" class="switch" data-reminder="'+k+'" '+(r.on?'checked':'')+'></div><input type="time" data-reminder-time="'+k+'" value="'+A.esc(r.time||fallback)+'" aria-label="وقت أذكار '+label+'" style="margin:6px 0 10px">'}).join('')+'</details>'+
      '<p class="muted" style="margin:10px 0 0">'+(st?'🔥 سلسلة: '+st+(st===1?' يوم':' أيام')+' متتالية. ':'')+'النصوص منقولة من حصن المسلم وكتب السنة؛ راجعيها من مصدر موثوق عند الاقتباس.</p></div>';
    host.querySelectorAll('#adhTabs button').forEach(function(b){b.onclick=function(){cur=b.dataset.k;render();window.scrollTo({top:0})}});
    function saveReminder(key,on,time){
      A.data.settings.adhkarReminders=A.data.settings.adhkarReminders||{};
      var defaults={morning:'06:30',evening:'17:30',sleep:'22:00'},labels={morning:'أذكار الصباح',evening:'أذكار المساء',sleep:'أذكار النوم'};
      var val=time||A.data.settings.adhkarReminders[key]?.time||defaults[key];
      A.data.settings.adhkarReminders[key]={on:!!on,time:val};A.save();
      var id='noor-adhkar-'+key;
      if(on){var parts=val.split(':').map(Number);if(!window.AndroidUsage||typeof AndroidUsage.scheduleDailyReminder!=='function'){A.toast('التذكيرات اليومية تحتاج نسخة أندرويد وإذن الإشعارات.');return}AndroidUsage.scheduleDailyReminder(id,labels[key],parts[0],parts[1]);A.toast('تم ضبط '+labels[key]+' يوميًا.')}
      else{try{AndroidUsage?.cancelTaskReminder?.(id)}catch(_){}A.toast('تم إيقاف تذكير '+labels[key]+'.')}
    }
    host.querySelectorAll('[data-reminder]').forEach(function(el){el.addEventListener('change',function(){var k=el.dataset.reminder,t=host.querySelector('[data-reminder-time="'+k+'"]')?.value;saveReminder(k,el.checked,t)})});
    host.querySelectorAll('[data-reminder-time]').forEach(function(el){el.addEventListener('change',function(){var k=el.dataset.reminder,on=!!host.querySelector('[data-reminder="'+k+'"]')?.checked;saveReminder(k,on,el.value)})});
    document.getElementById('adhDone').onclick=function(){
      var w=A.data.worship.dhikrDone,t=A.today();w[t]=w[t]||{};
      if(w[t][cur])delete w[t][cur];else w[t][cur]=true;
      var keys=Object.keys(w).sort();while(keys.length>120)delete w[keys.shift()];
      A.save();if(A.logActivity)A.logActivity(w[t][cur]?'إتمام الأذكار':'إلغاء تسجيل الأذكار',D.sets[cur].name);render();if(w[t][cur])A.toast('تقبّل الله منكِ 🌿');
    };
  }
  document.addEventListener('alislah:tab',function(e){if(e.detail==='adhkar'){cur='';render()}});
})();
