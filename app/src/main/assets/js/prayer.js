/* Prayer times screen: offline calculation, adhan scheduling (native) and daily log. */
(function(){
  'use strict';
  var KEY='noor_v1',P=window.ALI_PRAYER,H=window.ALI_HIJRI;
  var $=function(s){return document.querySelector(s)};
  var NAMES={Fajr:'الفجر',Dhuhr:'الظهر',Asr:'العصر',Maghrib:'المغرب',Isha:'العشاء'};
  var ORDER=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
  var DEFAULTS={wilaya:'14',lat:35.37,lon:1.32,method:'algeria',adj:{Fajr:0,Dhuhr:0,Asr:0,Maghrib:0,Isha:0},before:10,after:20,followup:true,adhanEnabled:false,adhanVolume:100};
  var HORIZON_DAYS=365;
  var syncTimer=null,syncing=false,syncAgain=false,lastDayKey='',firedMinute='';

  var hasNative=function(){return !!(window.AndroidUsage&&typeof AndroidUsage.syncPrayerPlan==='function')};
  var say=function(m){(window.__toast||function(x){alert(x)})(m)};
  var pad=function(n){return String(n).padStart(2,'0')};
  var dayKey=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
  var hhmm=function(d){return pad(d.getHours())+':'+pad(d.getMinutes())};

  function readState(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return {}}}
  function cfg(){
    var st=readState(),p=(st.settings&&st.settings.prayer)||{};
    var c=Object.assign({},DEFAULTS,p);c.adj=Object.assign({},DEFAULTS.adj,p.adj||{});
    // migrate the old free-text city setting
    if(p.wilaya===undefined&&typeof p.city==='string'&&p.city.trim()){
      var q=p.city.trim().toLowerCase();
      var w=P.WILAYAS.find(function(x){return x.en.toLowerCase()===q||x.ar===p.city.trim()});
      if(w){c.wilaya=String(w.id);c.lat=w.lat;c.lon=w.lon}
    }
    if(!P.METHODS[c.method])c.method='algeria';
    c.lat=Number(c.lat);c.lon=Number(c.lon);
    if(!isFinite(c.lat)||!isFinite(c.lon)){c.lat=DEFAULTS.lat;c.lon=DEFAULTS.lon}
    return c;
  }
  function persist(c){
    try{var st=readState();st.settings=st.settings||{};st.settings.prayer=c;st._rev=(Number(st._rev)||0)+1;localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
  }
  function distanceKm(a,b,c,d){var rad=Math.PI/180,lat1=a*rad,lat2=c*rad,dl=(c-a)*rad,dg=(d-b)*rad,x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dg/2)*Math.sin(dg/2);return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(Math.max(0,1-x)))}
  function useCurrentLocation(){
    var button=$('#prayerUseCurrentLocation');
    function finish(){if(button){button.disabled=false;button.textContent='استخدام موقعي الحالي'}}
    if(!navigator.geolocation){say('تحديد الموقع غير مدعوم في هذا الجهاز. يمكنك اختيار الولاية يدوياً.');return}
    if(button){button.disabled=true;button.textContent='جارٍ تحديد الموقع…'}
    try{
      navigator.geolocation.getCurrentPosition(function(pos){
        var lat=Number(pos.coords.latitude),lon=Number(pos.coords.longitude);
        if(!isFinite(lat)||!isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){say('تعذر قراءة إحداثيات الموقع. اختاري الولاية يدوياً.');finish();return}
        var c=cfg();c.lat=lat;c.lon=lon;c.wilaya='0';c.locationAutoResolved=true;
        var nearest=null,best=Infinity;
        P.WILAYAS.forEach(function(w){var d=distanceKm(lat,lon,Number(w.lat),Number(w.lon));if(d<best){best=d;nearest=w}});
        if(nearest&&best<=80)c.wilaya=String(nearest.id);
        persist(c);fillControls();render();scheduleSync();
        say('تم تحديث مواقيت الصلاة حسب موقعك الحالي'+(nearest&&best<=80?' — '+nearest.ar:'')+'. يمكنك تغيير الولاية يدوياً في أي وقت.');
        finish();
      },function(err){
        var msg=err&&err.code===1?'لم يُسمح بالوصول إلى الموقع. فعّلي إذن الموقع من إعدادات التطبيق أو اختاري الولاية يدوياً.':err&&err.code===3?'انتهت مهلة تحديد الموقع. حاولي قرب نافذة أو في مكان مفتوح.':'تعذر تحديد الموقع حالياً. تحققي من تشغيل خدمة الموقع أو اختاري الولاية يدوياً.';
        say(msg);finish();
      },{enableHighAccuracy:false,timeout:15000,maximumAge:300000});
    }catch(err){say('تعذر بدء تحديد الموقع. اختاري الولاية يدوياً.');finish()}
  }
  function hasExplicitLocationChoice(){
    var st=readState(),saved=st.settings&&st.settings.prayer;
    if(!saved)return false;
    if(saved.locationAutoResolved)return true;
    if(typeof saved.city==='string'&&saved.city.trim())return true;
    if(saved.wilaya!==undefined&&String(saved.wilaya)!==String(DEFAULTS.wilaya))return true;
    if(saved.lat!==undefined&&Math.abs(Number(saved.lat)-DEFAULTS.lat)>0.001)return true;
    if(saved.lon!==undefined&&Math.abs(Number(saved.lon)-DEFAULTS.lon)>0.001)return true;
    return false;
  }
  function timesFor(date,c){return P.compute(date,c.lat,c.lon,c.method,c.adj)}

  // Allows voice-task parsing to use the exact saved Algerian prayer-time settings.
  window.ALI_PRAYER_TASK_TIME=function(key,dateString,moveIfPassed){
    if(!Object.prototype.hasOwnProperty.call(NAMES,key))return null;
    var parts=String(dateString||dayKey(new Date())).split('-').map(Number);
    if(parts.length!==3||!parts.every(Number.isFinite))return null;
    var c=cfg(),day=new Date(parts[0],parts[1]-1,parts[2],12),times=timesFor(day,c),target=times&&times[key];
    if(!target)return null;
    if(moveIfPassed&&target.getTime()<=Date.now()){
      day.setDate(day.getDate()+1);times=timesFor(day,c);target=times&&times[key];
      if(!target)return null;
    }
    return {date:dayKey(target),time:hhmm(target)};
  };

  /* ---------- daily log ("تمت الصلاة") ---------- */
  function logToday(){
    var d=readState(),k=dayKey(new Date());
    return (Array.isArray(d.prayerLog)?d.prayerLog:[]).filter(function(x){return x&&x.done!==false&&(x.day===k||(!x.day&&String(x.date||'').slice(0,10)===k))}).map(function(x){return x.name});
  }
  function recordNativePrayerResponse(name,done,at){
    var stamp=Number(at);if(!isFinite(stamp)||stamp<=0)stamp=Date.now();
    var day=dayKey(new Date(stamp)),d=readState();
    d.prayerLog=Array.isArray(d.prayerLog)?d.prayerLog:[];
    var exists=d.prayerLog.some(function(x){return x&&x.name===name&&(x.day===day||(!x.day&&String(x.date||'').slice(0,10)===day))&&x.done!==false});
    if(done&&!exists)d.prayerLog.push({name:name,date:new Date(stamp).toISOString(),day:day,done:true});
    d.prayerLog=d.prayerLog.slice(-1500);
    d.prayerResponses=Array.isArray(d.prayerResponses)?d.prayerResponses:[];
    var responseIndex=d.prayerResponses.findIndex(function(x){return x&&x.name===name&&x.day===day});
    var response={name:name,date:new Date(stamp).toISOString(),day:day,done:!!done,response:done?'done':'not-yet'};
    if(responseIndex>=0)d.prayerResponses[responseIndex]=response;else d.prayerResponses.push(response);
    d.prayerResponses=d.prayerResponses.slice(-1500);
    try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){return false}
    if(window.ALI){window.ALI.data.prayerLog=d.prayerLog;window.ALI.data.prayerResponses=d.prayerResponses;window.ALI.logActivity(done?'تأكيد أداء الصلاة':'تسجيل أن الصلاة لم تُؤدَّ بعد',name)}
    render();
    say(done?'تم تسجيل إجابتك: أديتِ صلاة '+name+'.':'وصلت إجابتك: لم تؤدي صلاة '+name+' بعد. يمكنك تسجيلها بعد أدائها.');
    return true;
  }
  window.ALI_PRAYER_RECORD_NATIVE=recordNativePrayerResponse;
  function consumeNativePrayerResponses(){
    if(!window.AndroidUsage||typeof AndroidUsage.consumePrayerResponsesJson!=='function')return;
    try{
      var list=JSON.parse(AndroidUsage.consumePrayerResponsesJson()||'[]');
      if(!Array.isArray(list))return;
      list.forEach(function(item){
        if(!item||typeof item.name!=='string'||item.name.length>20)return;
        if(Object.keys(NAMES).some(function(k){return NAMES[k]===item.name}))recordNativePrayerResponse(item.name,!!item.done,Number(item.at)||Date.now());
      });
    }catch(e){}
  }

  function toggleLog(name){
    try{
      var d=readState(),k=dayKey(new Date());d.prayerLog=Array.isArray(d.prayerLog)?d.prayerLog:[];
      var had=d.prayerLog.some(function(x){return x&&x.name===name&&(x.day===k||(!x.day&&String(x.date||'').slice(0,10)===k))});
      if(had)d.prayerLog=d.prayerLog.filter(function(x){return !(x&&x.name===name&&(x.day===k||(!x.day&&String(x.date||'').slice(0,10)===k)))});
      else d.prayerLog.push({name:name,date:new Date().toISOString(),day:k,done:true});
      d.prayerLog=d.prayerLog.slice(-1500);
      localStorage.setItem(KEY,JSON.stringify(d));
      if(window.ALI){window.ALI.data.prayerLog=d.prayerLog;window.ALI.logActivity(had?'إلغاء تسجيل الصلاة':'تسجيل أداء الصلاة',name)}
      return !had;
    }catch(e){return false}
  }

  /* ---------- rendering ---------- */
  function wilayaLabel(c){
    if(String(c.wilaya)==='0')return 'إحداثيات مخصصة';
    var w=P.WILAYAS.find(function(x){return String(x.id)===String(c.wilaya)});
    return w?w.ar:'الموقع المحفوظ';
  }
  function ensureRows(box){
    if(box.querySelector('.prayer-row'))return;
    box.innerHTML=ORDER.map(function(k){return '<div class="prayer-row" data-key="'+k+'"><div class="pr-name">'+NAMES[k]+'</div><div class="pr-time"></div><button type="button" class="pr-check" data-name="'+NAMES[k]+'"></button></div>'}).join('');
    if(!box.dataset.bound){
      box.dataset.bound='1';
      box.addEventListener('click',function(e){
        var b=e.target.closest&&e.target.closest('.pr-check');if(!b)return;
        var on=toggleLog(b.dataset.name);render();if(on)say('تم تسجيل الصلاة. أحسنتِ الاستمرار.');
      });
    }
  }
  function render(){
    var c=cfg(),now=new Date(),t=timesFor(now,c);lastDayKey=dayKey(now);
    var lab=$('#prayerLocationLabel');
    if(lab)lab.textContent=wilayaLabel(c)+' · '+(H?H.text(now):'')+' · '+now.toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long'});
    var box=$('#prayerTimes');if(!box)return;
    if(!t){box.innerHTML='<div class="empty">تعذّر حساب المواقيت لهذا الموقع. جرّبي موقعًا آخر.</div>';var sunrise=$('#prayerSunrise');if(sunrise)sunrise.textContent='';updateNext();return}
    ensureRows(box);
    var done=new Set(logToday());
    ORDER.forEach(function(k){
      var row=box.querySelector('.prayer-row[data-key="'+k+'"]');if(!row)return;
      var isDone=done.has(NAMES[k]);
      row.classList.toggle('done',isDone);
      row.querySelector('.pr-time').textContent=hhmm(t[k]);
      var b=row.querySelector('.pr-check');
      b.setAttribute('aria-pressed',String(isDone));
      b.setAttribute('aria-label',(isDone?'إلغاء تسجيل صلاة ':'تسجيل صلاة ')+NAMES[k]);
      b.textContent=isDone?'✓':'';
    });
    var sr=$('#prayerSunrise');if(sr)sr.textContent='🌅 الشروق: '+hhmm(t.Sunrise);
    updateNext();
  }
  function nextPrayer(){
    var c=cfg(),now=new Date(),t=timesFor(now,c),best=null;
    if(t)ORDER.forEach(function(k){if(t[k]>now&&(!best||t[k]<best.at))best={key:k,name:NAMES[k],at:t[k],tomorrow:false}});
    if(!best){
      var tm=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,12),tt=timesFor(tm,c);
      if(tt)best={key:'Fajr',name:NAMES.Fajr,at:tt.Fajr,tomorrow:true};
    }
    return best;
  }
  window.ALI_NEXT_PRAYER=function(){var n=nextPrayer();return n?{name:n.name,at:n.at.getTime()}:null};
  function updateNext(){
    var n=nextPrayer(),nm=$('#prayerNextName'),inn=$('#prayerNextIn');if(!nm||!inn)return;
    if(!n){nm.textContent='—';inn.textContent='—';document.querySelectorAll('#prayerTimes .prayer-row').forEach(function(el){el.classList.remove('next')});try{document.dispatchEvent(new CustomEvent('alislah:prayer-updated'))}catch(e){}return}
    nm.textContent=n.name+(n.tomorrow?' (غدًا)':'')+' · '+hhmm(n.at);
    var mins=Math.max(0,Math.round((n.at-new Date())/60000)),h=Math.floor(mins/60),m=mins%60;
    inn.textContent='بعد '+(h?h+' س ':'')+m+' د';
    document.querySelectorAll('#prayerTimes .prayer-row').forEach(function(el){el.classList.toggle('next',!n.tomorrow&&el.dataset.key===n.key)});
    try{document.dispatchEvent(new CustomEvent('alislah:prayer-updated'))}catch(e){}
  }

  /* ---------- settings UI ---------- */
  function buildControls(){
    var sel=$('#prayerWilaya');if(!sel)return;var locate=$('#prayerUseCurrentLocation');if(locate)locate.onclick=useCurrentLocation;
    sel.innerHTML=P.WILAYAS.map(function(w){return '<option value="'+w.id+'">'+w.id+' - '+w.ar+'</option>'}).join('')+'<option value="0">إحداثيات مخصصة…</option>';
    var adj=$('#prayerAdj');
    adj.innerHTML=ORDER.map(function(k){return '<label class="fld" style="margin:0"><span>'+NAMES[k]+'</span><input type="number" inputmode="numeric" step="1" min="-30" max="30" data-k="'+k+'" aria-label="تصحيح '+NAMES[k]+' بالدقائق" dir="ltr"></label>'}).join('');
    fillControls();
    sel.onchange=function(){
      var c=cfg();c.wilaya=sel.value;c.locationAutoResolved=true;
      if(sel.value!=='0'){var w=P.WILAYAS.find(function(x){return String(x.id)===sel.value});if(w){c.lat=w.lat;c.lon=w.lon}}
      persist(c);fillControls();render();scheduleSync();
    };
    ['#prayerLat','#prayerLon'].forEach(function(id){$(id).onchange=collect});
    $('#prayerMethod').onchange=collect;
    adj.querySelectorAll('input').forEach(function(i){i.onchange=collect});
    var volumeInput=$('#prayerAdhanVolume'),volumeLabel=$('#prayerAdhanVolumeValue');if(volumeInput){volumeInput.oninput=function(){if(volumeLabel)volumeLabel.textContent=volumeInput.value+'%'};volumeInput.onchange=collect}
    ['#prayerBefore','#prayerAfter','#prayerFollowup','#prayerAdhanEnabled'].forEach(function(id){$(id).addEventListener('change',collect)});
    $('#prayerAdhanEnabled').addEventListener('change',function(e){
      if(!e.target.checked||!hasNative())return;
      try{var st=JSON.parse(AndroidUsage.getNativeStatus()||'{}');if(st.notifications===false){say('اسمحي بالإشعارات ليصلك الأذان والتنبيهات');AndroidUsage.requestNotificationPermission()}}catch(e2){}
    });
    $('#prayerAdhanTest').onclick=function(){
      if(window.AndroidUsage&&typeof AndroidUsage.playAdhanTest==='function'){try{AndroidUsage.playAdhanTest()}catch(e){say('تعذر تشغيل الأذان')}return}
      say('اختبار الأذان متاح في نسخة أندرويد فقط.');
    };
    var chooseAdhan=$('#prayerChooseAdhan'),resetAdhan=$('#prayerResetAdhan'),nearbyMosques=$('#prayerNearbyMosques');
    if(chooseAdhan)chooseAdhan.onclick=function(){
      if(window.AndroidUsage&&typeof AndroidUsage.chooseAdhanAudio==='function'){try{AndroidUsage.chooseAdhanAudio()}catch(e){say('تعذر فتح اختيار الصوت')}return}
      say('اختيار صوت أذان من الجهاز متاح في تطبيق أندرويد.');
    };
    if(resetAdhan)resetAdhan.onclick=function(){
      if(window.AndroidUsage&&typeof AndroidUsage.resetAdhanAudio==='function'){try{AndroidUsage.resetAdhanAudio()}catch(e){say('تعذر استعادة الصوت')}return}
      say('استعادة الصوت الافتراضي متاحة في تطبيق أندرويد.');
    };
    if(nearbyMosques)nearbyMosques.onclick=function(){
      if(!navigator.geolocation||typeof navigator.geolocation.getCurrentPosition!=='function'){
        say('تعذر تحديد موقعك. تحققي من تفعيل خدمة الموقع في الهاتف.');
        return;
      }
      nearbyMosques.disabled=true;
      say('جارٍ تحديد موقعك للعثور على المساجد القريبة…');
      navigator.geolocation.getCurrentPosition(function(position){
        nearbyMosques.disabled=false;
        var lat=Number(position.coords.latitude),lon=Number(position.coords.longitude);
        if(!isFinite(lat)||!isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180){say('تعذر قراءة إحداثيات موقعك بدقة. تحققي من خدمة الموقع ثم حاولي مجدداً.');return}
        if(window.AndroidUsage&&typeof AndroidUsage.openNearbyMosquesAt==='function'){
          try{AndroidUsage.openNearbyMosquesAt(lat,lon)}catch(e){say('تعذر فتح الخرائط')}
          return;
        }
        var url='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('mosques near '+lat+','+lon);
        try{window.open(url,'_blank','noopener')}catch(e){say('تعذر فتح الخرائط')}
      },function(error){
        nearbyMosques.disabled=false;
        var message=error&&error.code===1?'يجب السماح لنور بالوصول إلى الموقع لعرض المساجد القريبة.':error&&error.code===3?'انتهت مهلة تحديد الموقع. حاولي مرة أخرى.':'تعذر تحديد موقعك. تحققي من تفعيل خدمة الموقع.';
        say(message);
      },{enableHighAccuracy:false,timeout:15000,maximumAge:120000});
    };
    var stop=$('#prayerAdhanStop');
    if(hasNative()){stop.classList.remove('hidden');stop.onclick=function(){try{AndroidUsage.stopAdhan()}catch(e){}}}
    else setStatus('في المتصفح يظهر تنبيه نصي عند دخول الوقت أثناء فتح الصفحة فقط.');
  }
  function fillControls(){
    var c=cfg();
    $('#prayerWilaya').value=String(c.wilaya);
    $('#prayerCustom').classList.toggle('hidden',String(c.wilaya)!=='0');
    $('#prayerLat').value=c.lat;$('#prayerLon').value=c.lon;
    $('#prayerMethod').value=c.method;
    document.querySelectorAll('#prayerAdj input').forEach(function(i){i.value=c.adj[i.dataset.k]||0});
    $('#prayerBefore').value=c.before;$('#prayerAfter').value=c.after;
    $('#prayerFollowup').checked=!!c.followup;$('#prayerAdhanEnabled').checked=!!c.adhanEnabled;
    var volume=Math.round(clamp(c.adhanVolume,0,100,100));if(hasNative()&&typeof AndroidUsage.getAdhanVolume==='function'){try{volume=Math.round(clamp(AndroidUsage.getAdhanVolume(),0,100,volume))}catch(_){}}
    var volumeInput=$('#prayerAdhanVolume'),volumeLabel=$('#prayerAdhanVolumeValue');if(volumeInput)volumeInput.value=volume;if(volumeLabel)volumeLabel.textContent=volume+'%';
  }
  function clamp(v,a,b,d){v=Number(v);return isFinite(v)?Math.min(b,Math.max(a,v)):d}
  function collect(){
    var c=cfg();
    c.wilaya=$('#prayerWilaya').value;
    if(c.wilaya==='0'){c.lat=clamp($('#prayerLat').value,-90,90,c.lat);c.lon=clamp($('#prayerLon').value,-180,180,c.lon)}
    c.method=$('#prayerMethod').value;
    document.querySelectorAll('#prayerAdj input').forEach(function(i){c.adj[i.dataset.k]=Math.round(clamp(i.value,-30,30,0))});
    c.before=Math.round(clamp($('#prayerBefore').value,0,120,10));c.after=Math.round(clamp($('#prayerAfter').value,0,180,20));
    c.followup=$('#prayerFollowup').checked;c.adhanEnabled=$('#prayerAdhanEnabled').checked;
    var volumeInput=$('#prayerAdhanVolume');if(volumeInput){c.adhanVolume=Math.round(clamp(volumeInput.value,0,100,100));try{if(hasNative()&&typeof AndroidUsage.setAdhanVolume==='function')AndroidUsage.setAdhanVolume(c.adhanVolume)}catch(_){}}
    persist(c);render();scheduleSync();
  }

  /* ---------- native scheduling (30 days) ---------- */
  function setStatus(t){var el=$('#prayerNativeStatus');if(el)el.textContent=t||''}
  function buildPlan(c){
    var items=[],t0=Date.now(),today=new Date();
    for(var i=0;i<HORIZON_DAYS;i++){
      var d=new Date(today.getFullYear(),today.getMonth(),today.getDate()+i,12),t=timesFor(d,c);
      if(!t)continue;
      ORDER.forEach(function(k){
        var at=t[k].getTime();if(at<=t0)return;
        items.push({k:'adhan',n:NAMES[k],at:at});
        if(c.before>0)items.push({k:'before',n:NAMES[k],at:at-c.before*60000});
        if(c.followup&&c.after>0)items.push({k:'after',n:NAMES[k],at:at+c.after*60000});
      });
    }
    return items;
  }
  function syncNative(){
    if(!hasNative())return;
    if(syncing){syncAgain=true;return}
    syncing=true;
    try{
      var c=cfg();
      if(!c.adhanEnabled){AndroidUsage.syncPrayerPlan('[]',false);setStatus('الأذان وتنبيهات الصلاة متوقفة.');return}
      var items=buildPlan(c);
      if(!items.length){setStatus('تعذّر حساب المواقيت لهذا الموقع.');return}
      AndroidUsage.syncPrayerPlan(JSON.stringify(items),true);
      var n=items.filter(function(x){return x.k==='adhan'}).length;
      setStatus('جُدولت '+n+' أذانًا للأيام الثلاثين القادمة، ويتجدد الجدول كلما فتحتِ التطبيق.');
    }catch(e){setStatus('تعذر تحديث الجدولة؛ حاولي مجددًا.')}
    finally{syncing=false;if(syncAgain){syncAgain=false;scheduleSync()}}
  }
  function scheduleSync(){if(!hasNative())return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNative,600)}

  /* ---------- in-page reminder (browser only) ---------- */
  function tick(){
    var now=new Date();
    if(dayKey(now)!==lastDayKey)render();else updateNext();
    if(hasNative())return;
    var c=cfg();if(!c.adhanEnabled)return;
    var t=timesFor(now,c);if(!t)return;
    var key=dayKey(now)+' '+hhmm(now);
    for(var i=0;i<ORDER.length;i++){var k=ORDER[i];if(hhmm(t[k])===hhmm(now)&&firedMinute!==key){firedMinute=key;say('حان وقت صلاة '+NAMES[k]);break}}
  }

  function init(){
    if(!$('#prayer')||!P)return;
    buildControls();render();consumeNativePrayerResponses();
    // On Android, silently resolve the current location on first use once the OS permission is already granted.
    // Never trigger another runtime permission prompt merely because the prayer screen is reopened.
    if(hasNative()){
      try{var nativeStatus=JSON.parse(AndroidUsage.getNativeStatus()||'{}');if(nativeStatus.locationPermission&&!cfg().locationAutoResolved&&!hasExplicitLocationChoice())setTimeout(useCurrentLocation,500)}catch(_){ }
    }
    setInterval(tick,20000);setInterval(consumeNativePrayerResponses,30000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden){render();consumeNativePrayerResponses();scheduleSync()}});
    document.addEventListener('alislah:tab',function(e){if(e.detail==='prayer')render()});
    if(hasNative())setTimeout(scheduleSync,1200);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
