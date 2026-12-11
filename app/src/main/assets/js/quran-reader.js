/* Offline Quran reader: separate KFGQPC Hafs and Warsh editions, each stored in IndexedDB. */
(function(){
 'use strict';
 var host=document.getElementById('quranReader');
 if(!host)return;
 var editions={
  hafs:{label:'حفص عن عاصم',data:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/data/hafsData_v18.json',font:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/font/hafs.18.woff2',fontName:'NoorHafs',expected:6236},
  warsh:{label:'ورش عن نافع',data:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/data/warshData_v10.json',font:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/font/warsh.10.woff2',fontName:'NoorWarsh',expected:6214}
 };
 var state={edition:'hafs',page:1,fontSize:25,dark:false,rows:[],fontReady:false,selectedAyah:null};
 var DB='noor-quran-offline-v1',STORE='editions';
 var syncChannel=null,downloadOwner='noor-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 try{if('BroadcastChannel' in window){syncChannel=new BroadcastChannel('noor-quran-sync-v1');syncChannel.onmessage=function(ev){receiveSync(ev.data)}}}catch(_){}
 function publishSync(data){data=Object.assign({at:Date.now(),owner:downloadOwner},data||{});try{if(syncChannel)syncChannel.postMessage(data)}catch(_){}try{localStorage.setItem('noor_quran_sync_event',JSON.stringify(data))}catch(_){}}
 function receiveSync(data){if(!data||data.owner===downloadOwner)return;var e=data.edition;if(!editions[e])return;
  if(data.type==='start'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=true;progress(e,'جارٍ التحميل في نافذة أخرى…',0)}
  else if(data.type==='progress'){progress(e,data.message||'جارٍ التحميل…',data.percent||0)}
  else if(data.type==='done'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=false;progress(e,data.message||'اكتمل التنزيل — متاح في التطبيق والفقاعة',100);status(e);if(document.visibilityState!=='hidden'&&host.querySelector('#quranEdition')&&host.querySelector('#quranEdition').value===e){openEdition(e)}}
  else if(data.type==='error'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=false;progress(e,data.message||'تعذّر التنزيل في النافذة الأخرى',0);status(e)}
 }
 window.addEventListener('storage',function(ev){if(ev.key==='noor_quran_sync_event'&&ev.newValue){try{receiveSync(JSON.parse(ev.newValue))}catch(_){}}});
 document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'){Object.keys(editions).forEach(status)}});

 function db(){return new Promise(function(resolve,reject){var q=indexedDB.open(DB,1);q.onupgradeneeded=function(){q.result.createObjectStore(STORE)};q.onsuccess=function(){resolve(q.result)};q.onerror=function(){reject(q.error)}})}
 function get(key){return db().then(function(d){return new Promise(function(resolve,reject){var q=d.transaction(STORE).objectStore(STORE).get(key);q.onsuccess=function(){resolve(q.result||null)};q.onerror=function(){reject(q.error)}})})}
 function put(key,value){return db().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(STORE,'readwrite');tx.objectStore(STORE).put(value,key);tx.oncomplete=resolve;tx.onerror=function(){reject(tx.error)}})})}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function normalize(x,edition){return {id:Number(x.id)||0,surah:Number(x.sora||x.sura_no||x.sora_no)||1,surahName:String(x.sora_name_ar||x.sura_name_ar||''),ayah:Number(x.aya_no)||1,page:parseInt(String(x.page||'1'),10)||1,juz:Number(x.jozz)||1,lineStart:Number(x.line_start)||0,lineEnd:Number(x.line_end)||0,text:String(x.aya_text||''),search:String(x.aya_text_emlaey||x.aya_text||'').replace(/[ًٌٍَُِّْٰۭٓۡۢـ]/g,'')}}
 function loadFont(edition,buffer){try{var def=editions[edition];if(!buffer||!window.FontFace)return Promise.resolve(false);var face=new FontFace(def.fontName,buffer);return face.load().then(function(f){document.fonts.add(f);state.fontReady=true;return true}).catch(function(){return false})}catch(_){return Promise.resolve(false)}}
 function isDownloaded(e){return get(e).then(function(x){return !!(x&&Array.isArray(x.rows)&&x.rows.length>=editions[e].expected&&x.font)})}
 function status(e){var el=host.querySelector('[data-status="'+e+'"]');if(!el)return;isDownloaded(e).then(function(ok){el.textContent=ok?'محمّل وجاهز دون إنترنت':'غير محمّل';el.className='chip '+(ok?'qdl-done':'gray')})}
 function progress(e,msg,pct){var p=host.querySelector('[data-progress="'+e+'"]');if(p){p.textContent=msg;p.style.setProperty('--quran-progress',Math.max(0,Math.min(100,pct||0))+'%')}}
 async function download(e){
  var def=editions[e],button=host.querySelector('[data-download="'+e+'"]');if(!def||!button)return;
  button.disabled=true;progress(e,'جارٍ الاتصال بمصدر البيانات…',0);publishSync({type:'start',edition:e});
  try{
   var response=await fetch(def.data,{cache:'no-store'});if(!response.ok)throw new Error('HTTP '+response.status);
   var total=Number(response.headers.get('content-length'))||0,reader=response.body&&response.body.getReader(),chunks=[],loaded=0,buffer;
   if(reader){while(true){var part=await reader.read();if(part.done)break;chunks.push(part.value);loaded+=part.value.length;progress(e,'تنزيل المصحف… '+(total?Math.round(loaded/total*100):Math.round(loaded/1024)+' KB'),total?loaded/total*100:10);publishSync({type:'progress',edition:e,message:'تنزيل المصحف… '+(total?Math.round(loaded/total*100):Math.round(loaded/1024)+' KB'),percent:total?loaded/total*100:10})}var all=new Uint8Array(loaded),offset=0;chunks.forEach(function(c){all.set(c,offset);offset+=c.length});buffer=all.buffer}
   else buffer=await response.arrayBuffer();
   var rows=JSON.parse(new TextDecoder('utf-8').decode(buffer));if(!Array.isArray(rows)||rows.length<def.expected)throw new Error('عدد الآيات لا يطابق الإصدار المتوقع');
   var fontResponse=await fetch(def.font,{cache:'no-store'});if(!fontResponse.ok)throw new Error('تعذر تنزيل خط الرواية');var font=await fontResponse.arrayBuffer();if(font.byteLength<10000)throw new Error('ملف الخط غير مكتمل');
   var normalized=rows.map(function(x){return normalize(x,e)});if(normalized.some(function(x){return !x.text||!x.page||!x.surah||!x.ayah}))throw new Error('بيانات المصحف غير مكتملة');
   await put(e,{rows:normalized,font:font,source:'KFGQPC',version:e==='hafs'?'18':'10',savedAt:Date.now()});
   await loadFont(e,font);var doneMessage='اكتمل التنزيل — '+(loaded/1024/1024).toFixed(1)+' MB بيانات · متاح في التطبيق والفقاعة';progress(e,doneMessage,100);publishSync({type:'done',edition:e,message:doneMessage,percent:100});status(e);await openEdition(e);host.querySelector('#quranSettings').open=false;
  }catch(err){progress(e,'تعذّر التنزيل: '+(err&&err.message?err.message:'تحققي من الاتصال')+' — أعيدي المحاولة',0)}
  finally{button.disabled=false}
 }
 function pageRows(){return state.rows.filter(function(x){return x.page===state.page})}
 function saved(){try{return JSON.parse(localStorage.getItem('noor_quran_bookmarks_v1')||'{}')}catch(_){return {}}}
 function saveBookmark(row){var all=saved();all[state.edition]={page:row.page,surah:row.surah,ayah:row.ayah,text:row.text};localStorage.setItem('noor_quran_bookmarks_v1',JSON.stringify(all));toast('تم حفظ موضع القراءة')}
 function toast(s){var el=host.querySelector('#quranFeedback');if(el)el.textContent=s}
 function surahOptions(){var seen={};state.rows.forEach(function(x){if(!seen[x.surah])seen[x.surah]=x.surahName||('السورة '+x.surah)});return Object.keys(seen).sort(function(a,b){return Number(a)-Number(b)}).map(function(n){return '<option value="'+n+'">'+n+' — '+esc(seen[n])+'</option>'}).join('')}
 function renderReader(){
  var rows=pageRows();if(!rows.length)return;
  var first=rows[0],last=rows[rows.length-1],container=host.querySelector('#quranPage');
  var text=rows.map(function(x){return '<span class="quran-verse" data-ayah="'+x.ayah+'" data-surah="'+x.surah+'" tabindex="0">'+esc(x.text)+'</span>'}).join(' ');
  container.innerHTML='<div class="quran-page-head"><span style="font-family:'+(state.fontReady?editions[state.edition].fontName:'inherit')+'">'+esc(first.surahName||'المصحف')+'</span><span>الجزء '+first.juz+' · الصفحة '+state.page+'</span></div><div class="quran-page-text" style="font-size:'+state.fontSize+'px;font-family:'+(state.fontReady?editions[state.edition].fontName:'serif')+'">'+text+'</div><div class="quran-page-foot">نور · رواية '+editions[state.edition].label+'</div>';
  host.querySelector('#quranPageInfo').textContent='الآيات '+first.ayah+' – '+last.ayah+' · الصفحة '+state.page;host.querySelector('#quranEditionLabel').textContent='رواية '+editions[state.edition].label;host.querySelector('#quranPage').style.display='block';
  host.querySelector('#quranPrev').disabled=state.page<=1;host.querySelector('#quranNext').disabled=state.page>=604;
  host.querySelector('#quranPageSelect').value=String(state.page);
  host.querySelector('#quranSurahSelect').value=String(first.surah);host.querySelector('#quranJuzSelect').value=String(first.juz);
  var bm=saved()[state.edition];host.querySelector('#quranBookmarkInfo').textContent=bm?'آخر موضع محفوظ: '+bm.surah+':'+bm.ayah:'لا يوجد موضع محفوظ لهذه الرواية';
 }
 async function openEdition(e){
  state.edition=e;host.querySelector('#quranEdition').value=e;host.querySelector('#quranReadTools').hidden=true;var savedEdition=await get(e);
  if(!savedEdition){progress(e,'حمّلي هذه الرواية أولًا لتفعيل القراءة دون إنترنت',0);return}
  state.rows=savedEdition.rows;state.fontReady=await loadFont(e,savedEdition.font);
  var bm=saved()[e];state.page=bm&&bm.page?bm.page:1;
  var max=Math.max.apply(null,state.rows.map(function(x){return x.page}));var sel=host.querySelector('#quranPageSelect');sel.innerHTML=Array.from({length:max},function(_,i){return '<option value="'+(i+1)+'">'+(i+1)+'</option>'}).join('');
  host.querySelector('#quranSurahSelect').innerHTML=surahOptions();host.querySelector('#quranReadTools').hidden=false;host.querySelector('#quranJuzSelect').innerHTML=Array.from({length:30},function(_,i){return '<option value=\"'+(i+1)+'\">الجزء '+(i+1)+'</option>'}).join('');renderReader();
 }
 function normalizeSearch(s){return String(s||'').normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,' ').trim()}
 function search(q){
  var term=normalizeSearch(q),box=host.querySelector('#quranSearchResults');if(!term){box.innerHTML='';return}
  var found=state.rows.filter(function(x){return normalizeSearch(x.search).includes(term)}).slice(0,40);
  box.innerHTML=found.length?found.map(function(x){return '<button type="button" class="quran-search-result" data-page="'+x.page+'"><b>'+esc(x.surahName)+' · '+x.surah+':'+x.ayah+'</b><span>'+esc(x.text)+'</span></button>'}).join(''):'<div class="muted">لا توجد نتائج في الرواية المحمّلة.</div>';
  box.querySelectorAll('[data-page]').forEach(function(b){b.onclick=function(){state.page=Number(b.dataset.page);renderReader();host.querySelector('#quranSearchResults').innerHTML='';host.querySelector('#quranSearch').value='';host.querySelector('#quranPage').scrollIntoView({behavior:'smooth',block:'start'})}})
 }
  host.innerHTML='<div class="quran-shell"><header class="quran-topbar"><div><b>📖 المصحف الشريف</b><small id="quranEditionLabel">اختاري رواية القراءة</small></div><span class="quran-page-chip" id="quranPageInfo">جاهز للقراءة</span><button class="quran-close" id="quranClose" type="button" aria-label="إغلاق المصحف" title="إغلاق المصحف">×</button></header><details class="quran-settings" id="quranSettings"><summary>⚙ إعدادات المصحف والتنزيل <span>حفص · ورش · البحث · حجم الخط</span></summary><div class="quran-settings-body"><div class="panel quran-download-panel"><div class="row"><div><h3>تنزيل الروايات</h3><p class="muted">حمّلي الرواية مرة واحدة للقراءة دون اتصال.</p></div><span class="chip">مصدر موثوق</span></div><div class="quran-editions">'+Object.keys(editions).map(function(e){return '<article class="quran-edition"><div><b>'+editions[e].label+'</b><small>'+(e==='hafs'?'حفص عن عاصم':'ورش عن نافع')+' · نص عثماني وخط مخصص</small><span class="chip gray" data-status="'+e+'">جارٍ التحقق…</span></div><button class="btn primary" type="button" data-download="'+e+'">تحميل</button><div class="quran-progress" data-progress="'+e+'">لم يتم التنزيل</div></article>'}).join('')+'</div><div class="notice info">بيانات النص والخط من مجمع الملك فهد لطباعة المصحف الشريف، وتحفظ كل رواية بشكل مستقل.</div></div><div class="panel quran-controls" id="quranReadTools" hidden><div class="field two"><label class="fld"><span>الرواية</span><select id="quranEdition"><option value="hafs">حفص عن عاصم</option><option value="warsh">ورش عن نافع</option></select></label><label class="fld"><span>السورة</span><select id="quranSurahSelect"></select></label><label class="fld"><span>الصفحة</span><select id="quranPageSelect"></select></label><label class="fld"><span>الجزء</span><select id="quranJuzSelect"></select></label></div><label class="fld"><span>البحث في الآيات</span><input id="quranSearch" type="search" placeholder="كلمة أو جزء من آية"></label><div id="quranSearchResults" class="quran-search-results"></div><div class="quran-tool-actions"><button class="btn soft" id="quranPrev" type="button">السابق</button><button class="btn soft" id="quranNext" type="button">التالي</button><button class="btn soft" id="quranSmaller" type="button">A−</button><button class="btn soft" id="quranLarger" type="button">A+</button><button class="btn soft" id="quranDark" type="button">ليلي</button><button class="btn soft" id="quranBookmark" type="button">حفظ الموضع</button><button class="btn soft" id="quranCopy" type="button">نسخ الآية</button><button class="btn soft" id="quranStop" type="button">إيقاف الصوت</button></div><p class="muted" id="quranBookmarkInfo"></p></div></div></details><main class="quran-reading-area"><div id="quranPage" class="quran-page" aria-live="polite"><div class="quran-empty">اختاري رواية حفص أو ورش من الإعدادات، ثم حمّليها لبدء القراءة.</div></div><p id="quranFeedback" class="muted" role="status"></p><div class="notice info quran-reading-hint">المسّي الآية لتحديدها وسماعها وحفظ موضع القراءة. لكل رواية موضع محفوظ مستقل.</div></main></div>';
 Object.keys(editions).forEach(status);
 var closeButton=host.querySelector('#quranClose');
 if(closeButton){closeButton.style.display=(window.AndroidUsage&&typeof AndroidUsage.isBubbleOverlay==='function'&&AndroidUsage.isBubbleOverlay())?'grid':'none';closeButton.onclick=function(){if(window.AndroidUsage&&typeof AndroidUsage.closeQuranReader==='function')AndroidUsage.closeQuranReader();else document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'more'}))}}
 host.querySelectorAll('[data-download]').forEach(function(b){b.onclick=function(){download(b.dataset.download)}});
 host.querySelector('#quranEdition').onchange=function(){openEdition(this.value);host.querySelector('#quranSettings').open=false};
 host.querySelector('#quranPrev').onclick=function(){if(state.page>1){state.page--;renderReader()}};
 host.querySelector('#quranNext').onclick=function(){if(state.page<604){state.page++;renderReader()}};
 host.querySelector('#quranPageSelect').onchange=function(){state.page=Number(this.value);renderReader()};
 host.querySelector('#quranSurahSelect').onchange=function(){var n=Number(this.value),x=state.rows.find(function(r){return r.surah===n});if(x){state.page=x.page;renderReader()}};
 host.querySelector('#quranJuzSelect').onchange=function(){var n=Number(this.value),x=state.rows.find(function(r){return r.juz===n});if(x){state.page=x.page;renderReader()}};
 host.querySelector('#quranSmaller').onclick=function(){state.fontSize=Math.max(18,state.fontSize-2);renderReader()};
 host.querySelector('#quranLarger').onclick=function(){state.fontSize=Math.min(42,state.fontSize+2);renderReader()};
 host.querySelector('#quranDark').onclick=function(){state.dark=!state.dark;host.classList.toggle('quran-dark',state.dark);this.textContent=state.dark?'نهاري':'ليلي'};
 host.querySelector('#quranBookmark').onclick=function(){var x=state.selectedAyah||pageRows()[0];if(x)saveBookmark(x)};
 host.querySelector('#quranCopy').onclick=function(){if(!state.selectedAyah){toast('حددي آية أولًا');return}if(window.AndroidUsage&&typeof AndroidUsage.copyText==='function')AndroidUsage.copyText(state.selectedAyah.text);else if(navigator.clipboard)navigator.clipboard.writeText(state.selectedAyah.text).then(function(){toast('تم نسخ الآية')}).catch(function(){toast('تعذر النسخ على هذا الجهاز')})};
 host.querySelector('#quranStop').onclick=function(){try{window.AndroidUsage&&AndroidUsage.stopAssistantSpeech&&AndroidUsage.stopAssistantSpeech()}catch(_){}};
 host.querySelector('#quranSearch').oninput=function(){search(this.value)};
 host.querySelector('#quranPage').addEventListener('click',function(e){var el=e.target.closest('[data-ayah]');if(!el)return;var x=state.rows.find(function(r){return r.surah===Number(el.dataset.surah)&&r.ayah===Number(el.dataset.ayah)});if(!x)return;host.querySelectorAll('.quran-verse.selected').forEach(function(v){v.classList.remove('selected')});el.classList.add('selected');state.selectedAyah=x;if(window.AndroidUsage&&typeof AndroidUsage.speakDisplayedAyah==='function'){try{AndroidUsage.speakDisplayedAyah('الآية: '+x.text)}catch(_){}}saveBookmark(x)});
 document.addEventListener('alislah:tab',function(e){if(e.detail==='quran'){Object.keys(editions).forEach(status);host.querySelector('#quranEdition').value=state.edition;isDownloaded(state.edition).then(function(ok){if(ok)openEdition(state.edition);else{host.querySelector('#quranReadTools').hidden=true;host.querySelector('#quranSettings').open=true;host.querySelector('#quranPage').style.display='none'}})}});
})();
