/* Offline Quran reader: separate KFGQPC Hafs and Warsh editions, each stored in IndexedDB. */
(function(){
 'use strict';
 var host=document.getElementById('quranReader');
 if(!host)return;
 var editions={
  hafs:{label:'حفص عن عاصم',data:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/data/hafsData_v18.json',font:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/font/hafs.18.woff2',fontName:'NoorHafs',expected:6236},
  warsh:{label:'ورش عن نافع',data:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/data/warshData_v10.json',font:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/font/warsh.10.woff2',fontName:'NoorWarsh',expected:6214}
 };
 var initialTajweed=true;try{initialTajweed=localStorage.getItem('noor_quran_tajweed_v1')!=='0'}catch(_){}
 var initialWarshQte=false;try{initialWarshQte=localStorage.getItem('noor_quran_warsh_qte_v1')==='1'}catch(_){}
 var initialTajweedSource='qte';try{var savedTajweedSource=localStorage.getItem('noor_quran_tajweed_source_v1');if(['qte','dar','file'].indexOf(savedTajweedSource)>=0)initialTajweedSource=savedTajweedSource}catch(_){}
 var initialEdition='hafs';try{var savedEdition=localStorage.getItem('noor_quran_edition_v1');if(savedEdition==='warsh'||savedEdition==='hafs')initialEdition=savedEdition}catch(_){}
 var initialPageTheme='paper';try{var storedPageTheme=localStorage.getItem('noor_quran_page_theme_v1');if(['paper','white','green','night'].indexOf(storedPageTheme)>=0)initialPageTheme=storedPageTheme}catch(_){}
 var state={edition:initialEdition,page:1,maxPage:604,fontSize:25,dark:false,pageTheme:initialPageTheme,tajweedSource:initialTajweedSource,rows:[],fontReady:false,selectedAyah:null,tajweedEnabled:initialEdition==='warsh'?initialWarshQte:initialTajweed};
 var quranAudio=null,audioRepeatRemaining=1,studyEditionsLoaded=false;
 var warshTajweed=window.NOOR_WARSH_TAJWEED||null,warshLegendByCode={};
 var warshLetterMap=window.NOOR_WARSH_LETTER_MAP||null,warshMapCountsByPage=Object.create(null);if(warshLetterMap&&Array.isArray(warshLetterMap.locations)){warshLetterMap.locations.forEach(function(loc){var first=Number(loc[0])||0,last=Number(loc[1])||first;if(first)for(var p=first;p<=last;p++)warshMapCountsByPage[p]=(warshMapCountsByPage[p]||0)+1})}
 if(warshTajweed&&Array.isArray(warshTajweed.legend)){warshTajweed.legend.forEach(function(entry){warshLegendByCode[entry.code]=entry})}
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

 function warshIsBase(cp){return (cp>=0x0621&&cp<=0x063a)||(cp>=0x0641&&cp<=0x064a)||cp===0x0671||cp===0x06d2||cp===0x06cc}
 function warshIsMark(cp){return (cp>=0x0610&&cp<=0x061a)||(cp>=0x064b&&cp<=0x065f)||cp===0x0670||(cp>=0x06d6&&cp<=0x06ed)||(cp>=0x08d3&&cp<=0x08ff)}
 function warshClusters(word){
  var chars=Array.from(String(word)),out=[];
  for(var i=0;i<chars.length;i++){
   var cp=chars[i].codePointAt(0),next=chars[i+1];
   if(cp===0x0640&&(next==='ٔ'||next==='ٕ')){
    var hamzaCluster=chars[i]+next;i++;
    while(i+1<chars.length&&warshIsMark(chars[i+1].codePointAt(0)))hamzaCluster+=chars[++i];
    out.push({text:hamzaCluster,letter:true});continue;
   }
   if(warshIsBase(cp)){
    var cluster=chars[i];
    while(i+1<chars.length&&warshIsMark(chars[i+1].codePointAt(0)))cluster+=chars[++i];
    out.push({text:cluster,letter:true});continue;
   }
   if(warshIsMark(cp)&&out.length){out[out.length-1].text+=chars[i];continue}
   out.push({text:chars[i],letter:false});
  }
  return out;
 }
 function renderWarshWord(word,spans){
  if(!spans||!spans.length)return esc(word);
  var marked=Object.create(null);
  spans.forEach(function(span){
   var entry=warshLegendByCode[span[0]],first=Number(span[1]),last=Number(span[2]);if(!entry)return;
   if(first<0){first=0;last=999}
   for(var n=first;n<=last;n++)if(!marked[n])marked[n]=entry.rule;
  });
  var letterIndex=0;
  return warshClusters(word).map(function(part){
   if(!part.letter)return esc(part.text);
   var rule=marked[letterIndex++];
   return rule?'<span class="quran-tajweed quran-tajweed-'+esc(rule)+'" title="'+esc((warshLegendByCode[Object.keys(warshLegendByCode).find(function(code){return warshLegendByCode[code].rule===rule})]||{}).arabic||'حكم تجويد')+'">'+esc(part.text)+'</span>':esc(part.text);
  }).join('');
 }
 function renderWarshText(text,surah,ayah){
  if(!warshTajweed||!warshTajweed.rules)return esc(text);
  var rules=warshTajweed.rules[String(surah)]&&warshTajweed.rules[String(surah)][String(ayah)]||{};
  var parts=String(text).split(/(\s+)/u),wordIndex=0;
  return parts.map(function(part){
   if(!part||/^\s+$/u.test(part))return esc(part);
   if(/^[٠-٩۰-۹0-9]+$/u.test(part))return esc(part);
   var html=renderWarshWord(part,rules[String(wordIndex)]||[]);wordIndex++;return html;
  }).join('');
 }
 var tajweedRuleNames={lamShamsiyah:'لام شمسية',droppedLetter:'حرف غير منطوق',hamzatWaslSilent:'همزة وصل',idghamBilaGhunnah:'إدغام بلا غنة',idghamGhunnah:'إدغام بغنة',generalGhunnah:'غنة',ikhfaaLight:'إخفاء مرقق',ikhfaaHeavy:'إخفاء مفخم',iqlaab:'إقلاب',qalqalah:'قلقلة',tafkhim:'تفخيم',maddNatural:'مد طبيعي',maddNaturalMiniature:'مد طبيعي صغير',maddSukoon:'مد عارض للسكون',maddSeparated:'مد منفصل',maddConnected:'مد متصل',maddNecessary:'مد لازم'};
 function tajweedLegendHtml(){
  var html=state.edition==='hafs'?Object.keys(tajweedRuleNames).map(function(rule){return '<span class="quran-tajweed-legend-item"><i class="quran-tajweed-swatch quran-tajweed-'+rule+'"></i>'+tajweedRuleNames[rule]+'</span>'}).join(''):'';
  if(state.edition==='warsh'&&warshTajweed&&Array.isArray(warshTajweed.legend))html+=warshTajweed.legend.map(function(entry){return '<span class="quran-tajweed-legend-item"><i class="quran-tajweed-swatch quran-tajweed-'+esc(entry.rule)+'"></i>'+esc(entry.arabic||entry.english||entry.rule)+'</span>'}).join('');
  return html;
 }
 function darAlMaarifahKeyHtml(){
  var items=[
   ['dar-madd-lazim','المدود — الأحمر/الوردي: اللازم 6 حركات'],
   ['dar-madd-wajib','المد الواجب المتصل: 4 أو 5 حركات'],
   ['dar-madd-jaiz','المد الجائز المنفصل: اختيار الشاطبي'],
   ['dar-madd-two','بقية مراتب المد: حركتان أو 2/4/6 بحسب النوع'],
   ['dar-ghunnah','الأخضر: الإخفاء ومواقع الغنة والإقلاب والإدغام بغنة'],
   ['dar-idgham','الرمادي: اللام الشمسية وما لا يلفظ، ومجموعات الإدغام'],
   ['dar-tafkhim','الأزرق الداكن: التفخيم'],
   ['dar-qalqalah','الأزرق الفاتح: القلقلة'],
   ['dar-black','الأسود في أمثلة الجدول: الإظهار وبعض أمثلة الترقيق']
  ];
  var groups=[
   ['أحكام النون الساكنة والتنوين','الإدغام الكامل بلا غنة، الإخفاء، الإدغام بغنة، الإقلاب، الإظهار'],
   ['أحكام الميم الساكنة','الإدغام الشفوي، الإخفاء الشفوي، الإظهار الشفوي'],
   ['النون والميم المشددتان','النون المشددة، الميم المشددة'],
   ['المدود','اللازم الحرفي المثقل والمخفف، اللازم الكلمي المثقل والمخفف، الواجب المتصل، الجائز المنفصل (اختيار الشاطبي)، الصلة الكبرى والصغرى، العارض للسكون، اللين، الألف الخنجرية، البدل'],
   ['الإدغام','المتجانسان، المتقاربان، المتماثلان'],
   ['التفخيم والترقيق','تفخيم الراء، ترقيق الراء، تفخيم لام لفظ الجلالة، تفخيم حروف الاستعلاء'],
   ['القلقلة والكتابة','القلقلة، اللام الشمسية وما لا يلفظ']
  ];
  return '<div class="quran-dar-key"><b>دليل دار المعرفة — تفريغ جدول ورش الموجود في مكتبة المستخدم</b><div class="quran-dar-key-items">'+items.map(function(x){return '<span><i class="quran-dar-swatch '+x[0]+'"></i>'+x[1]+'</span>'}).join('')+'</div><div class="quran-dar-rule-groups">'+groups.map(function(g){return '<section><strong>'+g[0]+'</strong><small>'+g[1]+'</small></section>'}).join('')+'</div><small>فهرس QTE المستقل: '+(warshLetterMap?warshLetterMap.locationCount.toLocaleString('ar')+' موضع حرفي عبر 604 صفحات. في الصفحة الحالية: '+(warshMapCountsByPage[state.page]||0)+' موضعاً. هذه المواضع ليست مطابقة لدار المعرفة ولا تُعرض على أنها أحكامها الـ28.':'غير محمّل بعد.')+' أما مطابقة دار المعرفة فتظل قيد التحقق موضعاً موضعاً.</small></div>';
 }
 function validTajweedDataset(data){return !!(data&&data.version===1&&data.coordinateSystem==='ayah-utf16'&&Array.isArray(data.legend)&&data.legend.length&&data.legend.every(function(x){return x&&typeof x.rule==='string'&&/^#[0-9a-fA-F]{6}$/.test(String(x.color||''))})&&data.rules&&typeof data.rules==='object'&&(data.riwayah===state.edition||data.riwayah==='both'))}
 function tajweedSourceInfo(){
  var dar=window.NOOR_DAR_ALMAARIFAH_TAJWEED||null,file=window.NOOR_FILE_TAJWEED||null;
  return {qte:{available:state.edition==='warsh'?!!(warshTajweed&&warshTajweed.rules):!!window.NOOR_TAJWEED_ENGINE,label:'QTE'},dar:{available:state.edition==='warsh'&&validTajweedDataset(dar),label:'دار المعرفة'},file:{available:validTajweedDataset(file),label:'الملف المعطى'}};
 }
 function tajweedSourceStatus(){
  var info=tajweedSourceInfo(),item=info[state.tajweedSource]||info.qte;
  if(item.available)return 'المصدر المختار: '+item.label+'. تُعرض بياناته بصورة مستقلة.';
  if(state.tajweedSource==='dar')return 'بيانات المطابقة الموضعية لدار المعرفة لم تُربط بعد؛ لن نستبدلها بألوان QTE.';
  if(state.tajweedSource==='file')return 'الملف المرفق يوفّر محاذاة للكلمات، لكن لم يُثبت أنه يحتوي خريطة ألوان تجويدية؛ لن نخترع ألواناً له.';
  return 'بيانات QTE غير متاحة لهذه الرواية حالياً.';
 }
 function renderTajweedText(text,surah,ayah){
  var marks=Object.create(null),spans=[],source=state.tajweedSource;
  if(source==='qte'){
   try{if(state.edition==='hafs'&&window.NOOR_TAJWEED_ENGINE)spans=window.NOOR_TAJWEED_ENGINE.tajweedSpans(text,{surahId:surah,ayahId:ayah})||[]}catch(_){}
   spans.forEach(function(span){for(var p=span.start;p<span.end;p++)marks[p]=span.category});
   if(state.edition==='warsh'&&warshTajweed&&warshTajweed.rules){
    var verse=warshTajweed.rules[String(surah)]&&warshTajweed.rules[String(surah)][String(ayah)]||{},re=/\s+|[^\s]+/gu,match,wordIndex=0;
    while((match=re.exec(text))){var token=match[0];if(/^\s+$/u.test(token)||/^[٠-٩۰-۹0-9]+$/u.test(token))continue;
     var clusters=warshClusters(token),ranges=verse[String(wordIndex)]||[],offset=match.index;
     ranges.forEach(function(range){var entry=warshLegendByCode[range[0]];if(!entry)return;var first=Number(range[1]),last=Number(range[2]),cursor=0,localLetterIndex=0;
      clusters.forEach(function(cluster){var pos=offset+cursor,end=pos+cluster.text.length;if(cluster.letter&&localLetterIndex>=first&&localLetterIndex<=last){for(var p=pos;p<end;p++)marks[p]=entry.rule}if(cluster.letter)localLetterIndex++;cursor+=cluster.text.length});
     });wordIndex++;
    }
   }
  }else{
   var dataset=source==='dar'?(window.NOOR_DAR_ALMAARIFAH_TAJWEED||null):(window.NOOR_FILE_TAJWEED||null);
   var ranges=dataset&&dataset.rules&&dataset.rules[String(surah)]&&dataset.rules[String(surah)][String(ayah)]||[];
   ranges.forEach(function(range){var first=Math.max(0,Number(range.start)||0),last=Math.min(text.length,Number(range.end)||0),rule=String(range.rule||'');if(!rule||last<=first)return;for(var p=first;p<last;p++)marks[p]=rule});
  }
  var out='',run='',runRule=null,offset=0;
  function flush(){if(!run)return;var label=tajweedRuleNames[runRule]||((warshLegendByCode[Object.keys(warshLegendByCode).find(function(k){return warshLegendByCode[k].rule===runRule})]||{}).arabic)||runRule,style='';if(state.tajweedSource!=='qte'){var data=state.tajweedSource==='dar'?window.NOOR_DAR_ALMAARIFAH_TAJWEED:window.NOOR_FILE_TAJWEED,entry=data&&Array.isArray(data.legend)&&data.legend.find(function(x){return x.rule===runRule}),color=entry&&String(entry.color||'');if(/^#[0-9a-fA-F]{6}$/.test(color))style=' style="color:'+color+'"'}out+=runRule?'<span class="quran-tajweed quran-tajweed-'+esc(runRule)+'"'+style+' data-tajweed-rule="'+esc(runRule)+'" title="'+esc(label)+'">'+esc(run)+'</span>':esc(run);run=''}
  Array.from(text).forEach(function(ch){var rule=marks[offset]||null;if(run&&rule!==runRule)flush();if(!run)runRule=rule;run+=ch;offset+=ch.length});flush();return out;
 }
 function loadFont(edition,buffer){state.fontReady=false;try{var def=editions[edition];if(!buffer||!window.FontFace)return Promise.resolve(false);var face=new FontFace(def.fontName,buffer);return face.load().then(function(f){document.fonts.add(f);state.fontReady=true;return true}).catch(function(){state.fontReady=false;return false})}catch(_){state.fontReady=false;return Promise.resolve(false)}}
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
 function bookmarkList(edition){var value=saved()[edition];if(Array.isArray(value))return value;if(value&&value.surah&&value.ayah)return [value];return []}
 function saveBookmark(row){var all=saved(),list=bookmarkList(state.edition);var key=String(row.surah)+':'+String(row.ayah);if(!list.some(function(x){return String(x.surah)+':'+String(x.ayah)===key})){list.unshift({page:row.page,surah:row.surah,ayah:row.ayah,text:row.text,savedAt:Date.now()});list=list.slice(0,100)}all[state.edition]=list;try{localStorage.setItem('noor_quran_bookmarks_v1',JSON.stringify(all))}catch(_){toast('تعذر حفظ الموضع: مساحة التخزين ممتلئة');return}renderBookmarks();toast('تم حفظ الموضع ضمن العلامات المرجعية')}
 function renderBookmarks(){var box=host.querySelector('#quranBookmarksList');if(!box)return;var list=bookmarkList(state.edition);box.innerHTML=list.length?list.map(function(x,i){return '<button type="button" class="quran-search-result" data-bookmark-index="'+i+'"><b>'+esc(x.surahName||('السورة '+x.surah))+' · '+x.surah+':'+x.ayah+'</b><span>الصفحة '+x.page+' · '+esc(String(x.text||'').slice(0,90))+'</span></button>'}).join(''):'<p class="muted">لا توجد علامات مرجعية بعد.</p>';box.querySelectorAll('[data-bookmark-index]').forEach(function(b){b.onclick=function(){var x=list[Number(b.dataset.bookmarkIndex)];if(!x)return;state.page=Number(x.page)||1;renderReader();var verse=host.querySelector('[data-surah="'+x.surah+'"][data-ayah="'+x.ayah+'"]');if(verse){verse.classList.add('selected');state.selectedAyah=state.rows.find(function(y){return y.surah===x.surah&&y.ayah===x.ayah})||null}box.hidden=true}})}
 function ayahNotes(){try{return JSON.parse(localStorage.getItem('noor_quran_notes_v1')||'{}')}catch(_){return {}}}
 function saveAyahNote(){if(!state.selectedAyah){toast('حددي آية أولاً لحفظ ملاحظتك');return}var input=host.querySelector('#quranNoteText'),value=String(input&&input.value||'').trim();if(!value){toast('اكتبي الملاحظة أولاً');return}var all=ayahNotes(),key=state.edition+':'+state.selectedAyah.surah+':'+state.selectedAyah.ayah;all[key]={note:value,updatedAt:Date.now()};try{localStorage.setItem('noor_quran_notes_v1',JSON.stringify(all));toast('حُفظت ملاحظتك على الآية')}catch(_){toast('تعذر حفظ الملاحظة: مساحة التخزين ممتلئة')}}
 function shareSelectedAyah(){if(!state.selectedAyah){toast('حددي آية أولاً');return}var x=state.selectedAyah,text=x.text+'\n['+x.surah+':'+x.ayah+'] — رواية '+editions[state.edition].label;if(navigator.share){navigator.share({title:'آية من القرآن الكريم',text:text}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(text).then(function(){toast('تم نسخ الآية لمشاركتها')}).catch(function(){toast('تعذرت المشاركة على هذا الجهاز')})}else toast('المشاركة غير مدعومة في هذا الجهاز')}
 function loadStudyEditions(){if(studyEditionsLoaded)return;studyEditionsLoaded=true;var translation=host.querySelector('#quranTranslationSelect'),tafsir=host.querySelector('#quranTafsirSelect');Promise.all([fetch('https://api.alquran.cloud/v1/edition?format=text&type=translation').then(function(r){if(!r.ok)throw new Error('translation');return r.json()}),fetch('https://api.alquran.cloud/v1/edition?format=text&type=tafsir').then(function(r){if(!r.ok)throw new Error('tafsir');return r.json()})]).then(function(results){function fill(select,data){(data.data||[]).filter(function(x){return x&&x.identifier}).forEach(function(x){var o=document.createElement('option');o.value=x.identifier;o.textContent=(x.name||x.englishName||x.identifier)+' — '+(x.language||'');select.appendChild(o)})}fill(translation,results[0]);fill(tafsir,results[1])}).catch(function(){studyEditionsLoaded=false;toast('تعذر تحميل فهارس الترجمة والتفسير؛ تحققي من الاتصال')})}
 function loadAyahStudy(){var x=state.selectedAyah;if(!x)return;var box=host.querySelector('#quranStudyInfo'),t=host.querySelector('#quranTranslationSelect').value,f=host.querySelector('#quranTafsirSelect').value;if(!t&&!f){box.textContent='اختاري ترجمة أو تفسيراً لعرضه للآية المحددة.';return}box.textContent='جارٍ تحميل الشرح…';var jobs=[];if(t)jobs.push(fetch('https://api.alquran.cloud/v1/ayah/'+x.surah+':'+x.ayah+'/'+encodeURIComponent(t)).then(function(r){if(!r.ok)throw new Error();return r.json()}).then(function(j){return {label:'الترجمة — '+(j.data.edition.name||j.data.edition.englishName||t),text:j.data.text}}));if(f)jobs.push(fetch('https://api.alquran.cloud/v1/ayah/'+x.surah+':'+x.ayah+'/'+encodeURIComponent(f)).then(function(r){if(!r.ok)throw new Error();return r.json()}).then(function(j){return {label:'التفسير — '+(j.data.edition.name||j.data.edition.englishName||f),text:j.data.text}}));Promise.all(jobs).then(function(items){box.innerHTML=items.map(function(item){return '<section class="quran-study-result"><b>'+esc(item.label)+'</b><p>'+esc(item.text)+'</p></section>'}).join('')}).catch(function(){box.textContent='تعذر جلب المحتوى لهذه الآية. حاولي لاحقاً أو تحققي من الاتصال.'})}
 function playSelectedAyah(){var x=state.selectedAyah;if(!x){toast('حددي آية أولاً');return}if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.');return}var reciter=host.querySelector('#quranReciter').value,audio=host.querySelector('#quranAudio');if(!audio)return;quranAudio=audio;audioRepeatRemaining=Number(host.querySelector('#quranAudioRepeat').value)||1;audio.src='https://cdn.islamic.network/quran/audio/128/'+encodeURIComponent(reciter)+'/'+encodeURIComponent(x.id)+'.mp3';audio.load();audio.play().catch(function(){toast('تعذر تشغيل التلاوة؛ تحققي من الاتصال أو جرّبي قارئاً آخر')});audio.onended=function(){audioRepeatRemaining--;if(audioRepeatRemaining>0){audio.currentTime=0;audio.play().catch(function(){})}}}
 function toggleMemorize(){var page=host.querySelector('#quranPage'),hidden=page.classList.toggle('quran-memorize-hidden');host.querySelector('#quranMemorizeToggle').textContent=hidden?'إظهار الآيات':'وضع الحفظ: إخفاء الآيات';toast(hidden?'وضع الحفظ مفعّل: حاولي استظهار الآيات':'تم إظهار نص الآيات')}
 function toast(s){var el=host.querySelector('#quranFeedback');if(el)el.textContent=s}
 function surahOptions(){var seen={};state.rows.forEach(function(x){if(!seen[x.surah])seen[x.surah]=x.surahName||('السورة '+x.surah)});return Object.keys(seen).sort(function(a,b){return Number(a)-Number(b)}).map(function(n){return '<option value="'+n+'">'+n+' — '+esc(seen[n])+'</option>'}).join('')}
 function applyPageTheme(){host.classList.remove('quran-theme-paper','quran-theme-white','quran-theme-green','quran-theme-night');host.classList.add('quran-theme-'+state.pageTheme)}
 function tajweedRuleDefinitions(){
  if(state.tajweedSource==='dar'&&window.NOOR_DAR_ALMAARIFAH_TAJWEED&&Array.isArray(window.NOOR_DAR_ALMAARIFAH_TAJWEED.legend))return window.NOOR_DAR_ALMAARIFAH_TAJWEED.legend;
  if(state.tajweedSource==='file'&&window.NOOR_FILE_TAJWEED&&Array.isArray(window.NOOR_FILE_TAJWEED.legend))return window.NOOR_FILE_TAJWEED.legend;
  if(state.tajweedSource==='qte'&&state.edition==='warsh'&&warshTajweed&&Array.isArray(warshTajweed.legend))return warshTajweed.legend.map(function(entry){return {rule:entry.rule,label:entry.arabic||entry.english||entry.rule}});
  return Object.keys(tajweedRuleNames).map(function(rule){return {rule:rule,label:tajweedRuleNames[rule]}});
 }
 function tajweedRulePrefs(){
  var key='noor_quran_tajweed_rules_v1_'+state.edition+'_'+state.tajweedSource,stored={};
  try{stored=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){}
  var prefs={};tajweedRuleDefinitions().forEach(function(item){prefs[item.rule]=stored[item.rule]!==false});
  return prefs;
 }
 function saveTajweedRulePrefs(prefs){
  try{localStorage.setItem('noor_quran_tajweed_rules_v1_'+state.edition,JSON.stringify(prefs))}catch(_){}
 }
 function applyTajweedRuleVisibility(){
  var prefs=tajweedRulePrefs();
  host.querySelectorAll('.quran-tajweed[data-tajweed-rule]').forEach(function(node){node.classList.toggle('quran-tajweed-muted',prefs[node.getAttribute('data-tajweed-rule')]===false)});
 }
 function renderTajweedRuleOptions(){
  var box=host.querySelector('#quranTajweedRuleOptions');if(!box)return;
  var availability=tajweedSourceInfo();if(!availability[state.tajweedSource].available){box.innerHTML='<small class="quran-rule-options-note">لا توجد بيانات موثقة لهذا المصدر بعد؛ لم يتم خلطه مع QTE.</small>';return}
  var defs=tajweedRuleDefinitions(),prefs=tajweedRulePrefs();
  box.innerHTML='<div class="quran-rule-options-head"><b>التحكم في ألوان الأحكام</b><div><button type="button" data-rule-action="all">تفعيل الكل</button><button type="button" data-rule-action="none">إخفاء الكل</button><button type="button" data-rule-action="reset">إعادة الضبط</button></div></div><div class="quran-rule-options-grid">'+defs.map(function(item){var color=String(item.color||''),swatch=/^#[0-9a-fA-F]{6}$/.test(color)?' style="background-color:'+color+'"':'';return '<label class="quran-rule-option"><input type="checkbox" data-rule-toggle="'+esc(item.rule)+'" '+(prefs[item.rule]?'checked':'')+'><i class="quran-tajweed-swatch quran-tajweed-'+esc(item.rule)+'"'+swatch+'></i><span>'+esc(item.label)+'</span></label>'}).join('')+'</div><small class="quran-rule-options-note">'+(state.tajweedSource==='qte'&&state.edition==='warsh'?'هذه مفاتيح مستقلة لعلامات ورش QTE الثماني المتاحة حالياً، وليست ادعاءً باكتمال أحكام دار المعرفة الـ28.':'يمكن إظهار لون كل فئة أو إخفاؤه مع بقاء نص الآية كاملاً.')+'</small>';
  box.querySelectorAll('[data-rule-toggle]').forEach(function(input){input.onchange=function(){var current=tajweedRulePrefs();current[this.getAttribute('data-rule-toggle')]=!!this.checked;saveTajweedRulePrefs(current);applyTajweedRuleVisibility()}});
  box.querySelectorAll('[data-rule-action]').forEach(function(button){button.onclick=function(){var action=this.getAttribute('data-rule-action'),next={};defs.forEach(function(item){next[item.rule]=action!=='none'});saveTajweedRulePrefs(next);renderTajweedRuleOptions();applyTajweedRuleVisibility()}});
 }
 function renderReader(){
  var rows=pageRows();if(!rows.length)return;
  var first=rows[0],last=rows[rows.length-1],container=host.querySelector('#quranPage');
  var text=rows.map(function(x){var pureText=x.text.replace(/[\u00a0\s]*[٠-٩۰-۹0-9]+$/u,'');var verseText=state.tajweedEnabled?renderTajweedText(pureText,x.surah,x.ayah)+esc(x.text.slice(pureText.length)):esc(x.text);return '<span class="quran-verse" data-ayah="'+x.ayah+'" data-surah="'+x.surah+'" data-line-start="'+x.lineStart+'" data-line-end="'+x.lineEnd+'" tabindex="0">'+verseText+'</span>'}).join(' ');
  container.innerHTML='<div class="quran-page-head"><span style="font-family:'+(state.fontReady?editions[state.edition].fontName:'inherit')+'">'+esc(first.surahName||'المصحف')+'</span><span>الجزء '+first.juz+' · الصفحة '+state.page+'</span></div><div class="quran-page-text" style="font-size:'+state.fontSize+'px;font-family:'+(state.fontReady?editions[state.edition].fontName:'serif')+'">'+text+'</div><div class="quran-page-foot">نور · رواية '+editions[state.edition].label+'</div>';
  applyPageTheme();
  host.querySelector('#quranPageInfo').textContent='الآيات '+first.ayah+' – '+last.ayah+' · الصفحة '+state.page;host.querySelector('#quranEditionLabel').textContent='رواية '+editions[state.edition].label;host.querySelector('#quranPage').style.display='block';
  host.querySelector('#quranPrev').disabled=state.page<=1;host.querySelector('#quranNext').disabled=state.page>=state.maxPage;
  host.querySelector('#quranPageSelect').value=String(state.page);
  host.querySelector('#quranSurahSelect').value=String(first.surah);host.querySelector('#quranJuzSelect').value=String(first.juz);
  var bm=bookmarkList(state.edition);host.querySelector('#quranBookmarkInfo').textContent=bm.length?'العلامات المرجعية المحفوظة: '+bm.length:'لا توجد علامات مرجعية لهذه الرواية بعد';renderBookmarks();
  var tajweedPanel=host.querySelector('#quranTajweedPanel');if(tajweedPanel)tajweedPanel.hidden=false;
  var legend=host.querySelector('.quran-tajweed-legend-items');if(legend)legend.innerHTML=tajweedLegendHtml();
  var tajweedToggle=host.querySelector('#quranTajweedToggle');if(tajweedToggle)tajweedToggle.checked=state.tajweedEnabled;var toggleLabel=host.querySelector('#quranTajweedToggleLabel');if(toggleLabel)toggleLabel.textContent='تفعيل التلوين';var sourceSelect=host.querySelector('#quranTajweedSource');if(sourceSelect){sourceSelect.value=state.tajweedSource;var sourceInfo=tajweedSourceInfo();Array.from(sourceSelect.options).forEach(function(option){option.disabled=!sourceInfo[option.value].available});var sourceStatus=host.querySelector('#quranTajweedSourceStatus');if(sourceStatus)sourceStatus.textContent=tajweedSourceStatus()}renderTajweedRuleOptions();applyTajweedRuleVisibility();var ruleOptions=host.querySelector('#quranTajweedRuleOptions');if(ruleOptions)ruleOptions.hidden=!state.tajweedEnabled;
 }
 async function openEdition(e){
  if(!editions[e])return;state.edition=e;try{localStorage.setItem('noor_quran_edition_v1',e)}catch(_){}try{state.tajweedEnabled=e==='warsh'?(localStorage.getItem('noor_quran_warsh_qte_v1')==='1'):(localStorage.getItem('noor_quran_tajweed_v1')!=='0')}catch(_){state.tajweedEnabled=true}host.querySelector('#quranEdition').value=e;host.querySelector('#quranReadTools').hidden=true;var savedEdition=await get(e);
  if(!savedEdition){progress(e,'حمّلي هذه الرواية أولًا لتفعيل القراءة دون إنترنت',0);return}
  state.rows=savedEdition.rows;state.fontReady=await loadFont(e,savedEdition.font);
  var bm=saved()[e];state.page=bm&&bm.page?bm.page:1;
  var max=Math.max.apply(null,state.rows.map(function(x){return x.page}));state.maxPage=max;var sel=host.querySelector('#quranPageSelect');sel.innerHTML=Array.from({length:max},function(_,i){return '<option value="'+(i+1)+'">'+(i+1)+'</option>'}).join('');
  host.querySelector('#quranSurahSelect').innerHTML=surahOptions();host.querySelector('#quranReadTools').hidden=false;host.querySelector('#quranJuzSelect').innerHTML=Array.from({length:30},function(_,i){return '<option value=\"'+(i+1)+'\">الجزء '+(i+1)+'</option>'}).join('');renderReader();
 }
 function normalizeSearch(s){return String(s||'').normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,' ').trim()}
 function search(q){
  var term=normalizeSearch(q),box=host.querySelector('#quranSearchResults');if(!term){box.innerHTML='';return}
  var found=state.rows.filter(function(x){return normalizeSearch(x.search).includes(term)}).slice(0,40);
  box.innerHTML=found.length?found.map(function(x){return '<button type="button" class="quran-search-result" data-page="'+x.page+'"><b>'+esc(x.surahName)+' · '+x.surah+':'+x.ayah+'</b><span>'+esc(x.text)+'</span></button>'}).join(''):'<div class="muted">لا توجد نتائج في الرواية المحمّلة.</div>';
  box.querySelectorAll('[data-page]').forEach(function(b){b.onclick=function(){state.page=Number(b.dataset.page);renderReader();host.querySelector('#quranSearchResults').innerHTML='';host.querySelector('#quranSearch').value='';host.querySelector('#quranPage').scrollIntoView({behavior:'smooth',block:'start'})}})
 }
  host.innerHTML='<div class="quran-shell"><header class="quran-topbar"><div><b>📖 المصحف الشريف</b><small id="quranEditionLabel">اختاري رواية القراءة</small></div><span class="quran-page-chip" id="quranPageInfo">جاهز للقراءة</span><button class="quran-close" id="quranClose" type="button" aria-label="إغلاق المصحف" title="إغلاق المصحف">×</button></header><details class="quran-settings" id="quranSettings"><summary>⚙ إعدادات القراءة والمصحف <span>الرواية · المظهر · التجويد · التنزيل</span></summary><div class="quran-settings-body"><div class="quran-settings-head"><b>إعدادات المصحف</b><button class="btn soft" id="quranSettingsClose" type="button">إغلاق</button></div><div class="panel quran-download-panel"><div class="row"><div><h3>تنزيل الروايات</h3><p class="muted">حمّلي الرواية مرة واحدة للقراءة دون اتصال.</p></div><span class="chip">مصدر موثوق</span></div><div class="quran-editions">'+Object.keys(editions).map(function(e){return '<article class="quran-edition"><div><b>'+editions[e].label+'</b><small>'+(e==='hafs'?'حفص عن عاصم':'ورش عن نافع')+' · نص عثماني وخط مخصص</small><span class="chip gray" data-status="'+e+'">جارٍ التحقق…</span></div><button class="btn primary" type="button" data-download="'+e+'">تحميل</button><div class="quran-progress" data-progress="'+e+'">لم يتم التنزيل</div></article>'}).join('')+'</div><div class="notice info">بيانات النص والخط من مجمع الملك فهد لطباعة المصحف الشريف، وتحفظ كل رواية بشكل مستقل.</div></div><div class="panel quran-controls" id="quranReadTools" hidden><div class="field two"><label class="fld"><span>الرواية</span><select id="quranEdition"><option value="hafs">حفص عن عاصم</option><option value="warsh">ورش عن نافع</option></select></label><label class="fld"><span>السورة</span><select id="quranSurahSelect"></select></label><label class="fld"><span>الصفحة</span><select id="quranPageSelect"></select></label><label class="fld"><span>الجزء</span><select id="quranJuzSelect"></select></label></div><div class="quran-tajweed-panel" id="quranTajweedPanel"><label class="quran-tajweed-toggle"><input id="quranTajweedToggle" type="checkbox" checked><span id="quranTajweedToggleLabel">تفعيل التلوين</span></label><label class="quran-tajweed-source-select"><span>مصدر الألوان</span><select id="quranTajweedSource"><option value="qte">ألوان QTE</option><option value="dar">ألوان دار المعرفة</option><option value="file">ألوان الملف المعطى</option></select></label><small id="quranTajweedSourceStatus" class="quran-tajweed-source-status" aria-live="polite"></small><div id="quranTajweedRuleOptions" class="quran-rule-options"></div><details class="quran-tajweed-legend"><summary>مفتاح الألوان — '+(state.edition==='warsh'?'علامات QTE — مصدر مستقل عن دار المعرفة':'17 قاعدة عامة')+'</summary><div class="quran-tajweed-legend-items">'+tajweedLegendHtml()+'</div>'+(state.edition==='warsh'?'<small class="quran-tajweed-source">دار المعرفة — من صفحات ورش المطبوعة: مفتاح مرجعي فقط، وليس خريطة تلوين موضعية متحققة.</small>'+darAlMaarifahKeyHtml():'')+'<small>'+(state.edition==='warsh'?'علامات QTE مصدر مستقل عن دار المعرفة ولا تمثل نظام الأحكام الـ28 أو ألوان الطبعة. مفتاح دار المعرفة مرجع بصري فقط؛ لم تتم مطابقة مواضعه حرفياً مع النص.':'قواعد عامة للتجويد، وهي طبقة تعليمية آلية وليست بديلاً عن المصحف المعتمد أو التلقي.')+'</small></details><small class="quran-tajweed-source">'+(state.edition==='warsh'?'علامات ورش الخاصة من حزمة Qiraat Tajweed المثبتة (14,139 موضعاً مشروحاً في بيانات الحزمة؛ ليست مطابقة حرفية لنظام دار المعرفة). حزمة علامات ورش QTE اختيارية ولا تُفعّل إلا بطلب القارئ. لا تُخلط هذه العلامات مع مفتاح دار المعرفة ولا تعني اكتمال تدقيق أحكامه الـ28.':'محرك Quran Tajweed Engine مفتوح المصدر بترخيص MIT.')+'</small></div><label class="fld"><span>لون صفحة المصحف</span><select id="quranPageTheme"><option value="paper">ورقي دافئ</option><option value="white">أبيض</option><option value="green">أخضر هادئ</option><option value="night">ليلي داكن</option></select></label><label class="fld"><span>البحث في الآيات</span><input id="quranSearch" type="search" placeholder="كلمة أو جزء من آية"></label><div id="quranSearchResults" class="quran-search-results"></div><div class="quran-tool-actions"><button class="btn soft" id="quranPrev" type="button">السابق</button><button class="btn soft" id="quranNext" type="button">التالي</button><button class="btn soft" id="quranSmaller" type="button">A−</button><button class="btn soft" id="quranLarger" type="button">A+</button><button class="btn soft" id="quranDark" type="button">ليلي</button><button class="btn soft" id="quranBookmark" type="button">حفظ الموضع</button><button class="btn soft" id="quranCopy" type="button">نسخ الآية</button><button class="btn soft" id="quranStop" type="button">إيقاف الصوت</button></div><p class="muted" id="quranBookmarkInfo"></p><div class="quran-extra-tools"><button class="btn soft" id="quranShowBookmarks" type="button">العلامات المرجعية</button><button class="btn soft" id="quranShareAyah" type="button">مشاركة الآية</button></div><div id="quranBookmarksList" class="quran-search-results" hidden></div><label class="fld"><span>ملاحظتي على الآية المحددة</span><textarea id="quranNoteText" rows="2" maxlength="500" placeholder="اكتبي فائدة أو تدبراً أو ملاحظة للحفظ"></textarea></label><button class="btn soft" id="quranSaveNote" type="button">حفظ الملاحظة محلياً</button><div class="quran-study-panel"><b>الترجمة والتفسير (يتطلبان الإنترنت)</b><button class="btn soft" id="quranLoadStudy" type="button">تحميل خيارات التفسير والترجمة</button><div class="field two"><label class="fld"><span>الترجمة</span><select id="quranTranslationSelect"><option value="">اختيار ترجمة</option></select></label><label class="fld"><span>التفسير</span><select id="quranTafsirSelect"><option value="">اختيار تفسير</option></select></label></div><div id="quranStudyInfo" class="muted" aria-live="polite">حددي آية ثم اختاري ترجمة أو تفسيراً.</div></div><div class="quran-audio-panel"><b>استماع للآية (اتصال بالإنترنت)</b><div class="field two"><label class="fld"><span>القارئ</span><select id="quranReciter"><option value="ar.alafasy">مشاري العفاسي</option><option value="ar.husary">محمود خليل الحصري</option><option value="ar.minshawi">محمد صديق المنشاوي</option><option value="ar.sudais">عبدالرحمن السديس</option><option value="ar.shuraim">سعود الشريم</option><option value="ar.abdulbasit">عبد الباسط عبد الصمد</option></select></label><label class="fld"><span>تكرار الآية</span><select id="quranAudioRepeat"><option value="1">مرة واحدة</option><option value="3">3 مرات</option><option value="5">5 مرات</option><option value="10">10 مرات</option></select></label></div><div class="quran-extra-tools"><button class="btn primary" id="quranPlayAyah" type="button">استمع للآية المحددة</button><button class="btn soft" id="quranStopAudio" type="button">إيقاف التلاوة</button><button class="btn soft" id="quranMemorizeToggle" type="button">وضع الحفظ: إخفاء الآيات</button></div><audio id="quranAudio" controls preload="none"></audio><small class="muted">التلاوة عبر AlQuran Cloud. التلاوات المتاحة هنا لا تُعدّ دليلاً على مطابقة رواية ورش؛ استخدميها للمراجعة الصوتية فقط بعد التأكد من الرواية.</small></div></div></div></details><main class="quran-reading-area"><div id="quranPage" class="quran-page" aria-live="polite"><div class="quran-empty">اختاري رواية حفص أو ورش من الإعدادات، ثم حمّليها لبدء القراءة.</div></div><p id="quranFeedback" class="muted" role="status"></p><div class="notice info quran-reading-hint">المسّي الآية لتحديدها وسماعها وحفظ موضع القراءة. لكل رواية موضع محفوظ مستقل.</div></main><nav class="quran-bottom-bar" aria-label="أدوات المصحف"><button id="quranBarPrev" type="button" aria-label="الصفحة السابقة">‹<small>السابق</small></button><button id="quranBarIndex" type="button" aria-label="فهرس السور">☷<small>الفهرس</small></button><button id="quranBarBookmark" type="button" aria-label="حفظ الموضع">☆<small>حفظ</small></button><button id="quranBarSearch" type="button" aria-label="البحث">⌕<small>بحث</small></button><button id="quranBarSettings" type="button" aria-label="إعدادات المصحف">⚙<small>الإعدادات</small></button><button id="quranBarNext" type="button" aria-label="الصفحة التالية">›<small>التالي</small></button></nav></div>';
 Object.keys(editions).forEach(status);
 var closeButton=host.querySelector('#quranClose');
 if(closeButton){closeButton.style.display=(window.AndroidUsage&&typeof AndroidUsage.isBubbleOverlay==='function'&&AndroidUsage.isBubbleOverlay())?'grid':'none';closeButton.onclick=function(){if(window.AndroidUsage&&typeof AndroidUsage.closeQuranReader==='function')AndroidUsage.closeQuranReader();else document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'more'}))}}
 host.querySelectorAll('[data-download]').forEach(function(b){b.onclick=function(){download(b.dataset.download)}});
 host.querySelector('#quranEdition').onchange=function(){openEdition(this.value);host.querySelector('#quranSettings').open=false};
 var pageThemeSelect=host.querySelector('#quranPageTheme');if(pageThemeSelect){pageThemeSelect.value=state.pageTheme;pageThemeSelect.onchange=function(){state.pageTheme=this.value;try{localStorage.setItem('noor_quran_page_theme_v1',state.pageTheme)}catch(_){}applyPageTheme()}}
 host.querySelector('#quranSettingsClose').onclick=function(){host.querySelector('#quranSettings').open=false};
 host.querySelector('#quranBarPrev').onclick=function(){if(state.page>1){state.page--;renderReader();host.querySelector('#quranPage').scrollTop=0}};
 host.querySelector('#quranBarNext').onclick=function(){if(state.page<state.maxPage){state.page++;renderReader();host.querySelector('#quranPage').scrollTop=0}};
 host.querySelector('#quranBarIndex').onclick=function(){host.querySelector('#quranSettings').open=true;host.querySelector('#quranSurahSelect').focus()};
 host.querySelector('#quranBarBookmark').onclick=function(){var x=state.selectedAyah||pageRows()[0];if(x)saveBookmark(x)};
 host.querySelector('#quranBarSearch').onclick=function(){host.querySelector('#quranSettings').open=true;host.querySelector('#quranSearch').focus()};
 host.querySelector('#quranBarSettings').onclick=function(){host.querySelector('#quranSettings').open=!host.querySelector('#quranSettings').open};
 var sourceSelect=host.querySelector('#quranTajweedSource');if(sourceSelect){sourceSelect.value=state.tajweedSource;sourceSelect.onchange=function(){var next=this.value,available=tajweedSourceInfo();if(!available[next]||!available[next].available){this.value=state.tajweedSource;toast(tajweedSourceStatus());return}try{localStorage.setItem('noor_quran_tajweed_enabled_v1_'+state.edition+'_'+state.tajweedSource,state.tajweedEnabled?'1':'0')}catch(_){}state.tajweedSource=next;try{localStorage.setItem('noor_quran_tajweed_source_v1',next)}catch(_){}try{var saved=localStorage.getItem('noor_quran_tajweed_enabled_v1_'+state.edition+'_'+next);state.tajweedEnabled=saved===null?(next==='qte'?(state.edition==='warsh'?initialWarshQte:initialTajweed):true):saved==='1'}catch(_){}renderReader()}}
 var tajweedToggle=host.querySelector('#quranTajweedToggle');if(tajweedToggle){tajweedToggle.checked=state.tajweedEnabled;tajweedToggle.onchange=function(){state.tajweedEnabled=!!this.checked;try{localStorage.setItem('noor_quran_tajweed_enabled_v1_'+state.edition+'_'+state.tajweedSource,state.tajweedEnabled?'1':'0');if(state.tajweedSource==='qte')localStorage.setItem(state.edition==='warsh'?'noor_quran_warsh_qte_v1':'noor_quran_tajweed_v1',state.tajweedEnabled?'1':'0')}catch(_){}var ruleOptions=host.querySelector('#quranTajweedRuleOptions');if(ruleOptions)ruleOptions.hidden=!state.tajweedEnabled;renderReader()}}
 host.querySelector('#quranPrev').onclick=function(){if(state.page>1){state.page--;renderReader()}};
 host.querySelector('#quranNext').onclick=function(){if(state.page<state.maxPage){state.page++;renderReader()}};
 host.querySelector('#quranPageSelect').onchange=function(){state.page=Number(this.value);renderReader()};
 host.querySelector('#quranSurahSelect').onchange=function(){var n=Number(this.value),x=state.rows.find(function(r){return r.surah===n});if(x){state.page=x.page;renderReader()}};
 host.querySelector('#quranJuzSelect').onchange=function(){var n=Number(this.value),x=state.rows.find(function(r){return r.juz===n});if(x){state.page=x.page;renderReader()}};
 host.querySelector('#quranSmaller').onclick=function(){state.fontSize=Math.max(18,state.fontSize-2);renderReader()};
 host.querySelector('#quranLarger').onclick=function(){state.fontSize=Math.min(42,state.fontSize+2);renderReader()};
 host.querySelector('#quranDark').onclick=function(){state.dark=!state.dark;host.classList.toggle('quran-dark',state.dark);this.textContent=state.dark?'نهاري':'ليلي'};
 host.querySelector('#quranBookmark').onclick=function(){var x=state.selectedAyah||pageRows()[0];if(x)saveBookmark(x)};
 host.querySelector('#quranShowBookmarks').onclick=function(){var box=host.querySelector('#quranBookmarksList');box.hidden=!box.hidden;if(!box.hidden)renderBookmarks()};
 host.querySelector('#quranShareAyah').onclick=shareSelectedAyah;
 host.querySelector('#quranSaveNote').onclick=saveAyahNote;
 host.querySelector('#quranPlayAyah').onclick=playSelectedAyah;host.querySelector('#quranStopAudio').onclick=function(){var a=host.querySelector('#quranAudio');if(a){a.pause();a.currentTime=0}};host.querySelector('#quranMemorizeToggle').onclick=toggleMemorize;host.querySelector('#quranTranslationSelect').onchange=loadAyahStudy;host.querySelector('#quranTafsirSelect').onchange=loadAyahStudy;host.querySelector('#quranLoadStudy').onclick=loadStudyEditions;
 host.querySelector('#quranCopy').onclick=function(){if(!state.selectedAyah){toast('حددي آية أولًا');return}if(window.AndroidUsage&&typeof AndroidUsage.copyText==='function')AndroidUsage.copyText(state.selectedAyah.text);else if(navigator.clipboard)navigator.clipboard.writeText(state.selectedAyah.text).then(function(){toast('تم نسخ الآية')}).catch(function(){toast('تعذر النسخ على هذا الجهاز')})};
 host.querySelector('#quranStop').onclick=function(){try{window.AndroidUsage&&AndroidUsage.stopAssistantSpeech&&AndroidUsage.stopAssistantSpeech()}catch(_){}};
 host.querySelector('#quranSearch').oninput=function(){search(this.value)};
 var swipeStart=null;host.querySelector('#quranPage').addEventListener('touchstart',function(e){if(e.touches&&e.touches.length===1)swipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});host.querySelector('#quranPage').addEventListener('touchend',function(e){if(!swipeStart||!e.changedTouches||!e.changedTouches.length)return;var dx=e.changedTouches[0].clientX-swipeStart.x,dy=e.changedTouches[0].clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.25){if(dx<0&&state.page<state.maxPage)state.page++;else if(dx>0&&state.page>1)state.page--;renderReader();host.querySelector('#quranPage').scrollTop=0}},{passive:true});
 host.querySelector('#quranPage').addEventListener('click',function(e){var el=e.target.closest('[data-ayah]');if(!el)return;var x=state.rows.find(function(r){return r.surah===Number(el.dataset.surah)&&r.ayah===Number(el.dataset.ayah)});if(!x)return;if(host.querySelector('#quranPage').classList.contains('quran-memorize-hidden')){el.classList.toggle('memorize-revealed');return}host.querySelectorAll('.quran-verse.selected').forEach(function(v){v.classList.remove('selected')});el.classList.add('selected');state.selectedAyah=x;var notes=ayahNotes(),note=notes[state.edition+':'+x.surah+':'+x.ayah];host.querySelector('#quranNoteText').value=note?note.note:'';loadAyahStudy();if(window.AndroidUsage&&typeof AndroidUsage.speakDisplayedAyah==='function'){try{AndroidUsage.speakDisplayedAyah('الآية: '+x.text)}catch(_){}}saveBookmark(x)});
 function setQuranImmersive(enabled){document.body.classList.toggle('quran-immersive',!!enabled);try{if(window.AndroidUsage&&typeof AndroidUsage.setQuranImmersive==='function')AndroidUsage.setQuranImmersive(!!enabled)}catch(_){}}
  window.NOOR_QURAN_BACK=function(){var settings=host.querySelector('#quranSettings');if(settings&&settings.open){settings.open=false;return true}setQuranImmersive(false);document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'more'}));return true};
  document.addEventListener('alislah:tab',function(e){setQuranImmersive(e.detail==='quran');if(e.detail==='quran'){Object.keys(editions).forEach(status);host.querySelector('#quranEdition').value=state.edition;isDownloaded(state.edition).then(function(ok){if(ok)openEdition(state.edition);else{host.querySelector('#quranReadTools').hidden=true;host.querySelector('#quranSettings').open=true;host.querySelector('#quranPage').style.display='none'}})}});
})();
