/* Offline Quran reader: separate KFGQPC Hafs and Warsh editions, each stored in IndexedDB. */
(function(){
 'use strict';
 var host=document.getElementById('quranReader');
 if(!host)return;
 var editions={
  hafs:{label:'حفص عن عاصم',data:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/data/hafsData_v18.json',font:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/hafs/font/hafs.18.woff2',fontName:'NoorHafs',expected:6236},
  warsh:{label:'ورش عن نافع',data:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/data/warshData_v10.json',font:'https://cdn.jsdelivr.net/gh/thetruetruth/quran-data-kfgqpc@main/warsh/font/warsh.10.woff2',fontName:'NoorWarsh',expected:6214}
 };
 // One-time recovery for installs where an earlier build persisted a disabled Tajweed flag while the color UI was not visible.
 try{if(localStorage.getItem('noor_quran_tajweed_color_recovery_v1')!=='1'){localStorage.setItem('noor_quran_tajweed_v1','1');localStorage.setItem('noor_quran_warsh_qte_v1','1');localStorage.setItem('noor_quran_tajweed_color_recovery_v1','1')}}catch(_){}
 var initialTajweed=true;try{initialTajweed=localStorage.getItem('noor_quran_tajweed_v1')!=='0'}catch(_){}
 var initialWarshQte=true;try{initialWarshQte=localStorage.getItem('noor_quran_warsh_qte_v1')!=='0'}catch(_){}
 var initialEdition='hafs';try{var savedEdition=localStorage.getItem('noor_quran_edition_v1');if(savedEdition==='warsh'||savedEdition==='hafs')initialEdition=savedEdition}catch(_){}
 var initialPageTheme='paper';try{var storedPageTheme=localStorage.getItem('noor_quran_page_theme_v1');if(['paper','white','green','night','classic'].indexOf(storedPageTheme)>=0)initialPageTheme=storedPageTheme}catch(_){}
 var initialPalette='given';try{var savedPalette=localStorage.getItem('noor_quran_tajweed_palette_v1');if(['qte','given','dar'].indexOf(savedPalette)>=0)initialPalette=savedPalette}catch(_){}
 var initialWarshDar=true;try{initialWarshDar=localStorage.getItem('noor_quran_warsh_dar_v1')!=='0'}catch(_){}
 function readSetting(key,fallback,allowed){try{var v=localStorage.getItem(key);return allowed.indexOf(v)>=0?v:fallback}catch(_){return fallback}}
 var initialFontSize=Number(readSetting('noor_quran_font_size_v1','25',['18','19','20','21','22','23','24','25','26','27','28','29','30','31','32','33','34','35','36','37','38','39','40','41','42']))||25;
 var initialReciter=readSetting('noor_quran_reciter_v1','ar.alafasy',['ar.alafasy','ar.husary','ar.minshawi','ar.sudais','ar.shuraim','ar.abdulbasit']);
 var initialRepeat=readSetting('noor_quran_audio_repeat_v1','1',['1','3','5','10']);
 var initialAudioSpeed=readSetting('noor_quran_audio_speed_v1','1',['0.75','1','1.25','1.5']);
 var initialFontMode=readSetting('noor_quran_font_mode_v1','mushaf',['mushaf','system']);
 var initialLayoutMode=readSetting('noor_quran_layout_mode_v1','printed',['printed','optimized','current']);
 var editionOpenRequest=0;
  var state={edition:initialEdition,page:1,maxPage:604,fontSize:initialFontSize,dark:false,pageTheme:initialPageTheme,fontMode:initialFontMode,rows:[],fontReady:false,selectedAyah:null,tajweedEnabled:initialEdition==='warsh'?(initialPalette==='dar'?initialWarshDar:initialWarshQte):initialTajweed,tajweedPalette:initialPalette,layoutMode:initialLayoutMode};
 var quranAudioPanel=null,warshRecitersBox=null;
 function updateWarshReciterVisibility(){var isWarsh=state.edition==='warsh';if(quranAudioPanel)quranAudioPanel.hidden=isWarsh;if(warshRecitersBox)warshRecitersBox.hidden=!isWarsh}
 var lastReaderWidth=0,responsiveLayoutFrame=0,pageRenderCache=new Map(),wordWidthCache=new Map(),pageRowsIndex=Object.create(null);
 var quranAudio=null,audioRepeatRemaining=1,audioSurahRepeatRemaining=1,audioQueue=[],audioQueueIndex=0,audioMode='idle',studyEditionsLoaded=false,mediaSessionAudioBound=false,mediaSessionCurrentRow=null,mediaSessionCurrentReciter='';
 var autoScrollFrame=0,autoScrollLast=0,autoScrollEndSince=0,autoScrollActive=false,autoScrollWakeLock=null,quranSleepTimeout=0,quranSleepDeadline=0;
 var sheetMode='index',sheetTab={index:'s',marks:'b'},shownPage=0,dwellTimer=null,KEY_KHATMA='noor_quran_khatma_v1';
 var HIZB_STARTS=[[1,1],[2,75],[2,141],[2,201],[2,251],[3,15],[3,91],[3,171],[4,24],[4,86],[4,147],[5,25],[5,84],[6,37],[6,112],[7,4],[7,87],[7,171],[8,41],[9,34],[9,94],[10,26],[11,6],[11,83],[12,53],[13,21],[15,1],[16,51],[17,1],[17,99],[18,74],[20,1],[21,1],[22,1],[23,1],[24,21],[25,21],[26,111],[27,58],[28,51],[29,46],[31,21],[33,31],[34,24],[36,27],[37,145],[39,31],[40,41],[41,46],[43,23],[46,1],[48,18],[51,31],[55,1],[58,1],[62,1],[67,1],[72,1],[78,1],[87,1]];
 var pinnedSurahs=[];try{var savedPins=JSON.parse(localStorage.getItem('noor_quran_pinned_surahs_v1')||'[]');if(Array.isArray(savedPins))pinnedSurahs=savedPins.map(Number).filter(function(n){return Number.isInteger(n)&&n>=1&&n<=114}).filter(function(n,i,a){return a.indexOf(n)===i})}catch(_){}
 var warshTajweed=window.NOOR_WARSH_TAJWEED||null,givenWarshTajweed=window.NOOR_GIVEN_WARSH_TAJWEED||null,warshLegendByCode={},givenWarshLegendByCode={};
 var darPublisherMap=window.NOOR_DAR_ALMAARIFAH_WARSH_MAP||null,darMapByAyah=Object.create(null),darMapCountsByPage=Object.create(null);
 var darRuleSwitches=Object.create(null),DAR_RULE_SWITCH_KEY='noor_quran_dar_rule_switches_v1';
 try{var savedDarSwitches=JSON.parse(localStorage.getItem(DAR_RULE_SWITCH_KEY)||'{}');if(savedDarSwitches&&typeof savedDarSwitches==='object')darRuleSwitches=savedDarSwitches}catch(_){}
 var DAR_RULE_ALIAS={r01:'wheel11',r02:'wheel15',r03:'wheel19',r04:'wheel22',r05:'wheel18',r06:'wheel27',r07:'wheel22',r08:'wheel19',r09:'wheel27',r10:'wheel20',r11:'wheel21',r12:'wheel08',r13:'wheel06',r14:'wheel05',r15:'wheel04',r16:'wheel03',r17:'wheel02',r18:'wheel01',r19:'wheel09',r20:'wheel28',r21:'wheel16',r22:'wheel17',r23:'wheel23',r24:'wheel25',r25:'wheel26',r26:'wheel25',r27:'wheel25',r28:'wheel24'};
 function darSwitchId(rule){return DAR_RULE_ALIAS[rule]||rule}
 function isDarRuleOn(rule){var key=darSwitchId(String(rule));return !Object.prototype.hasOwnProperty.call(darRuleSwitches,key)||darRuleSwitches[key]!==false}
 function saveDarRuleSwitches(){try{localStorage.setItem(DAR_RULE_SWITCH_KEY,JSON.stringify(darRuleSwitches))}catch(_){}}
 function darLegendHtml(catalog){
  if(!catalog||!Array.isArray(catalog.rules))return '<span class="quran-tajweed-legend-item">تعذر تحميل فهرس دار المعرفة</span>';
  return '<div class="qtj-presets"><button type="button" data-dar-preset="all">الكل</button><button type="button" data-dar-preset="none">بلا تلوين</button></div><div class="qtj-grid">'+catalog.rules.map(function(rule){return '<button type="button" class="qtj-chip" data-dar-toggle="'+esc(rule.id)+'" aria-pressed="'+isDarRuleOn(rule.id)+'"><i style="background:'+esc(rule.color)+'"></i>'+esc(rule.name)+'</button>'}).join('')+'</div>';
 }
 if(darPublisherMap&&Array.isArray(darPublisherMap.locations)){darPublisherMap.locations.forEach(function(loc){var key=String(loc[0])+':'+String(loc[1]);(darMapByAyah[key]||(darMapByAyah[key]=[])).push(loc);var page=Number(loc[10])||0;if(page)darMapCountsByPage[page]=(darMapCountsByPage[page]||0)+1})}
 var warshLetterMap=window.NOOR_WARSH_LETTER_MAP||null,warshMapCountsByPage=Object.create(null);if(warshLetterMap&&Array.isArray(warshLetterMap.locations)){warshLetterMap.locations.forEach(function(loc){var first=Number(loc[0])||0,last=Number(loc[1])||first;if(first)for(var p=first;p<=last;p++)warshMapCountsByPage[p]=(warshMapCountsByPage[p]||0)+1})}
 if(warshTajweed&&Array.isArray(warshTajweed.legend)){warshTajweed.legend.forEach(function(entry){warshLegendByCode[entry.code]=entry})}
 if(givenWarshTajweed&&Array.isArray(givenWarshTajweed.legend)){givenWarshTajweed.legend.forEach(function(entry){givenWarshLegendByCode[entry.code]=entry})}
 var DB='noor-quran-offline-v1',STORE='editions';
 var syncChannel=null,downloadOwner='noor-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 try{if('BroadcastChannel' in window){syncChannel=new BroadcastChannel('noor-quran-sync-v1');syncChannel.onmessage=function(ev){receiveSync(ev.data)}}}catch(_){}
 function publishSync(data){data=Object.assign({at:Date.now(),owner:downloadOwner},data||{});try{if(syncChannel)syncChannel.postMessage(data)}catch(_){}try{localStorage.setItem('noor_quran_sync_event',JSON.stringify(data))}catch(_){}}
 function receiveSync(data){if(!data||data.owner===downloadOwner)return;var e=data.edition;if(!editions[e])return;
  if(data.type==='start'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=true;progress(e,'جارٍ التحميل في نافذة أخرى…',0)}
  else if(data.type==='progress'){progress(e,data.message||'جارٍ التحميل…',data.percent||0)}
  else if(data.type==='done'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=false;progress(e,data.message||'اكتمل التنزيل — متاح في التطبيق والفقاعة',100);status(e);if(document.visibilityState!=='hidden'&&host.querySelector('#quranEdition')&&host.querySelector('#quranEdition').value===e){openEdition(e)}}
  else if(data.type==='error'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=false;progress(e,data.message||'تعذّر التنزيل في النافذة الأخرى',0);status(e)}
  else if(data.type==='removed'){var b=host.querySelector('[data-download="'+e+'"]');if(b)b.disabled=false;progress(e,data.message||'حُذفت النسخة من نافذة أخرى',0);status(e)}
 }
 window.addEventListener('storage',function(ev){if(ev.key==='noor_quran_sync_event'&&ev.newValue){try{receiveSync(JSON.parse(ev.newValue))}catch(_){}}});
 document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'){Object.keys(editions).forEach(status)}});

 function db(){return new Promise(function(resolve,reject){var q=indexedDB.open(DB,1);q.onupgradeneeded=function(){q.result.createObjectStore(STORE)};q.onsuccess=function(){resolve(q.result)};q.onerror=function(){reject(q.error)}})}
 function get(key){return db().then(function(d){return new Promise(function(resolve,reject){var q=d.transaction(STORE).objectStore(STORE).get(key);q.onsuccess=function(){resolve(q.result||null);d.close()};q.onerror=function(){d.close();reject(q.error)}})})}
 function removeEditionData(key){return db().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 function put(key,value){return db().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(STORE,'readwrite');tx.objectStore(STORE).put(value,key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function normalize(x,edition){var pageMatch=String(x.page||'1').match(/^(\d+)(?:-(\d+))?$/),page=pageMatch?Number(pageMatch[1]):parseInt(String(x.page||'1'),10)||1,pageEnd=pageMatch&&pageMatch[2]?Number(pageMatch[2]):page;return {id:Number(x.id)||0,surah:Number(x.sora||x.sura_no||x.sora_no)||1,surahName:String(x.sora_name_ar||x.sura_name_ar||''),ayah:Number(x.aya_no)||1,page:page,pageEnd:pageEnd,juz:Number(x.jozz)||1,lineStart:Number(x.line_start)||0,lineEnd:Number(x.line_end)||0,text:String(x.aya_text||''),search:String(x.aya_text_emlaey||x.aya_text||'').replace(/[ًٌٍَُِّْٰۭٓۡۢـ]/g,'')}}

 function warshIsBase(cp){return (cp>=0x0621&&cp<=0x063a)||(cp>=0x0641&&cp<=0x064a)||cp===0x0671||cp===0x06d2||cp===0x06cc}
 function warshIsMark(cp){return (cp>=0x0610&&cp<=0x061a)||(cp>=0x064b&&cp<=0x065f)||cp===0x0670||(cp>=0x06d6&&cp<=0x06ed)||(cp>=0x08d3&&cp<=0x08ff)}
 // Display-only compatibility for the official KFGQPC Warsh font. Keep stored
 // Quran text, search indexing, selection, and copying completely unchanged.
 function fixWarshKfgqpcDisplay(text){return String(text==null?'':text).replace(/ئْ/g,'يْـٔ')}
 function warshClusters(word){
  var chars=Array.from(String(word)),out=[];
  for(var i=0;i<chars.length;i++){
   var cp=chars[i].codePointAt(0),next=chars[i+1];
   // Keep the KFGQPC Warsh hamza carrier attached to yeh+sukun; otherwise the
   // font may suppress the yeh glyph when tajweed spans split the word.
   if(cp===0x0640&&next==='ٔ'&&out.length&&/يْ$/.test(out[out.length-1].text)){
    out[out.length-1].text+=chars[i]+next;i++;
    while(i+1<chars.length&&warshIsMark(chars[i+1].codePointAt(0)))out[out.length-1].text+=chars[++i];
    continue;
   }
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
 // The uploaded palette is resolved from the full 33-rule palette table in quran-tajweed-extra.js.
 var tajweedRuleNames={lamShamsiyah:'لام شمسية',droppedLetter:'حرف غير منطوق',hamzatWaslSilent:'همزة وصل',idghamBilaGhunnah:'إدغام بلا غنة',idghamGhunnah:'إدغام بغنة',generalGhunnah:'غنة',ikhfaaLight:'إخفاء مرقق',ikhfaaHeavy:'إخفاء مفخم',iqlaab:'إقلاب',qalqalah:'قلقلة',tafkhim:'تفخيم',maddNatural:'مد طبيعي',maddNaturalMiniature:'مد طبيعي صغير',maddSukoon:'مد عارض للسكون',maddSeparated:'مد منفصل',maddConnected:'مد متصل',maddNecessary:'مد لازم'};
 var hafsRuleSwitches=Object.create(null),HAFS_RULE_SWITCH_KEY='noor_quran_hafs_rule_switches_v1';
 try{var savedHafsSwitches=JSON.parse(localStorage.getItem(HAFS_RULE_SWITCH_KEY)||'{}');if(savedHafsSwitches&&typeof savedHafsSwitches==='object')hafsRuleSwitches=savedHafsSwitches}catch(_){}
 function isHafsRuleOn(rule){return !Object.prototype.hasOwnProperty.call(hafsRuleSwitches,rule)||hafsRuleSwitches[rule]!==false}
 function saveHafsRuleSwitches(){try{localStorage.setItem(HAFS_RULE_SWITCH_KEY,JSON.stringify(hafsRuleSwitches))}catch(_){}}
 function hafsLegendHtml(){return '<div class="qtj-presets"><button type="button" data-hafs-preset="all">الكل</button><button type="button" data-hafs-preset="none">بلا تلوين</button></div><div class="qtj-grid">'+Object.keys(tajweedRuleNames).map(function(rule){return '<button type="button" class="qtj-chip" data-hafs-toggle="'+esc(rule)+'" aria-pressed="'+isHafsRuleOn(rule)+'"><i class="quran-tajweed-swatch quran-tajweed-'+esc(rule)+'"></i>'+esc(tajweedRuleNames[rule])+'</button>'}).join('')+'</div>'};

 function tajweedLegendHtml(){
  if(state.edition==='warsh'){
   if(state.tajweedPalette==='qte'&&warshTajweed&&Array.isArray(warshTajweed.legend)&&window.NOOR_TAJWEED_EXTRA){
    return window.NOOR_TAJWEED_EXTRA.legendHtml('qte');
   }
   if(state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA)return window.NOOR_TAJWEED_EXTRA.legendHtml('warsh');
   if(state.tajweedPalette==='dar'){
    var darCatalog=window.NOOR_DAR_ALMAARIFAH_WARSH_CATALOG;
    if(darCatalog&&Array.isArray(darCatalog.rules))return darLegendHtml(darCatalog);
    return '<span class="quran-tajweed-legend-item">تعذر تحميل فهرس دار المعرفة</span>';
   }

   return '';
  }
  return hafsLegendHtml();
 }
 function tajweedPhoneLegendHtml(){
  // The provided-file settings legend contains interactive group controls. The
  // reading dock must show only clean color/name chips, never nested controls.
  if(state.edition==='warsh'&&state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA){
   var holder=document.createElement('div');
   holder.innerHTML=window.NOOR_TAJWEED_EXTRA.legendHtml('warsh');
   return Array.prototype.map.call(holder.querySelectorAll('.qtj-chip'),function(chip){
    var rule=chip.getAttribute('data-qtj')||'';
    if(!/^[a-zA-Z0-9_-]+$/.test(rule))return '';
    return '<span class="quran-tajweed-legend-item"><i class="quran-tajweed-swatch" style="background:var(--k-'+rule+')"></i>'+esc(chip.textContent.trim())+'</span>';
   }).join('');
  }
  return tajweedLegendHtml();
 }
 function addTajweedMark(marks,index,rule){if(!rule)return;var current=marks[index];if(!current)marks[index]=[rule];else{if(!Array.isArray(current))current=marks[index]=[current];if(current.indexOf(rule)<0)current.push(rule)}}
 function applyWarshAnnotationMap(text,surah,ayah,marks){
  var data=state.tajweedPalette==='given'?givenWarshTajweed:warshTajweed;
  var legend=state.tajweedPalette==='given'?givenWarshLegendByCode:warshLegendByCode;
  if(!data||!data.rules)return;
  var verse=data.rules[String(surah)]&&data.rules[String(surah)][String(ayah)]||{},re=/\s+|[^\s]+/gu,match,wordIndex=0;
  while((match=re.exec(text))){
   var token=match[0];
   if(/^\s+$/u.test(token)||/^[٠-٩۰-۹0-9]+$/u.test(token))continue;
   var clusters=warshClusters(token),ranges=verse[String(wordIndex)]||[],offset=match.index;
   ranges.forEach(function(range){
    var entry=legend[range[0]];if(!entry)return;
    var first=Number(range[1]),last=Number(range[2]),cursor=0,localLetterIndex=0;
    if(first<0){first=0;last=999}
    clusters.forEach(function(cluster){
     var start=offset+cursor,end=start+cluster.text.length;
     if(cluster.letter&&localLetterIndex>=first&&localLetterIndex<=last){for(var p=start;p<end;p++)addTajweedMark(marks,p,entry.rule)}
     if(cluster.letter)localLetterIndex++;cursor+=cluster.text.length;
    });
   });
   wordIndex++;
  }
 }
function darWheelForEngineRule(rule){
  var map={
   madd_leen:'wheel01',maddSukoon:'wheel02',maddSeparated:'wheel04',maddConnected:'wheel05',maddNecessary:'wheel08',
   maddNatural:'wheel10',maddNaturalMiniature:'wheel10',silah_meem:'wheel03',maddIwad:'wheel10',madd_badal:'wheel28',
   idghamBilaGhunnah:'wheel15',idghamMutajanisayn:'wheel16',idghamMutaqaribayn:'wheel17',idgham:'wheel15',
   iqlaab:'wheel18',ikhfaaLight:'wheel19',ikhfaaHeavy:'wheel19',generalGhunnah:'wheel20',idghamGhunnah:'wheel22',
   tafkhim:'wheel25',lam_mughallazah:'wheel25',qalqalah:'wheel24',raa_muraqqaqah:'wheel26',izhar:'wheel27',
   idghamMutamathilayn:'wheel23',lamShamsiyyah:'wheel11',lamShamsiyyahSilent:'wheel11',hamzatWaslSilent:'wheel13',
   alifTafriq:'wheel12',khilaf_harf:'wheel14',taqlil:'wheel14'
  };
  return map[String(rule)]||null;
 }
 function darAutomaticMarks(text,surah,ayah){
  var marks=Object.create(null),spans=[];
  try{if(window.NOOR_TAJWEED_ENGINE&&typeof window.NOOR_TAJWEED_ENGINE.tajweedSpans==='function')spans=window.NOOR_TAJWEED_ENGINE.tajweedSpans(text,{surahId:surah,ayahId:ayah})||[]}catch(_){}
  spans.forEach(function(span){var wheel=darWheelForEngineRule(span.category);if(!wheel||!isDarRuleOn(wheel))return;for(var p=span.start;p<span.end;p++)marks[p]=wheel});
  var verse=warshTajweed&&warshTajweed.rules&&warshTajweed.rules[String(surah)]&&warshTajweed.rules[String(surah)][String(ayah)]||{};
  var re=/\\s+|[^\\s]+/gu,match,wordIndex=0;
  while((match=re.exec(text))){
   var token=match[0];if(/^\\s+$/u.test(token)||/^[٠-٩۰-۹0-9]+$/u.test(token))continue;
   var clusters=warshClusters(token),ranges=verse[String(wordIndex)]||[];
   ranges.forEach(function(range){
    var entry=warshLegendByCode[range[0]],wheel=entry&&darWheelForEngineRule(entry.rule);
    if(!wheel||!isDarRuleOn(wheel))return;
    var first=Number(range[1]),last=Number(range[2]),cursor=0,letter=0;if(first<0){first=0;last=999}
    clusters.forEach(function(cluster){var offset=match.index+cursor;if(cluster.letter&&letter>=first&&letter<=last)for(var p=offset;p<offset+cluster.text.length;p++)marks[p]=wheel;if(cluster.letter)letter++;cursor+=cluster.text.length});
   });
   wordIndex++;
  }
  return marks;
 }
 function renderDarAlMaarifahText(sourceText,displayText,surah,ayah){
  var locations=darMapByAyah[String(surah)+':'+String(ayah)]||[];
  var sourceParts=String(sourceText).split(/(\\s+)/u),displayParts=String(displayText).split(/(\\s+)/u);
  if(sourceParts.length!==displayParts.length)return esc(displayText);
  var autoMarks=darAutomaticMarks(String(sourceText),surah,ayah),catalog=window.NOOR_DAR_ALMAARIFAH_WARSH_CATALOG;
  var ruleById=Object.create(null);if(catalog&&Array.isArray(catalog.rules))catalog.rules.forEach(function(rule){ruleById[rule.id]=rule});
  var wordIndex=0,absoluteOffset=0;
  return sourceParts.map(function(sourcePart,partIndex){
   var shownPart=displayParts[partIndex]||sourcePart,partOffset=absoluteOffset;
   if(!sourcePart||/^\\s+$/u.test(sourcePart)){absoluteOffset+=sourcePart.length;return esc(shownPart)}
   if(/^[٠-٩۰-۹0-9]+$/u.test(sourcePart)){absoluteOffset+=sourcePart.length;return esc(shownPart)}
   var currentWord=wordIndex++,hits=locations.filter(function(loc){return Number(loc[2])===currentWord&&loc[8]===sourcePart&&isDarRuleOn(String(loc[6]));});
   var originalCount=warshClusters(sourcePart).filter(function(x){return x.letter}).length,displayClusters=warshClusters(shownPart),displayCount=displayClusters.filter(function(x){return x.letter}).length;
   absoluteOffset+=sourcePart.length;
   if(originalCount!==displayCount)return esc(shownPart);
   var byLetter=Object.create(null),conflicts=Object.create(null);
   hits.forEach(function(loc){for(var n=Number(loc[3]);n<=Number(loc[4]);n++){if(byLetter[n]&&byLetter[n][5]!==loc[5])conflicts[n]=true;else byLetter[n]=loc;}});
   var letterIndex=0,sourceLetterOffsets=[],sourceCursor=0;
   warshClusters(sourcePart).forEach(function(sourceCluster){if(sourceCluster.letter)sourceLetterOffsets.push(partOffset+sourceCursor);sourceCursor+=sourceCluster.text.length});
   return displayClusters.map(function(cluster){
    if(!cluster.letter)return esc(cluster.text);
    var index=letterIndex++,offset=sourceLetterOffsets[index],loc=byLetter[index];
    if(loc&&!conflicts[index]&&loc[9]&&cluster.text.charAt(0)!==String(loc[9]).charAt(0))loc=null;
    if(loc&&!conflicts[index]){
     return '<span class="quran-dar-letter quran-dar-'+esc(loc[5])+'" data-dar-rule="'+esc(darSwitchId(String(loc[6])))+'" title="'+esc(loc[7]+' · الصفحة '+loc[10])+'">'+esc(cluster.text)+'</span>';
    }
    var wheel=null;
    for(var p=offset;p<offset+cluster.text.length;p++){if(autoMarks[p]){wheel=autoMarks[p];break}}
    var rule=wheel&&ruleById[wheel];
    if(!rule||!isDarRuleOn(wheel))return esc(cluster.text);
    return '<span class="quran-dar-letter quran-dar-auto" data-dar-rule="'+esc(wheel)+'" style="color:'+esc(rule.color)+';-webkit-text-fill-color:'+esc(rule.color)+'" title="'+esc(rule.name+' · تلوين آلي وفق دليل الألوان')+'">'+esc(cluster.text)+'</span>';
   }).join('');
  }).join('');
 }
  var tajweedColorCache=Object.create(null);
 function tajweedRuleColor(rule){var key=[state.tajweedPalette,state.dark?1:0,state.pageTheme,rule].join('|');if(tajweedColorCache[key])return tajweedColorCache[key];var parent=document.createElement('span'),probe=document.createElement('span');parent.className='quran-page-text';parent.style.cssText='position:absolute;visibility:hidden;pointer-events:none;left:-10000px;top:-10000px';probe.className='quran-tajweed quran-tajweed-'+rule;parent.appendChild(probe);host.appendChild(parent);var color='#222';try{color=window.getComputedStyle(probe).color||color}catch(_){}parent.remove();tajweedColorCache[key]=color;return color}
 function renderTajweedText(text,surah,ayah){
  // Apply Warsh display compatibility before calculating tajweed offsets.
  // The caller continues to pass the untouched source verse to the shared renderer.
  var sourceText=text;
  if(state.edition==='warsh')text=fixWarshKfgqpcDisplay(text);
  if(state.edition==='warsh'&&state.tajweedPalette==='dar')return renderDarAlMaarifahText(sourceText,text,surah,ayah);
  var marks=Object.create(null),spans=[];
  try{if(window.NOOR_TAJWEED_ENGINE&&(state.edition==='hafs'||(state.edition==='warsh'&&state.tajweedPalette==='given')))spans=window.NOOR_TAJWEED_ENGINE.tajweedSpans(text,{surahId:surah,ayahId:ayah})||[]}catch(_){}
  spans.forEach(function(span){var category=span.category;if(state.edition==='warsh'&&state.tajweedPalette==='given'){if(category==='lamShamsiyah')category='lamShamsiyyah';else if(category==='hamzatWaslSilent')category='hamzatWasl'}for(var p=span.start;p<span.end;p++)addTajweedMark(marks,p,category)});
  if(state.edition==='warsh'&&(state.tajweedPalette==='qte'||state.tajweedPalette==='given'||state.tajweedPalette==='dar')){
   applyWarshAnnotationMap(text,surah,ayah,marks);
  }
  if(state.edition==='warsh'&&state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA){
   window.NOOR_TAJWEED_EXTRA.apply(text,marks,warshClusters);
  }
  // Apply per-rule switches to every source (engine + imported Warsh map + extra detector).
  // Previously the imported engine spans bypassed the switches in NOOR_TAJWEED_EXTRA.
  if(state.edition==='warsh'&&(state.tajweedPalette==='given'||state.tajweedPalette==='qte')&&window.NOOR_TAJWEED_EXTRA&&typeof window.NOOR_TAJWEED_EXTRA.isOn==='function'){
   Object.keys(marks).forEach(function(position){
    var active=marks[position];if(!Array.isArray(active))active=[active];
    active=active.filter(function(rule){return window.NOOR_TAJWEED_EXTRA.isOn(rule)});
    if(active.length)marks[position]=active;else delete marks[position];
   });
  }
  if(state.edition==='hafs'){Object.keys(marks).forEach(function(position){var active=marks[position];if(!Array.isArray(active))active=[active];active=active.filter(isHafsRuleOn);if(active.length)marks[position]=active;else delete marks[position]})}
   var out='',run='',runRule=null,offset=0;
  function flush(){if(!run)return;var label=(state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA&&window.NOOR_TAJWEED_EXTRA.labels&&window.NOOR_TAJWEED_EXTRA.labels[runRule])||tajweedRuleNames[runRule]||((warshLegendByCode[Object.keys(warshLegendByCode).find(function(k){return warshLegendByCode[k].rule===runRule})]||{}).arabic)||runRule;var givenColor=state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA?window.NOOR_TAJWEED_EXTRA.colorVar(runRule):null;var inlineColor=givenColor?' style="color:'+givenColor+'!important;-webkit-text-fill-color:'+givenColor+'!important"':'';out+=runRule?'<span class="quran-tajweed quran-tajweed-'+esc(runRule)+'"'+inlineColor+' title="'+esc(label)+'">'+esc(run)+'</span>':esc(run);run=''}
  function flushMulti(cluster,rules){flush();var colors=rules.map(tajweedRuleColor),step=100/rules.length,stops=[];colors.forEach(function(color,i){var a=(i*step).toFixed(4),b=((i+1)*step).toFixed(4);stops.push(color+' '+a+'%',color+' '+b+'%')});var labels=rules.map(function(r){return (state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA&&window.NOOR_TAJWEED_EXTRA.labels&&window.NOOR_TAJWEED_EXTRA.labels[r])||tajweedRuleNames[r]||r});out+='<span class="quran-tajweed quran-tajweed-multi" data-tajweed-rules="'+esc(rules.join(','))+'" title="'+esc(labels.join(' + '))+'" style="background-image:linear-gradient(to left,'+stops.join(',')+');background-clip:text;-webkit-background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent!important">'+esc(cluster)+'</span>'}
  var chars=Array.from(text),cluster='',clusterStart=0;
  function emitCluster(value,start){var rules=[];for(var p=start;p<start+value.length;p++){var found=marks[p];if(!found)continue;if(!Array.isArray(found))found=[found];found.forEach(function(r){if(r&&rules.indexOf(r)<0)rules.push(r)})}if(rules.length>1){flushMulti(value,rules);return}var rule=rules[0]||null;if(run&&rule!==runRule)flush();if(!run)runRule=rule;run+=value}
  chars.forEach(function(ch){var isMark=warshIsMark(ch.codePointAt(0));if(cluster&&!isMark){emitCluster(cluster,clusterStart);cluster=''}if(!cluster)clusterStart=offset;cluster+=ch;offset+=ch.length});if(cluster)emitCluster(cluster,clusterStart);flush();return out;
 }
 function loadFont(edition,buffer){try{var def=editions[edition];if(!def||!buffer||!window.FontFace)return Promise.resolve(false);var face=new FontFace(def.fontName,buffer),timer=0,loading=face.load();return Promise.race([loading,new Promise(function(resolve){timer=setTimeout(function(){resolve(null)},8000)})]).then(function(loaded){if(timer)clearTimeout(timer);if(!loaded)return false;document.fonts.add(loaded);return true},function(){if(timer)clearTimeout(timer);return false})}catch(_){return Promise.resolve(false)}}
 function quranFontFamily(){if(state.fontMode==='system')return 'sans-serif';return state.fontReady?'"'+editions[state.edition].fontName+'"':'serif'}
 function hasValidEditionData(e,x){if(!editions[e]||!x||!Array.isArray(x.rows)||x.rows.length<editions[e].expected||!x.font)return false;var fontBytes=Number(x.font.byteLength||x.font.length)||0;if(fontBytes<10000)return false;var first=x.rows[0],last=x.rows[x.rows.length-1];if(!(first&&last&&first.text&&last.text&&Number(first.page)>0&&Number(last.page)>0&&Number(first.surah)>0&&Number(last.surah)>0))return false;var pages=Object.create(null),seenAyat=Object.create(null),validRows=0;for(var i=0;i<x.rows.length;i++){var row=x.rows[i],page=Number(row&&row.page),pageEnd=Number(row&&row.pageEnd)||(Number(row&&row.lineEnd)<Number(row&&row.lineStart)?page+1:page),surah=Number(row&&row.surah),ayah=Number(row&&row.ayah),lineStart=Number(row&&row.lineStart),lineEnd=Number(row&&row.lineEnd);if(!row||!row.text||!Number.isInteger(page)||page<1||page>604||!Number.isInteger(pageEnd)||pageEnd<page||pageEnd>604||!Number.isInteger(surah)||surah<1||surah>114||!Number.isInteger(ayah)||ayah<1||!Number.isInteger(lineStart)||lineStart<1||lineStart>15||!Number.isInteger(lineEnd)||lineEnd<1||lineEnd>15||(pageEnd===page&&lineEnd<lineStart))return false;var ayahKey=surah+':'+ayah;if(seenAyat[ayahKey])return false;seenAyat[ayahKey]=true;for(var p=page;p<=pageEnd;p++)pages[p]=true;validRows++}return validRows===editions[e].expected&&Object.keys(seenAyat).length===editions[e].expected&&Object.keys(pages).length===604}
 function isDownloaded(e){return get(e).then(function(x){return hasValidEditionData(e,x)})}
 function status(e){var el=host.querySelector('[data-status="'+e+'"]'),button=host.querySelector('[data-download="'+e+'"]'),remove=host.querySelector('[data-delete="'+e+'"]');get(e).then(function(savedEdition){var ok=hasValidEditionData(e,savedEdition),exists=!!savedEdition;if(el){el.textContent=ok?'محمّل وجاهز دون إنترنت':exists?'نسخة ناقصة — احذفيها':'غير محمّل';el.className='chip '+(ok?'qdl-done':'gray')}if(button){button.dataset.downloaded=ok?'true':'false';button.textContent=ok?'فتح المصحف':exists?'إعادة التنزيل':'تحميل';button.setAttribute('aria-label',(ok?'فتح':exists?'إعادة تنزيل':'تحميل')+' رواية '+(e==='warsh'?'ورش عن نافع':'حفص عن عاصم'))}if(remove){remove.hidden=!exists;remove.disabled=exists&&state.edition===e&&state.rows.length>0}}).catch(function(){if(button){button.dataset.downloaded='false';button.textContent='تحميل'}if(remove)remove.hidden=true})}
 async function removeEdition(e){if(!editions[e])return;if(state.edition===e&&state.rows.length){toast('افتحي الرواية الأخرى قبل حذف هذه النسخة');return}if(!window.confirm('حذف بيانات رواية '+(e==='warsh'?'ورش عن نافع':'حفص عن عاصم')+' والخط المحفوظ؟'))return;var button=host.querySelector('[data-delete="'+e+'"]');if(button)button.disabled=true;try{await removeEditionData(e);progress(e,'حُذفت النسخة المحفوظة من هذا الجهاز',0);status(e);publishSync({type:'removed',edition:e,message:'حُذفت النسخة المحفوظة'});toast('تم حذف الرواية المحددة دون التأثير على الرواية الأخرى')}catch(err){toast('تعذر حذف النسخة: '+(err&&err.message||'خطأ في التخزين'))}finally{if(button)button.disabled=false}}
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
   var normalized=rows.map(function(x){return normalize(x,e)});if(normalized.some(function(x){return !x.text||!x.page||!x.surah||!x.ayah}))throw new Error('بيانات المصحف غير مكتملة');if(!hasValidEditionData(e,{rows:normalized,font:font}))throw new Error('بيانات الرواية لا تغطي صفحات المصحف الـ604 كاملة أو تحتوي سجلات غير صالحة؛ لم تُحفظ النسخة');
   await put(e,{rows:normalized,font:font,source:'KFGQPC',version:e==='hafs'?'18':'10',savedAt:Date.now()});
   await loadFont(e,font);var doneMessage='اكتمل التنزيل — '+(loaded/1024/1024).toFixed(1)+' MB بيانات · متاح في التطبيق والفقاعة';progress(e,doneMessage,100);publishSync({type:'done',edition:e,message:doneMessage,percent:100});status(e);await openEdition(e);host.querySelector('#quranSettings').open=false;
  }catch(err){progress(e,'تعذّر التنزيل: '+(err&&err.message?err.message:'تحققي من الاتصال')+' — أعيدي المحاولة',0)}
  finally{button.disabled=false}
 }
 function totalPages(){return Math.max(1,Number(state.maxPage)||604)}
 function pageRows(){var rows=pageRowsIndex[state.page]||[];return state.layoutMode==='printed'?rows:rows.filter(function(row){return row._pageSegment!=='end'})}
 function buildPageRowsIndex(){var index=Object.create(null);state.rows.forEach(function(row){var first=Number(row.page)||1,last=Number(row.pageEnd)||(Number(row.lineEnd)<Number(row.lineStart)?first+1:first),start=Number(row.lineStart)||1,end=Number(row.lineEnd)||start;if(last<=first){(index[first]||(index[first]=[])).push(Object.assign({},row,{_sourceLineCount:Math.max(1,end-start+1),_sourceLineOffset:0,_pageSegment:'single'}));return}var total=(15-start+1)+(last-first-1)*15+end,offset=0;for(var page=first;page<=last;page++){var lineStart=page===first?start:1,lineEnd=page===last?end:15,count=Math.max(1,lineEnd-lineStart+1),segment=page===first?'start':page===last?'end':'middle';(index[page]||(index[page]=[])).push(Object.assign({},row,{page:page,pageEnd:page,lineStart:lineStart,lineEnd:lineEnd,_sourceLineCount:total,_sourceLineOffset:offset,_pageSegment:segment}));offset+=count}});Object.keys(index).forEach(function(page){index[page].sort(function(a,b){return (Number(a.surah)-Number(b.surah))||(Number(a.ayah)-Number(b.ayah))})});pageRowsIndex=index;pageRenderCache.clear()}
 function saved(){try{return JSON.parse(localStorage.getItem('noor_quran_bookmarks_v1')||'{}')}catch(_){return {}}}
 function bookmarkList(edition){var value=saved()[edition];if(Array.isArray(value))return value;if(value&&value.surah&&value.ayah)return [value];return []}
 var BOOKMARK_GROUPS_KEY='noor_quran_bookmark_groups_v1';
 function bookmarkGroupData(){try{return JSON.parse(localStorage.getItem(BOOKMARK_GROUPS_KEY)||'{}')}catch(_){return {}}}
 function bookmarkGroups(edition){var all=bookmarkGroupData(),stored=all[edition],groups=Array.isArray(stored)?stored:[];groups=groups.map(function(x){return String(x||'').trim().slice(0,30)}).filter(function(x,i,a){return !!x&&a.indexOf(x)===i}).slice(0,30);bookmarkList(edition).forEach(function(x){var name=String(x.group||'عام').trim().slice(0,30)||'عام';if(groups.indexOf(name)<0&&groups.length<30)groups.push(name)});if(groups.indexOf('عام')<0)groups.unshift('عام');return groups.slice(0,30)}
 function activeBookmarkGroup(edition){var groups=bookmarkGroups(edition),active='عام';try{active=localStorage.getItem('noor_quran_bookmark_active_v1_'+edition)||'عام'}catch(_){}return groups.indexOf(active)>=0?active:'عام'}
 function saveBookmarkGroups(edition,groups,active){var all=bookmarkGroupData();all[edition]=groups.slice(0,30);try{localStorage.setItem(BOOKMARK_GROUPS_KEY,JSON.stringify(all));localStorage.setItem('noor_quran_bookmark_active_v1_'+edition,active||'عام');return true}catch(_){toast('تعذر حفظ مجموعات العلامات');return false}}
 function renderBookmarkGroups(){var select=host.querySelector('#quranBookmarkGroup');if(!select)return;var groups=bookmarkGroups(state.edition),active=activeBookmarkGroup(state.edition);select.innerHTML=groups.map(function(name){return '<option value="'+esc(name)+'">'+esc(name)+'</option>'}).join('');select.value=active}
 function createBookmarkGroup(){var input=host.querySelector('#quranBookmarkGroupName'),name=String(input&&input.value||'').trim().replace(/\s+/g,' ').slice(0,30);if(!name){toast('اكتبي اسماً للمجموعة');return}var groups=bookmarkGroups(state.edition);if(groups.indexOf(name)<0){if(groups.length>=30){toast('يمكن إنشاء 30 مجموعة كحد أقصى');return}groups.push(name)}if(!saveBookmarkGroups(state.edition,groups,name))return;if(input)input.value='';renderBookmarkGroups();renderBookmarks();toast('تم اختيار مجموعة «'+name+'»')}
 function saveBookmark(row){var all=saved(),list=bookmarkList(state.edition),group=activeBookmarkGroup(state.edition);var key=String(row.surah)+':'+String(row.ayah);if(!list.some(function(x){return String(x.surah)+':'+String(x.ayah)===key&&(x.group||'عام')===group})){list.unshift({page:row.page,surah:row.surah,ayah:row.ayah,surahName:row.surahName,text:row.text,group:group,savedAt:Date.now()});list=list.slice(0,200)}all[state.edition]=list;try{localStorage.setItem('noor_quran_bookmarks_v1',JSON.stringify(all))}catch(_){toast('تعذر حفظ الموضع: مساحة التخزين ممتلئة');return}renderBookmarks();toast('تم حفظ الموضع ضمن مجموعة «'+group+'»')}
 function renderBookmarks(){var box=host.querySelector('#quranBookmarksList');if(!box)return;renderBookmarkGroups();var active=activeBookmarkGroup(state.edition),list=bookmarkList(state.edition).filter(function(x){return String(x.group||'عام')===active});box.innerHTML=list.length?list.map(function(x,i){return '<button type="button" class="quran-search-result" data-bookmark-index="'+i+'"><b>'+esc(x.surahName||('السورة '+x.surah))+' · '+x.surah+':'+x.ayah+'</b><span>الصفحة '+x.page+' · '+esc(String(x.text||'').slice(0,90))+'</span></button>'}).join(''):'<p class="muted">لا توجد علامات في مجموعة «'+esc(active)+'» بعد.</p>';box.querySelectorAll('[data-bookmark-index]').forEach(function(b){b.onclick=function(){var x=list[Number(b.dataset.bookmarkIndex)];if(!x)return;state.page=Number(x.page)||1;renderReader();var verse=host.querySelector('[data-surah="'+x.surah+'"][data-ayah="'+x.ayah+'"]');if(verse){verse.classList.add('selected');state.selectedAyah=state.rows.find(function(y){return y.surah===x.surah&&y.ayah===x.ayah})||null}box.hidden=true}})}
 // Local spaced repetition is isolated per recitation edition; review dates use the device's local calendar.
 function reviewData(){try{return JSON.parse(localStorage.getItem('noor_quran_review_v1')||'{}')}catch(_){return {}}}
 function localDay(offset){var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+(offset||0));return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
 function reviewList(edition){var all=reviewData(),list=all[edition];return Array.isArray(list)?list:[]}
 function scheduleReview(row){if(!row)return;var all=reviewData(),list=reviewList(state.edition),key=row.surah+':'+row.ayah,entry=list.find(function(x){return x.key===key});if(!entry)list.push({key:key,page:row.page,surah:row.surah,ayah:row.ayah,surahName:row.surahName,text:plainAyah(row.text),addedAt:Date.now(),nextReview:localDay(0),interval:0,repetitions:0,ease:2.3});else{entry.nextReview=localDay(0);entry.page=row.page;entry.text=plainAyah(row.text)}all[state.edition]=list;try{localStorage.setItem('noor_quran_review_v1',JSON.stringify(all));toast('أُضيفت الآية إلى قائمة المراجعة')}catch(_){toast('تعذر حفظ جدول المراجعة')}}
 function dueReviews(edition){var today=localDay(0);return reviewList(edition).filter(function(x){return !x.nextReview||x.nextReview<=today}).sort(function(a,b){return String(a.nextReview||'').localeCompare(String(b.nextReview||''))})}
 function gradeReview(key,grade){var all=reviewData(),list=reviewList(state.edition),entry=list.find(function(x){return x.key===key});if(!entry)return;var reps=Number(entry.repetitions)||0,interval=Number(entry.interval)||0,ease=Number(entry.ease)||2.3;if(grade==='again'){interval=1;reps=0;ease=Math.max(1.3,ease-0.2)}else if(grade==='hard'){interval=Math.max(1,Math.round((interval||1)*1.2));reps++;ease=Math.max(1.3,ease-0.15)}else if(grade==='good'){interval=reps===0?1:reps===1?3:Math.max(1,Math.round(interval*ease));reps++}else if(grade==='easy'){interval=reps===0?3:Math.max(2,Math.round((interval||1)*(ease+0.3)));reps++;ease=Math.min(3,ease+0.15)}entry.interval=interval;entry.repetitions=reps;entry.ease=ease;entry.lastReviewed=localDay(0);entry.nextReview=localDay(interval);all[state.edition]=list;try{localStorage.setItem('noor_quran_review_v1',JSON.stringify(all));renderSheet();toast('تم تسجيل المراجعة — الموعد القادم: '+entry.nextReview)}catch(_){toast('تعذر حفظ نتيجة المراجعة')}}
 function reviewHtml(){var due=dueReviews(state.edition),all=reviewList(state.edition);if(!all.length)return '<div class="qs-empty">لا توجد آيات للمراجعة بعد. حددي آية واضغطي للمراجعة لإضافتها.</div>';var html='<div class="qs-note">المستحق اليوم: <b>'+due.length+'</b> آية · إجمالي الآيات: '+all.length+'</div>';if(!due.length)return html+'<div class="qs-empty">أحسنتِ! لا توجد مراجعات مستحقة اليوم.</div>';return html+due.map(function(x){return '<article class="qs-review-item"><button type="button" class="qs-item" data-rgo="'+esc(x.key)+'"><b>'+esc(x.surahName||('السورة '+x.surah))+' · '+x.surah+':'+x.ayah+'</b><span>'+esc(String(x.text||'').slice(0,100))+'</span><small>صفحة '+x.page+' · موعد المراجعة '+esc(x.nextReview||'اليوم')+'</small></button><div class="qs-review-grades"><button type="button" data-rg="'+esc(x.key)+'" data-grade="again">نسيت</button><button type="button" data-rg="'+esc(x.key)+'" data-grade="hard">بصعوبة</button><button type="button" data-rg="'+esc(x.key)+'" data-grade="good">جيد</button><button type="button" data-rg="'+esc(x.key)+'" data-grade="easy">سهل</button></div></article>'}).join('')}
 function ayahNotes(){try{return JSON.parse(localStorage.getItem('noor_quran_notes_v1')||'{}')}catch(_){return {}}}
 function saveAyahNote(){if(!state.selectedAyah){toast('حددي آية أولاً لحفظ ملاحظتك');return}var input=host.querySelector('#quranNoteText'),value=String(input&&input.value||'').trim();if(!value){toast('اكتبي الملاحظة أولاً');return}var all=ayahNotes(),key=state.edition+':'+state.selectedAyah.surah+':'+state.selectedAyah.ayah;all[key]={note:value,updatedAt:Date.now()};try{localStorage.setItem('noor_quran_notes_v1',JSON.stringify(all));toast('حُفظت ملاحظتك على الآية')}catch(_){toast('تعذر حفظ الملاحظة: مساحة التخزين ممتلئة')}}
 function shareSelectedAyah(){if(!state.selectedAyah){toast('حددي آية أولاً');return}var x=state.selectedAyah,text=x.text+'\n['+x.surah+':'+x.ayah+'] — رواية '+editions[state.edition].label;if(navigator.share){navigator.share({title:'آية من القرآن الكريم',text:text}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(text).then(function(){toast('تم نسخ الآية لمشاركتها')}).catch(function(){toast('تعذرت المشاركة على هذا الجهاز')})}else toast('المشاركة غير مدعومة في هذا الجهاز')}
 var STUDY_DB='noor-quran-study-cache-v1',STUDY_STORE='content';
 function studyDb(){return new Promise(function(resolve,reject){var req=indexedDB.open(STUDY_DB,1);req.onupgradeneeded=function(){if(!req.result.objectStoreNames.contains(STUDY_STORE))req.result.createObjectStore(STUDY_STORE)};req.onsuccess=function(){resolve(req.result)};req.onerror=function(){reject(req.error||new Error('تعذر فتح ذاكرة التفسير'))}})}
 function studyCacheKey(edition,kind,identifier,row){return edition+':'+kind+':'+identifier+':'+row.surah+':'+row.ayah}
 function readStudyCache(key){return studyDb().then(function(d){return new Promise(function(resolve,reject){var q=d.transaction(STUDY_STORE).objectStore(STUDY_STORE).get(key);q.onsuccess=function(){d.close();resolve(q.result||null)};q.onerror=function(){d.close();reject(q.error)}})})}
 function saveStudyCache(key,value){return studyDb().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(STUDY_STORE,'readwrite');tx.objectStore(STUDY_STORE).put(value,key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 function fetchStudyContent(kind,identifier,row,edition){
  var key=studyCacheKey(edition,kind,identifier,row),url='https://api.alquran.cloud/v1/ayah/'+row.surah+':'+row.ayah+'/'+encodeURIComponent(identifier);
  return fetch(url).then(function(r){if(!r.ok)throw new Error('study fetch');return r.json()}).then(function(j){
   var item={label:(kind==='translation'?'الترجمة — ':'التفسير — ')+(j.data.edition.name||j.data.edition.englishName||identifier),text:j.data.text,identifier:identifier,kind:kind,edition:edition,surah:row.surah,ayah:row.ayah,cached:false,savedAt:Date.now()};
   return saveStudyCache(key,item).catch(function(){return null}).then(function(){return item});
  }).catch(function(){
   return readStudyCache(key).then(function(item){if(item){item.cached=true;return item}return {error:true,identifier:identifier,kind:kind}}).catch(function(){return {error:true,identifier:identifier,kind:kind}});
  });
 }
 function restoreStudyChoice(select,key,label){var value='';try{value=localStorage.getItem(key)||''}catch(_){}if(!value)return;var found=false;for(var i=0;i<select.options.length;i++)if(select.options[i].value===value){found=true;break}if(!found){var o=document.createElement('option');o.value=value;o.textContent=label+' — '+value;select.appendChild(o)}select.value=value}
 var CLASSROOM_KEY='noor_quran_classroom_v1';
 function classroomRead(){try{var x=JSON.parse(localStorage.getItem(CLASSROOM_KEY)||'null');if(x&&x.schema==='noor.quran.classroom.v1'&&Array.isArray(x.assignments))return {schema:x.schema,mode:x.mode==='teacher'?'teacher':'learner',name:String(x.name||'').slice(0,50),assignments:x.assignments}}catch(_){}return {schema:'noor.quran.classroom.v1',mode:'learner',name:'',assignments:[]}}
 function classroomWrite(data){try{localStorage.setItem(CLASSROOM_KEY,JSON.stringify(data));return true}catch(_){toast('تعذر حفظ سجل الحلقة؛ تحققي من مساحة الجهاز');return false}}
 function classroomRender(){var data=classroomRead(),mode=host.querySelector('#quranClassroomMode'),name=host.querySelector('#quranClassroomName'),teacher=host.querySelector('#quranClassroomTeacherTools'),learner=host.querySelector('#quranClassroomLearnerTools'),list=host.querySelector('#quranClassroomAssignments');if(mode)mode.value=data.mode;if(name&&document.activeElement!==name)name.value=data.name;if(teacher)teacher.hidden=data.mode!=='teacher';if(learner)learner.hidden=data.mode!=='learner';if(!list)return;list.innerHTML=data.assignments.length?data.assignments.map(function(a){var status=a.status==='reviewed'?'تمت المراجعة':a.status==='completed'?'أتمّ المتعلّم الحفظ':'بانتظار الإنجاز',action=data.mode==='learner'&&a.status==='assigned'?'<button class="btn soft" type="button" data-quran-classroom-action="complete" data-quran-classroom-id="'+esc(a.id)+'">أتممت الحفظ</button>':data.mode==='teacher'&&a.status==='completed'?'<button class="btn soft" type="button" data-quran-classroom-action="review" data-quran-classroom-id="'+esc(a.id)+'">اعتماد التسميع</button>':'';return '<article class="quran-classroom-item"><b>'+esc(a.title||'تكليف حفظ')+'</b><small>سورة '+a.surah+' · الآية '+a.ayah+' · '+(a.edition==='warsh'?'ورش':'حفص')+'</small><small>الحالة: '+status+(a.due?' · الموعد: '+esc(a.due):'')+'</small>'+action+'</article>'}).join(''):'<small class="muted">لا توجد تكليفات بعد. يمكن للمعلّم إنشاء تكليف من آية محددة.</small>'}
 function classroomSetMode(){var data=classroomRead();data.mode=host.querySelector('#quranClassroomMode').value==='teacher'?'teacher':'learner';data.name=host.querySelector('#quranClassroomName').value.trim().slice(0,50);classroomWrite(data);classroomRender()}
 function classroomCreateAssignment(){var row=state.selectedAyah;if(!row){toast('حددي آية أولاً لإنشاء التكليف');return}var data=classroomRead(),title=host.querySelector('#quranClassroomTitle').value.trim()||('حفظ سورة '+(row.surahName||row.surah)+' — الآية '+row.ayah),due=host.querySelector('#quranClassroomDue').value||'';data.name=host.querySelector('#quranClassroomName').value.trim().slice(0,50);data.assignments.unshift({id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),title:title,surah:row.surah,ayah:row.ayah,edition:state.edition,due:due,status:'assigned',createdAt:Date.now(),teacherName:data.name});if(classroomWrite(data)){host.querySelector('#quranClassroomTitle').value='';classroomRender();toast('تم إنشاء التكليف؛ صدّريه لإرساله للمتعلّم')}}
 function classroomValidAssignment(a){return a&&typeof a.id==='string'&&a.id.length>0&&a.id.length<=100&&Number.isInteger(Number(a.surah))&&Number(a.surah)>=1&&Number(a.surah)<=114&&Number.isInteger(Number(a.ayah))&&Number(a.ayah)>=1&&Number(a.ayah)<=286&&['hafs','warsh'].indexOf(a.edition)>=0&&typeof a.title==='string'}
 function classroomImport(){var raw=host.querySelector('#quranClassroomTransfer').value.trim();if(!raw){toast('الصقي نص التكليف أو التقدم أولاً');return}if(raw.length>200000){toast('ملف التكليف كبير جداً للاستيراد');return}try{var payload=JSON.parse(raw);if(!payload||payload.schema!=='noor.quran.classroom.v1'||!Array.isArray(payload.assignments)||payload.assignments.length>500)throw new Error('schema');var data=classroomRead(),seen=Object.create(null);data.assignments.forEach(function(a){seen[a.id]=a});payload.assignments.filter(classroomValidAssignment).forEach(function(a){var clean={id:a.id,title:a.title.slice(0,80),surah:Number(a.surah),ayah:Number(a.ayah),edition:a.edition,due:typeof a.due==='string'?a.due.slice(0,10):'',status:['assigned','completed','reviewed'].indexOf(a.status)>=0?a.status:'assigned',createdAt:Number(a.createdAt)||Date.now(),completedAt:Number(a.completedAt)||0,reviewedAt:Number(a.reviewedAt)||0,teacherName:typeof a.teacherName==='string'?a.teacherName.slice(0,50):''};seen[clean.id]=clean});data.assignments=Object.keys(seen).map(function(k){return seen[k]}).sort(function(a,b){return b.createdAt-a.createdAt});classroomWrite(data);classroomRender();toast('تم استيراد التكليفات وتحديث التقدم')}catch(_){toast('صيغة التكليف غير صحيحة أو لا تخص نور')}}
 function classroomExport(){var data=classroomRead(),payload=JSON.stringify({schema:'noor.quran.classroom.v1',name:data.name,assignments:data.assignments}),field=host.querySelector('#quranClassroomTransfer');field.value=payload;field.focus();field.select();if(window.AndroidUsage&&typeof AndroidUsage.copyText==='function'){AndroidUsage.copyText(payload);toast('تم نسخ التكليفات؛ أرسلي النص للطرف الآخر')}else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(payload).then(function(){toast('تم نسخ التكليفات؛ أرسلي النص للطرف الآخر')}).catch(function(){toast('النص جاهز؛ انسخيه يدوياً من الحقل')})}else toast('النص جاهز؛ انسخيه يدوياً من الحقل')}
 function classroomUpdate(id,action){var data=classroomRead(),item=data.assignments.find(function(a){return a.id===id});if(!item)return;if(action==='complete'&&data.mode==='learner'&&item.status==='assigned'){item.status='completed';item.completedAt=Date.now()}else if(action==='review'&&data.mode==='teacher'&&item.status==='completed'){item.status='reviewed';item.reviewedAt=Date.now()}else return;classroomWrite(data);classroomRender();toast(action==='complete'?'تم تسجيل إنجاز الحفظ؛ صدّري التحديث لإرساله للمعلّم':'تم اعتماد التسميع')}
 function loadStudyEditions(){if(studyEditionsLoaded)return;studyEditionsLoaded=true;var translation=host.querySelector('#quranTranslationSelect'),tafsir=host.querySelector('#quranTafsirSelect');Promise.all([fetch('https://api.alquran.cloud/v1/edition?format=text&type=translation').then(function(r){if(!r.ok)throw new Error('translation');return r.json()}),fetch('https://api.alquran.cloud/v1/edition?format=text&type=tafsir').then(function(r){if(!r.ok)throw new Error('tafsir');return r.json()})]).then(function(results){function fill(select,data){(data.data||[]).filter(function(x){return x&&x.identifier}).forEach(function(x){var o=document.createElement('option');o.value=x.identifier;o.textContent=(x.name||x.englishName||x.identifier)+' — '+(x.language||'');select.appendChild(o)})}fill(translation,results[0]);fill(tafsir,results[1]);restoreStudyChoice(translation,'noor_quran_translation_v1','آخر ترجمة محفوظة');restoreStudyChoice(tafsir,'noor_quran_tafsir_v1','آخر تفسير محفوظ')}).catch(function(){studyEditionsLoaded=false;restoreStudyChoice(translation,'noor_quran_translation_v1','آخر ترجمة محفوظة');restoreStudyChoice(tafsir,'noor_quran_tafsir_v1','آخر تفسير محفوظ');toast('تعذر تحميل الفهارس؛ يمكنك عرض الشروح التي سبق حفظها دون اتصال')})}
 function loadAyahStudy(){var x=state.selectedAyah;if(!x)return;var box=host.querySelector('#quranStudyInfo'),t=host.querySelector('#quranTranslationSelect').value,f=host.querySelector('#quranTafsirSelect').value;if(!t&&!f){box.textContent='اختاري ترجمة أو تفسيراً لعرضه للآية المحددة.';return}box.textContent='جارٍ تحميل الشرح…';var jobs=[],edition=state.edition;if(t)jobs.push(fetchStudyContent('translation',t,x,edition));if(f)jobs.push(fetchStudyContent('tafsir',f,x,edition));Promise.all(jobs).then(function(items){var valid=items.filter(function(item){return !item.error});if(!valid.length){box.textContent='لا يوجد شرح محفوظ لهذه الآية، والاتصال غير متاح حالياً.';return}box.innerHTML=valid.map(function(item){return '<section class="quran-study-result"><b>'+esc(item.label)+'</b><p>'+esc(item.text)+'</p>'+(item.cached?'<small class="muted">نسخة محفوظة على الجهاز — تعمل دون اتصال</small>':'')+'</section>'}).join('')+(valid.length<items.length?'<small class="muted">تعذر تحميل أحد المصادر المختارة.</small>':'')}).catch(function(){box.textContent='تعذر جلب المحتوى لهذه الآية. حاولي لاحقاً أو تحققي من الاتصال.'})}

 // Optional per-ayah audio cache for offline replay; only verified Hafs audio is offered.
 var AUDIO_DB='noor-quran-audio-cache-v1',AUDIO_STORE='ayah-audio';
 function audioCacheDb(){return new Promise(function(resolve,reject){var req=indexedDB.open(AUDIO_DB,1);req.onupgradeneeded=function(){if(!req.result.objectStoreNames.contains(AUDIO_STORE))req.result.createObjectStore(AUDIO_STORE)};req.onsuccess=function(){resolve(req.result)};req.onerror=function(){reject(req.error)}})}
 function audioCacheKey(row,reciter){return reciter+':'+row.id}
 function getCachedAudio(key){return audioCacheDb().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(AUDIO_STORE,'readonly'),r=tx.objectStore(AUDIO_STORE).get(key);r.onsuccess=function(){d.close();resolve(r.result||null)};r.onerror=function(){d.close();reject(r.error)}})})}
 function putCachedAudio(key,value){return audioCacheDb().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(AUDIO_STORE,'readwrite');tx.objectStore(AUDIO_STORE).put(value,key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 function deleteCachedAudio(key){return audioCacheDb().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(AUDIO_STORE,'readwrite');tx.objectStore(AUDIO_STORE).delete(key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 async function downloadSelectedAyahAudio(){var row=state.selectedAyah;if(!row){toast('حددي آية أولاً لتنزيل صوتها');return}if(state.edition==='warsh'){toast('التنزيل الصوتي متاح هنا لحفص فقط حتى لا ننسب تلاوة غير متحقق منها إلى ورش');return}var reciter=host.querySelector('#quranReciter').value,key=audioCacheKey(row,reciter),button=host.querySelector('#quranDownloadAyahAudio');button.disabled=true;try{var response=await fetch('https://cdn.islamic.network/quran/audio/128/'+encodeURIComponent(reciter)+'/'+encodeURIComponent(row.id)+'.mp3');if(!response.ok)throw new Error('تعذر تنزيل الملف الصوتي');var blob=await response.blob();if(!blob.size||blob.size>15*1024*1024)throw new Error('حجم الملف الصوتي غير متوقع');await putCachedAudio(key,{blob:blob,reciter:reciter,id:row.id,surah:row.surah,ayah:row.ayah,savedAt:Date.now()});toast('تم تنزيل صوت الآية وحفظه للاستماع دون اتصال')}catch(err){toast('تعذر حفظ صوت الآية: '+(err&&err.message||'تحققي من الاتصال'))}finally{button.disabled=false}}
 async function removeSelectedAyahAudio(){var row=state.selectedAyah;if(!row){toast('حددي آية أولاً');return}var reciter=host.querySelector('#quranReciter').value;try{await deleteCachedAudio(audioCacheKey(row,reciter));toast('حُذف الصوت المحفوظ لهذه الآية')}catch(_){toast('تعذر حذف الصوت المحفوظ')}}
 function mediaSessionAvailable(){return typeof navigator!=='undefined'&&!!navigator.mediaSession&&typeof navigator.mediaSession.setActionHandler==='function'}
 function updateQuranMediaPlayback(){if(!mediaSessionAvailable()||!quranAudio)return;try{navigator.mediaSession.playbackState=quranAudio.paused?'paused':'playing'}catch(_){}}
 function mediaSessionMove(delta){if(audioMode==='surah'&&audioQueue.length){var next=audioQueueIndex+delta;if(next<0||next>=audioQueue.length)return;audioQueueIndex=next;playAudioRow(audioQueue[audioQueueIndex],mediaSessionCurrentReciter);return}if(quranAudio&&delta<0){try{quranAudio.currentTime=0}catch(_){}}}
 function setQuranMediaSession(row,reciter){if(!mediaSessionAvailable())return;mediaSessionCurrentRow=row;mediaSessionCurrentReciter=reciter;var audio=host.querySelector('#quranAudio');if(audio&&!mediaSessionAudioBound){mediaSessionAudioBound=true;audio.addEventListener('play',updateQuranMediaPlayback);audio.addEventListener('pause',updateQuranMediaPlayback)}try{if(window.MediaMetadata){var select=host.querySelector('#quranReciter'),artist=select&&select.selectedOptions&&select.selectedOptions[0]?select.selectedOptions[0].textContent:reciter;navigator.mediaSession.metadata=new window.MediaMetadata({title:'سورة '+(row.surahName||row.surah)+' — الآية '+row.ayah,artist:artist,album:'مصحف نور'})}var handlers={play:function(){if(quranAudio)quranAudio.play().catch(function(){})},pause:function(){if(quranAudio)quranAudio.pause()},stop:stopQuranAudio,previoustrack:function(){mediaSessionMove(-1)},nexttrack:function(){mediaSessionMove(1)},seekbackward:function(details){if(quranAudio)quranAudio.currentTime=Math.max(0,quranAudio.currentTime-(details&&details.seekOffset||10))},seekforward:function(details){if(quranAudio)quranAudio.currentTime=Math.min(Number.isFinite(quranAudio.duration)?quranAudio.duration:quranAudio.currentTime+(details&&details.seekOffset||10),quranAudio.currentTime+(details&&details.seekOffset||10))},seekto:function(details){if(quranAudio&&details&&Number.isFinite(details.seekTime))quranAudio.currentTime=Math.max(0,details.seekTime)}};Object.keys(handlers).forEach(function(action){try{navigator.mediaSession.setActionHandler(action,handlers[action])}catch(_){}});updateQuranMediaPlayback()}catch(_){}}
 function clearQuranMediaSession(){if(!mediaSessionAvailable())return;try{navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none';['play','pause','stop','previoustrack','nexttrack','seekbackward','seekforward','seekto'].forEach(function(action){try{navigator.mediaSession.setActionHandler(action,null)}catch(_){}})}catch(_){}}
 function clearQuranAudioHighlight(){host.querySelectorAll('.quran-audio-current').forEach(function(word){word.classList.remove('quran-audio-current');word.removeAttribute('aria-current')})}
 function highlightQuranAudioAyah(row){if(!row)return;clearQuranAudioHighlight();var targetPage=Number(row.page)||state.page;if(targetPage!==state.page){state.page=targetPage;renderReader()}var selector='.quran-word.quran-verse[data-surah="'+Number(row.surah)+'"][data-ayah="'+Number(row.ayah)+'"]',words=host.querySelectorAll(selector);words.forEach(function(word,index){word.classList.add('quran-audio-current');if(index===0)word.setAttribute('aria-current','true')});if(words.length&&typeof words[0].scrollIntoView==='function'){try{words[0].scrollIntoView({behavior:'smooth',block:'center',inline:'nearest'})}catch(_){words[0].scrollIntoView()}}}
 function playAudioRow(row,reciter){var audio=host.querySelector('#quranAudio');if(!audio||!row)return;quranAudio=audio;highlightQuranAudioAyah(row);setQuranMediaSession(row,reciter);var source='https://cdn.islamic.network/quran/audio/128/'+encodeURIComponent(reciter)+'/'+encodeURIComponent(row.id)+'.mp3';getCachedAudio(audioCacheKey(row,reciter)).then(function(cached){if(audio.dataset.noorObjectUrl){URL.revokeObjectURL(audio.dataset.noorObjectUrl);delete audio.dataset.noorObjectUrl}if(cached&&cached.blob){var url=URL.createObjectURL(cached.blob);audio.dataset.noorObjectUrl=url;audio.src=url}else audio.src=source;audio.playbackRate=Number(host.querySelector('#quranAudioSpeed').value)||1;audio.load();audio.onended=function(){if(audioMode==='surah'){audioQueueIndex++;if(audioQueueIndex<audioQueue.length){playAudioRow(audioQueue[audioQueueIndex],reciter)}else if(audioSurahRepeatRemaining>1){audioSurahRepeatRemaining--;audioQueueIndex=0;playAudioRow(audioQueue[0],reciter)}else{audioMode='idle';audioQueue=[];audioSurahRepeatRemaining=1;clearQuranAudioHighlight();clearQuranMediaSession();toast('اكتملت مرات تلاوة المقطع المحدد.')}}else if(audioMode==='single'){audioRepeatRemaining--;if(audioRepeatRemaining>0){highlightQuranAudioAyah(row);audio.currentTime=0;audio.play().catch(function(){clearQuranAudioHighlight();toast('تعذر استكمال التكرار')})}else{audioMode='idle';clearQuranAudioHighlight();clearQuranMediaSession();toast('انتهت تلاوة الآية.')}}};audio.play().catch(function(){audioMode='idle';audioQueue=[];clearQuranAudioHighlight();clearQuranMediaSession();toast('تعذر تشغيل التلاوة؛ تحققي من الاتصال أو جرّبي قارئاً آخر')})}).catch(function(){audio.src=source;audio.playbackRate=Number(host.querySelector('#quranAudioSpeed').value)||1;audio.load();audio.play().catch(function(){audioMode='idle';audioQueue=[];clearQuranAudioHighlight();clearQuranMediaSession();toast('تعذر تشغيل التلاوة؛ تحققي من الاتصال أو جرّبي قارئاً آخر')})})}
 function playSelectedAyah(){var x=state.selectedAyah;if(!x){toast('حددي آية أولاً');return}if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.');return}audioMode='single';audioQueue=[];audioQueueIndex=0;audioRepeatRemaining=Number(host.querySelector('#quranAudioRepeat').value)||1;playAudioRow(x,host.querySelector('#quranReciter').value)}
 function playSelectedSurah(){var x=state.selectedAyah;if(!x){toast('حددي آية من السورة أولاً');return}if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.');return}audioQueue=state.rows.filter(function(row){return row.surah===x.surah&&row.ayah>=x.ayah});if(!audioQueue.length){toast('لم تُحمّل آيات السورة');return}audioQueueIndex=0;audioMode='surah';audioRepeatRemaining=1;audioSurahRepeatRemaining=Number(host.querySelector('#quranSurahRepeat').value)||1;playAudioRow(audioQueue[0],host.querySelector('#quranReciter').value);toast('بدأت تلاوة '+(x.surahName||'السورة')+' من الآية '+x.ayah+' — '+audioQueue.length+' آية · التكرار '+audioSurahRepeatRemaining)}
 function stopQuranAutoScroll(notify){
  autoScrollActive=false;autoScrollLast=0;autoScrollEndSince=0;
  if(autoScrollFrame){if(window.cancelAnimationFrame)window.cancelAnimationFrame(autoScrollFrame);else window.clearTimeout(autoScrollFrame);autoScrollFrame=0}
  if(autoScrollWakeLock){try{autoScrollWakeLock.release()}catch(_){}autoScrollWakeLock=null}
  var button=host.querySelector('#quranAutoScrollToggle'),status=host.querySelector('#quranAutoScrollStatus');
  if(button)button.textContent='▶ بدء التمرير';var quick=host.querySelector('#quranBarAutoScroll');if(quick)quick.innerHTML='▶<small>تحريك تلقائي</small>';
  if(status)status.textContent='متوقف';
  if(notify)toast('تم إيقاف التمرير التلقائي');
 }
 function autoScrollTick(now){
  if(!autoScrollActive)return;
  var area=host.querySelector('.quran-reading-area'),select=host.querySelector('#quranAutoScrollSpeed');
  if(!area){stopQuranAutoScroll(false);return}
  if(!autoScrollLast)autoScrollLast=now;
  var elapsed=Math.max(0,Math.min(100,now-autoScrollLast));autoScrollLast=now;
  var speed=Math.max(4,Math.min(80,Number(select&&select.value)||20));
  if(area.scrollTop+area.clientHeight>=area.scrollHeight-2){
   if(!autoScrollEndSince)autoScrollEndSince=now;
   if(now-autoScrollEndSince>=1200){
    if(state.page<totalPages()){state.page++;renderReader();var nextArea=host.querySelector('.quran-reading-area');if(nextArea)nextArea.scrollTop=0;autoScrollEndSince=0;autoScrollLast=now}
    else{stopQuranAutoScroll(false);toast('وصلت إلى آخر صفحة في المصحف');return}
   }
  }else{autoScrollEndSince=0;area.scrollTop+=speed*elapsed/1000}
  autoScrollFrame=window.requestAnimationFrame?window.requestAnimationFrame(autoScrollTick):window.setTimeout(function(){autoScrollTick(Date.now())},16);
 }
 function startQuranAutoScroll(){
  var area=host.querySelector('.quran-reading-area');
  if(!area||!state.rows.length){toast('حمّلي المصحف أولاً لبدء التمرير');return}
  stopQuranAutoScroll(false);autoScrollActive=true;autoScrollLast=0;
  var button=host.querySelector('#quranAutoScrollToggle'),status=host.querySelector('#quranAutoScrollStatus');
  if(button)button.textContent='Ⅱ إيقاف التمرير';
  if(status)status.textContent='يعمل';
  try{if(navigator.wakeLock&&typeof navigator.wakeLock.request==='function')navigator.wakeLock.request('screen').then(function(lock){if(autoScrollActive)autoScrollWakeLock=lock;else lock.release()}).catch(function(){})}catch(_){}
  autoScrollTick(typeof performance!=='undefined'?performance.now():Date.now());
 }
 function clearQuranSleepTimer(expired){
  if(quranSleepTimeout){clearTimeout(quranSleepTimeout);quranSleepTimeout=0}
  quranSleepDeadline=0;
  var select=host.querySelector('#quranSleepTimer'),status=host.querySelector('#quranSleepStatus');
  if(select)select.value='0';
  if(status)status.textContent=expired?'انتهى المؤقت وأُوقفت التلاوة':'لا يوجد مؤقت إيقاف نشط';
 }
 function setQuranSleepTimer(minutes){
  clearQuranSleepTimer(false);
  minutes=Number(minutes)||0;
  if(!minutes){toast('تم إلغاء مؤقت إيقاف التلاوة');return}
  minutes=Math.max(1,Math.min(180,minutes));quranSleepDeadline=Date.now()+minutes*60000;
  var sleepSelect=host.querySelector('#quranSleepTimer');if(sleepSelect)sleepSelect.value=String(minutes);
  var status=host.querySelector('#quranSleepStatus');
  if(status)status.textContent='سيُوقف الصوت بعد '+minutes+' دقيقة';
  quranSleepTimeout=window.setTimeout(function(){
   quranSleepTimeout=0;quranSleepDeadline=0;
   var audio=host.querySelector('#quranAudio');
   audioMode='idle';audioQueue=[];audioQueueIndex=0;
   if(audio){audio.pause();audio.currentTime=0}
   clearQuranAudioHighlight();clearQuranMediaSession();
   var select=host.querySelector('#quranSleepTimer');if(select)select.value='0';
   var label=host.querySelector('#quranSleepStatus');if(label)label.textContent='انتهى المؤقت وأُوقفت التلاوة';
   toast('انتهى مؤقت النوم، وأُوقفت التلاوة');
  },minutes*60000);
  toast('سيُوقف الصوت بعد '+minutes+' دقيقة');
 }
 function stopQuranAudio(){var audio=host.querySelector('#quranAudio');audioMode='idle';audioQueue=[];audioQueueIndex=0;audioSurahRepeatRemaining=1;if(audio){audio.pause();audio.currentTime=0}clearQuranAudioHighlight();clearQuranSleepTimer(false);toast('تم إيقاف التلاوة');clearQuranMediaSession()}

 // Personal memorization recordings are stored in a separate local database, isolated by riwayah and ayah.
 var REC_DB='noor-quran-recordings-v1',REC_STORE='recordings',recordingStream=null,recordingMedia=null,recordingStarting=false,recordingSaving=false;
 function recordingDb(){return new Promise(function(resolve,reject){var req=indexedDB.open(REC_DB,1);req.onupgradeneeded=function(){if(!req.result.objectStoreNames.contains(REC_STORE))req.result.createObjectStore(REC_STORE)};req.onsuccess=function(){resolve(req.result)};req.onerror=function(){reject(req.error||new Error('تعذر فتح قاعدة التسجيلات'))}})}
 function recordingKey(row){return state.edition+':'+row.surah+':'+row.ayah}
 function saveRecording(key,value){return recordingDb().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(REC_STORE,'readwrite');tx.objectStore(REC_STORE).put(value,key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 function readRecording(key){return recordingDb().then(function(d){return new Promise(function(resolve,reject){var q=d.transaction(REC_STORE).objectStore(REC_STORE).get(key);q.onsuccess=function(){d.close();resolve(q.result||null)};q.onerror=function(){d.close();reject(q.error)}})})}
 function removeRecording(key){return recordingDb().then(function(d){return new Promise(function(resolve,reject){var tx=d.transaction(REC_STORE,'readwrite');tx.objectStore(REC_STORE).delete(key);tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}})})}
 function selectedRecordingRow(){if(!state.selectedAyah){toast('حددي آية أولاً لتسجيل تسميعها');return null}return state.selectedAyah}
 function recordingStatus(message){var el=host.querySelector('#quranRecordingStatus');if(el)el.textContent=message;}
 function startAyahRecording(){
  var row=selectedRecordingRow();if(!row)return;
  if(recordingStarting||recordingSaving){toast('انتظري حتى يكتمل بدء التسجيل أو حفظ التسجيل السابق');return}
  if(recordingMedia&&recordingMedia.state==='recording'){toast('يوجد تسجيل جارٍ بالفعل');return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==='undefined'){toast('تسجيل الصوت غير مدعوم في إصدار WebView هذا. حدّث مكوّن Android System WebView.');return}
  recordingStarting=true;
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
   recordingStarting=false;
   var chunks=[],edition=state.edition,key=edition+':'+row.surah+':'+row.ayah,recorder,options={};
   try{
    if(MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))options.mimeType='audio/webm;codecs=opus';
    recorder=new MediaRecorder(stream,options);
   }catch(err){stream.getTracks().forEach(function(t){t.stop()});recordingStatus('تعذر تهيئة مسجل الصوت');toast('تعذر تشغيل مسجل الصوت في هذا الجهاز');return}
   recordingStream=stream;recordingMedia=recorder;
   recorder.ondataavailable=function(ev){if(ev.data&&ev.data.size)chunks.push(ev.data)};
   recorder.onerror=function(){recordingStatus('حدث خطأ أثناء التسجيل');toast('تعذر إكمال التسجيل')};
   recorder.onstop=function(){
    var blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});
    stream.getTracks().forEach(function(t){t.stop()});
    if(recordingMedia===recorder)recordingMedia=null;
    if(recordingStream===stream)recordingStream=null;
    if(!blob.size){recordingStatus('لم يُحفظ تسجيل فارغ');return}
    recordingSaving=true;
    saveRecording(key,{blob:blob,type:blob.type,createdAt:Date.now(),edition:edition,surah:row.surah,ayah:row.ayah}).then(function(){
     recordingSaving=false;recordingStatus('حُفظ تسجيلك محلياً لهذه الآية والرواية');toast('تم حفظ تسجيل التسميع على الجهاز')
    }).catch(function(){
     recordingSaving=false;recordingStatus('تعذر حفظ التسجيل؛ تحققي من مساحة الجهاز');toast('فشل حفظ التسجيل')
    });
   };
   try{recorder.start();recordingStatus('جارٍ التسجيل… أوقفيه عند الانتهاء');toast('بدأ تسجيل تسميع الآية '+row.ayah)}
   catch(err){stream.getTracks().forEach(function(t){t.stop()});if(recordingMedia===recorder)recordingMedia=null;if(recordingStream===stream)recordingStream=null;recordingStatus('تعذر بدء التسجيل');toast('تعذر بدء التسجيل على هذا الجهاز')}
  }).catch(function(err){
   recordingStarting=false;recordingStatus(err&&err.name==='NotAllowedError'?'لم يُسمح باستخدام الميكروفون':'تعذر الوصول إلى الميكروفون');toast('اسمحي للميكروفون من نافذة الإذن ثم أعيدي المحاولة')
  });
 }
 function stopAyahRecording(){if(recordingStarting){toast('انتظري اكتمال طلب إذن الميكروفون');return}if(recordingMedia&&recordingMedia.state==='recording'){recordingMedia.stop();return}if(recordingSaving){toast('جارٍ حفظ التسجيل السابق');return}toast('لا يوجد تسجيل جارٍ')}
 function playAyahRecording(){var row=selectedRecordingRow();if(!row)return;readRecording(recordingKey(row)).then(function(item){if(!item){toast('لا يوجد تسجيل محفوظ لهذه الآية');return}var audio=host.querySelector('#quranOwnRecordingAudio');if(!audio)return;if(audio.dataset.objectUrl)URL.revokeObjectURL(audio.dataset.objectUrl);var url=URL.createObjectURL(item.blob);audio.dataset.objectUrl=url;audio.src=url;audio.play().then(function(){recordingStatus('تشغيل تسجيلك الشخصي')}).catch(function(){toast('تعذر تشغيل التسجيل المحفوظ')})}).catch(function(){toast('تعذر قراءة التسجيل من التخزين المحلي')})}
 function deleteAyahRecording(){var row=selectedRecordingRow();if(!row)return;removeRecording(recordingKey(row)).then(function(){var audio=host.querySelector('#quranOwnRecordingAudio');if(audio){audio.pause();if(audio.dataset.objectUrl)URL.revokeObjectURL(audio.dataset.objectUrl);audio.removeAttribute('src')}recordingStatus('حُذف التسجيل المحلي لهذه الآية');toast('تم حذف التسجيل')}).catch(function(){toast('تعذر حذف التسجيل')})}

 // Quran-specific backup: settings, bookmarks, notes, review, khatma, classroom, study cache and personal recordings.
 var QURAN_BACKUP_KEYS=['noor_quran_','noor-quran_'];
 function quranBackupLocal(){var out={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&QURAN_BACKUP_KEYS.some(function(p){return k.indexOf(p)===0})&&k!=='noor_quran_sync_event')out[k]=localStorage.getItem(k)}}catch(_){}return out}
 function blobToDataUrl(blob){return new Promise(function(resolve,reject){var reader=new FileReader();reader.onload=function(){resolve(String(reader.result||''))};reader.onerror=function(){reject(reader.error||new Error('تعذر قراءة التسجيل'))};reader.readAsDataURL(blob)})}
 function dataUrlToBlob(value){return fetch(value).then(function(r){if(!r.ok)throw new Error('ملف تسجيل غير صالح');return r.blob()})}
 function readAllStore(dbName,storeName,convertBlob){return new Promise(function(resolve,reject){var req=indexedDB.open(dbName);req.onupgradeneeded=function(){if(!req.result.objectStoreNames.contains(storeName))req.result.createObjectStore(storeName)};req.onerror=function(){reject(req.error)};req.onsuccess=function(){var d=req.result;if(!d.objectStoreNames.contains(storeName)){d.close();resolve([]);return}var tx=d.transaction(storeName,'readonly'),store=tx.objectStore(storeName),raw=[];var cursor=store.openCursor();cursor.onsuccess=function(){var c=cursor.result;if(!c)return;raw.push({key:c.key,value:c.value});c.continue()};tx.oncomplete=function(){d.close();Promise.all(raw.map(function(item){var value=item.value;if(convertBlob&&value&&value.blob instanceof Blob)return blobToDataUrl(value.blob).then(function(url){var copy=Object.assign({},value,{blobDataUrl:url});delete copy.blob;return {key:item.key,value:copy}});return item})).then(resolve,reject)};tx.onerror=function(){d.close();reject(tx.error)}}})}
 function writeAllStore(dbName,storeName,items,restoreBlob){return Promise.all(items.map(function(item){var value=item.value;if(restoreBlob&&value&&value.blobDataUrl)return dataUrlToBlob(value.blobDataUrl).then(function(blob){var copy=Object.assign({},value,{blob:blob});delete copy.blobDataUrl;return {key:item.key,value:copy}});return Promise.resolve(item)})).then(function(prepared){return new Promise(function(resolve,reject){var req=indexedDB.open(dbName);req.onupgradeneeded=function(){if(!req.result.objectStoreNames.contains(storeName))req.result.createObjectStore(storeName)};req.onerror=function(){reject(req.error)};req.onsuccess=function(){var d=req.result;if(!d.objectStoreNames.contains(storeName)){d.close();reject(new Error('مخزن البيانات غير متاح'));return}var tx=d.transaction(storeName,'readwrite'),store=tx.objectStore(storeName);store.clear();prepared.forEach(function(item){store.put(item.value,item.key)});tx.oncomplete=function(){d.close();resolve()};tx.onerror=function(){d.close();reject(tx.error)}}})})}
 async function exportQuranBackup(){try{toast('جارٍ تجهيز نسخة المصحف…');var recordings=await readAllStore(REC_DB,REC_STORE,true),study=await readAllStore(STUDY_DB,STUDY_STORE,false),audio=await readAllStore(AUDIO_DB,AUDIO_STORE,true);var payload={format:'noor-quran-backup',version:1,createdAt:new Date().toISOString(),local:quranBackupLocal(),recordings:recordings,study:study,audio:audio};var json=JSON.stringify(payload);if(json.length>30*1024*1024){toast('حجم النسخة أكبر من 30 ميغابايت؛ احذفي بعض التسجيلات ثم أعيدي المحاولة');return}var filename='noor-quran-backup-'+new Date().toISOString().slice(0,10)+'.json';if(window.AndroidUsage&&typeof AndroidUsage.saveBackup==='function'){AndroidUsage.saveBackup(filename,json);toast('تم إرسال نسخة المصحف للحفظ');return}var blob=new Blob([json],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},2000);toast('تم إنشاء نسخة المصحف الاحتياطية')}catch(err){toast('تعذر إنشاء النسخة: '+(err&&err.message||'خطأ غير معروف'))}}
 function validateBackupItems(items,limit,restoreBlob){
  if(!Array.isArray(items)||items.length>limit)throw new Error('عدد سجلات النسخة غير صالح');
  var seen=Object.create(null);
  items.forEach(function(item){
   if(!item||typeof item!=='object'||Array.isArray(item)||!Object.prototype.hasOwnProperty.call(item,'key')||!Object.prototype.hasOwnProperty.call(item,'value'))throw new Error('يوجد سجل ناقص في النسخة');
   var key=item.key;if(typeof key!=='string'&&typeof key!=='number')throw new Error('مفتاح سجل غير صالح');
   var signature=typeof key+':'+String(key);if(seen[signature])throw new Error('يوجد مفتاح مكرر في النسخة');seen[signature]=true;
   if(restoreBlob&&item.value&&item.value.blobDataUrl!==undefined){
    var url=item.value.blobDataUrl;if(typeof url!=='string'||!/^data:[^;,]+;base64,/.test(url)||url.length>21*1024*1024)throw new Error('بيانات صوت غير صالحة أو أكبر من الحد المسموح');
   }
  });
  return items;
 }
 function importQuranBackup(file){if(!file)return;if(file.size>30*1024*1024){toast('حجم ملف النسخة يتجاوز 30 ميغابايت');return}var reader=new FileReader();reader.onerror=function(){toast('تعذرت قراءة ملف النسخة')};reader.onload=function(){(async function(){try{
  var raw=String(reader.result||'');if(raw.length>30*1024*1024)throw new Error('حجم محتوى النسخة يتجاوز الحد المسموح');
  var data=JSON.parse(raw);if(!data||data.format!=='noor-quran-backup'||data.version!==1||!data.local||typeof data.local!=='object'||Array.isArray(data.local))throw new Error('صيغة النسخة غير مدعومة');
  var keys=Object.keys(data.local);if(keys.length>500||keys.some(function(k){return !QURAN_BACKUP_KEYS.some(function(p){return k.indexOf(p)===0})||k==='noor_quran_sync_event'||typeof data.local[k]!=='string'||data.local[k].length>1024*1024}))throw new Error('تحتوي النسخة على مفاتيح أو إعدادات غير مسموحة');
  validateBackupItems(data.recordings,5000,true);validateBackupItems(data.study,50000,false);validateBackupItems(data.audio,10000,true);
  if(!window.confirm('سيتم استبدال تسجيلاتك ومحتوى التفسير المحفوظ محلياً ودمج إعدادات المصحف والعلامات والملاحظات. هل تتابعين؟'))return;
  // Decode every embedded audio blob before changing any existing data.
  var preparedRecordings=await Promise.all(data.recordings.map(function(item){return item.value&&item.value.blobDataUrl?dataUrlToBlob(item.value.blobDataUrl).then(function(blob){var value=Object.assign({},item.value,{blob:blob});delete value.blobDataUrl;return {key:item.key,value:value}}):item}));
  var preparedStudy=data.study.slice();
  var preparedAudio=await Promise.all(data.audio.map(function(item){return item.value&&item.value.blobDataUrl?dataUrlToBlob(item.value.blobDataUrl).then(function(blob){var value=Object.assign({},item.value,{blob:blob});delete value.blobDataUrl;return {key:item.key,value:value}}):item}));
  // Persist databases only after the complete backup has passed validation and decoding.
  await writeAllStore(REC_DB,REC_STORE,preparedRecordings,false);
  await writeAllStore(STUDY_DB,STUDY_STORE,preparedStudy,false);
  await writeAllStore(AUDIO_DB,AUDIO_STORE,preparedAudio,false);
  for(var i=0;i<keys.length;i++)localStorage.setItem(keys[i],data.local[keys[i]]);
  status(state.edition);toast('تمت استعادة بيانات المصحف والتسجيلات والتفاسير المحفوظة. أعيدي فتح المصحف لتحديث العرض.');
 }catch(err){toast('تعذرت استعادة النسخة: '+(err&&err.message||'ملف غير صالح'))}})()};reader.readAsText(file)}
 function toggleMemorize(){var page=host.querySelector('#quranPage'),hidden=page.classList.toggle('quran-memorize-hidden');host.querySelector('#quranMemorizeToggle').textContent=hidden?'إظهار الآيات':'وضع الحفظ: إخفاء الآيات';toast(hidden?'وضع الحفظ مفعّل: حاولي استظهار الآيات':'تم إظهار نص الآيات')}
 function toast(s){var el=host.querySelector('#quranFeedback');if(el)el.textContent=s}
 function surahOptions(){var seen={};state.rows.forEach(function(x){if(!seen[x.surah])seen[x.surah]=x.surahName||('السورة '+x.surah)});return Object.keys(seen).sort(function(a,b){return Number(a)-Number(b)}).map(function(n){return '<option value="'+n+'">'+n+' — '+esc(seen[n])+'</option>'}).join('')}
 function applyPageTheme(){host.classList.remove('quran-theme-paper','quran-theme-white','quran-theme-green','quran-theme-night','quran-theme-classic');host.classList.add('quran-theme-'+state.pageTheme)}

 function quranTextPoint(root,offset){
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),node,last=null,remaining=offset;
  while((node=walker.nextNode())){last=node;if(remaining<=node.nodeValue.length)return {node:node,offset:remaining};remaining-=node.nodeValue.length}
  return last?{node:last,offset:last.nodeValue.length}:null;
 }
 function quranRichWords(html,row){
  var root=document.createElement('span');root.innerHTML=html;
  var plain=root.textContent||'',matches=[],tokenPattern=/\S+/gu,tokenMatch,out=[];
  // Android 8.1 devices may ship an older System WebView without String.prototype.matchAll.
  // Use RegExp.exec so downloaded ayat remain renderable on those devices.
  while((tokenMatch=tokenPattern.exec(plain))!==null){matches.push({0:tokenMatch[0],index:tokenMatch.index})}
  matches.forEach(function(match){
   var start=quranTextPoint(root,match.index),end=quranTextPoint(root,match.index+match[0].length);if(!start||!end)return;
   var range=document.createRange();range.setStart(start.node,start.offset);range.setEnd(end.node,end.offset);
   var word=document.createElement('span'),isNumber=/^[٠-٩۰-۹0-9]+$/u.test(match[0]);word.className='quran-word quran-verse'+(isNumber?' quran-ayah-number':'');word.dataset.ayah=String(row.ayah);word.dataset.surah=String(row.surah);word.tabIndex=out.length===0?0:-1;word.appendChild(range.cloneContents());out.push(word.outerHTML);
  });
  return out;
 }
 function quranWordWidth(html,ctx){
  var root=document.createElement('span');root.innerHTML=html;
  var plain=root.textContent||'',isNumber=html.indexOf('quran-ayah-number')>=0,key=ctx.font+'|'+(state.fontReady?'ready':'fallback')+'|'+plain+'|'+(isNumber?'number':'word'),cached=wordWidthCache.get(key);
  if(cached!==undefined)return cached;
  var width=ctx.measureText(plain).width;
  if(isNumber)width=width*.62+4;
  wordWidthCache.set(key,width);if(wordWidthCache.size>12000)wordWidthCache.delete(wordWidthCache.keys().next().value);
  return width;
 }

 function quranContentWidth(page,reading){
  var base=(page&&page.clientWidth)||(reading&&reading.clientWidth)||window.innerWidth;
  var pageGutter=0,textGutter=8;
  try{
   if(page&&window.getComputedStyle){
    var ps=window.getComputedStyle(page);
    pageGutter=(parseFloat(ps.paddingLeft)||0)+(parseFloat(ps.paddingRight)||0);
    var text=page.querySelector('.quran-page-text');
    if(text){var ts=window.getComputedStyle(text);textGutter=(parseFloat(ts.paddingLeft)||0)+(parseFloat(ts.paddingRight)||0)}
   }
  }catch(_){}
  return Math.max(150,Math.floor(base-pageGutter-textGutter-4));
 }
 function partitionMushafWordsByLines(words,lineCount,ctx,maxWidth,initialWidth){
  var count=Math.max(1,Math.min(30,Number(lineCount)||1)),groups=Array.from({length:count},function(){return []}),widths=words.map(function(word){return quranWordWidth(word,ctx)}),space=ctx.measureText(' ').width,cursor=0;
  for(var line=0;line<count&&cursor<words.length;line++){
   var remaining=words.length-cursor,remainingLines=count-line,remainingWidth=0;
   for(var n=cursor;n<words.length;n++)remainingWidth+=widths[n];
   remainingWidth+=Math.max(0,remaining-1)*space;
   var target=remainingWidth/remainingLines,available=Math.max(1,maxWidth-(line===0?initialWidth:0)),used=0,group=[];
   while(cursor<words.length){
    var next=used+(group.length?space:0)+widths[cursor];
    if(group.length&&next>available)break;
    if(group.length&&remaining>remainingLines&&Math.abs(next-target)>Math.abs(used-target))break;
    group.push(words[cursor++]);used=next;
    if(used>=available)break;
    remaining=words.length-cursor;
    if(remaining<=remainingLines-1)break;
   }
   groups[line]=group;
  }
  while(cursor<words.length)groups[count-1].push(words[cursor++]);
  return groups;
 }
 function renderPrintedMushafLines(rows){
  var lines=Array.from({length:15},function(){return []}),lineWidths=Array.from({length:15},function(){return 0}),page=host.querySelector('#quranPage'),reading=host.querySelector('.quran-reading-area'),maxWidth=quranContentWidth(page,reading),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),fontFamily=quranFontFamily(),fontSize=Math.max(14,Number(state.fontSize)||25),firstWord='',lastWord='',wordCount=0;
  ctx.font=fontSize+'px '+fontFamily;
  var spaceWidth=ctx.measureText(' ').width;
  rows.forEach(function(x){
   if(x.ayah===1&&x._pageSegment!=='end'){
    var surahLine=Math.max(1,x.lineStart-(x.surah===9?1:2));
    lines[surahLine-1].push('<span class="quran-surah-heading">سورة '+esc(x.surahName||('السورة '+x.surah))+'</span>');
    if(x.surah!==9){var basmallahLine=Math.max(1,x.lineStart-1);lines[basmallahLine-1].push('<span class="quran-basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>')}
   }
   var pure=x.text.replace(/[\u00a0\s]*[٠-٩۰-۹0-9]+$/u,''),displayText=state.edition==='warsh'?fixWarshKfgqpcDisplay(pure):pure,html=(state.tajweedEnabled?renderTajweedText(pure,x.surah,x.ayah):esc(displayText))+esc(x.text.slice(pure.length)),words=quranRichWords(html,x);
   var totalLines=Number(x._sourceLineCount)||Math.max(1,Number(x.lineEnd)-Number(x.lineStart)+1),offset=Number(x._sourceLineOffset)||0,initialWidth=lineWidths[Math.max(0,Number(x.lineStart)-1)]||0,parts=partitionMushafWordsByLines(words,totalLines,ctx,maxWidth,initialWidth),visibleCount=Math.max(1,Number(x.lineEnd)-Number(x.lineStart)+1);
   for(var i=0;i<visibleCount;i++){
    var sourceIndex=offset+i,part=parts[sourceIndex]||[];
    if(!part.length)continue;
    var lineNumber=Number(x.lineStart)+i,lineIndex=Math.max(0,Math.min(14,lineNumber-1)),width=part.reduce(function(sum,word){return sum+quranWordWidth(word,ctx)},0)+Math.max(0,part.length-1)*spaceWidth;
    lines[lineIndex].push(part.join(' '));lineWidths[lineIndex]+=width+(lines[lineIndex].length>1?spaceWidth:0);
    part.forEach(function(word){var probe=document.createElement('span');probe.innerHTML=word;var text=probe.textContent||'',partsOfWord=text.match(/\S+/g);if(partsOfWord)partsOfWord.forEach(function(value){if(!firstWord)firstWord=value;lastWord=value;wordCount++})});
   }
  });
  var pageStart=rows[0].surah+':'+rows[0].ayah,pageEnd=rows[rows.length-1].surah+':'+rows[rows.length-1].ayah;
  var lineHtml=lines.map(function(parts,index){var special=parts.some(function(part){return /quran-(?:surah-heading|basmala)/.test(part)});return '<div class="quran-mushaf-line'+(special?' quran-mushaf-special':'')+'" data-line="'+(index+1)+'">'+parts.join(' ')+'</div>'}).join('');
  return '<div class="quran-mushaf-lines" data-layout="printed-lines" data-line-count="15" data-layout-mode="printed" data-page-start="'+esc(pageStart)+'" data-page-end="'+esc(pageEnd)+'" data-first-word="'+esc(firstWord)+'" data-last-word="'+esc(lastWord)+'" data-word-count="'+wordCount+'" style="font-size:'+fontSize+'px">'+lineHtml+'</div>';
 }
 
 function renderMushafLines(rows){
  if(state.layoutMode==='printed')return renderPrintedMushafLines(rows);
  var page=host.querySelector('#quranPage'),reading=host.querySelector('.quran-reading-area');
  var maxWidth=quranContentWidth(page,reading),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  var fontFamily=quranFontFamily();
  var fontSize=Math.max(14,Number(state.fontSize)||25),lines=[],current=[],currentWidth=0;
  function setFont(){ctx.font=fontSize+'px '+fontFamily}
  function flush(){
   if(!current.length)return;
   var words=current;current=[];currentWidth=0;
   if(state.layoutMode!=='optimized'||words.length<3){lines.push(words);return}
   var count=words.length,space=ctx.measureText(' ').width,widths=words.map(function(word){return quranWordWidth(word,ctx)}),costs=new Array(count+1),next=new Array(count);
   costs[count]=0;
   for(var start=count-1;start>=0;start--){
    var used=0,best=Infinity,bestEnd=start;
    for(var end=start;end<count;end++){
     used+=widths[end]+(end>start?space:0);
     if(used>maxWidth&&end>start)break;
     var slack=Math.max(0,maxWidth-used),last=end===count-1;
     var penalty=slack*slack*(last?0.22:1);
     if(end===start&&!last)penalty+=maxWidth*maxWidth*0.45;
     var total=penalty+(costs[end+1]||0);
     if(total<best){best=total;bestEnd=end}
    }
    costs[start]=best;next[start]=bestEnd+1;
   }
   for(var at=0;at<count;){var stop=next[at]||count;lines.push(words.slice(at,stop));at=stop}
  }
  function addBlock(html){flush();lines.push([html])}
  setFont();
  rows.forEach(function(x){
   if(x.ayah===1){
    addBlock('<span class="quran-surah-heading">سورة '+esc(x.surahName||('السورة '+x.surah))+'</span>');
    if(x.surah!==9)addBlock('<span class="quran-basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>');
   }
   var pure=x.text.replace(/[\u00a0\s]*[٠-٩۰-۹0-9]+$/u,'');
   var displayText=state.edition==='warsh'?fixWarshKfgqpcDisplay(pure):pure;
   var html=(state.tajweedEnabled?renderTajweedText(pure,x.surah,x.ayah):esc(displayText))+esc(x.text.slice(pure.length));
   quranRichWords(html,x).forEach(function(word){
    var width=quranWordWidth(word,ctx),gap=current.length?ctx.measureText(' ').width:0;
    if(state.layoutMode!=='optimized'&&current.length&&currentWidth+gap+width>maxWidth){flush();gap=0}
    current.push(word);currentWidth+=gap+width;
   });
  });
  flush();
  var firstWord='',lastWord='',wordCount=0;
  lines.forEach(function(parts){parts.forEach(function(part){var probe=document.createElement('span');probe.innerHTML=part;var probeText=probe.textContent||'',probeWords=probeText.match(/\S+/g);if(probeWords)probeWords.forEach(function(value){if(!firstWord)firstWord=value;lastWord=value;wordCount++})})});
  var pageStart=rows[0].surah+':'+rows[0].ayah,pageEnd=rows[rows.length-1].surah+':'+rows[rows.length-1].ayah;
  var lineHtml=lines.map(function(parts,index){
   var special=parts.length===1&&/<span class="quran-(surah-heading|basmala)"/.test(parts[0]);
   return '<div class="quran-mushaf-line'+(special?' quran-mushaf-special':'')+'" data-line="'+(index+1)+'">'+parts.join(' ')+'</div>';
  }).join('');
  return '<div class="quran-mushaf-flow" data-line-count="'+lines.length+'" data-layout="continuous" data-layout-mode="'+esc(state.layoutMode)+'" data-page-start="'+esc(pageStart)+'" data-page-end="'+esc(pageEnd)+'" data-first-word="'+esc(firstWord)+'" data-last-word="'+esc(lastWord)+'" data-word-count="'+wordCount+'" style="font-size:'+fontSize+'px">'+lineHtml+'</div>';
 }
 function fitMushafWordsToPage(container){
  var text=container&&container.querySelector('.quran-page-text');
  var flow=container&&container.querySelector('.quran-mushaf-flow, .quran-mushaf-lines');
  if(!text||!flow||!flow.querySelectorAll)return;
  // Include centered surah headings and basmala in viewport fitting, not only verse words.
  var words=flow.querySelectorAll('.quran-word, .quran-surah-heading, .quran-basmala');
  if(!words.length)return;
  var computed=window.getComputedStyle?window.getComputedStyle(flow):null;
  var initial=parseFloat(flow.style.fontSize)||parseFloat(computed&&computed.fontSize)||Number(state.fontSize)||25;
  var size=Math.max(12,initial),overflow=false,lastWorst=0;
  function measure(){
   var rect=text.getBoundingClientRect();
   var style=window.getComputedStyle?window.getComputedStyle(text):null;
   var left=rect.left+(parseFloat(style&&style.paddingLeft)||0)+1;
   var right=rect.right-(parseFloat(style&&style.paddingRight)||0)-1;
   var available=Math.max(1,right-left),worst=0;
   for(var i=0;i<words.length;i++){
    var wordRect=words[i].getBoundingClientRect();
    if(!wordRect.width)continue;
    worst=Math.max(worst,left-wordRect.left,wordRect.right-right,0);
   }
   return {worst:worst,available:available};
  }
  var passes=0;
  for(var pass=0;pass<10;pass++){
   passes=pass+1;
   var result=measure();lastWorst=result.worst;
   if(result.worst<=0.75){overflow=false;break}
   overflow=true;
   if(size<=12.01)break;
   var factor=Math.max(0.88,Math.min(0.985,1-(result.worst/result.available)*1.8));
   var next=Math.max(12,size*factor);
   if(next>=size-0.01)break;
   size=next;
   flow.style.setProperty('font-size',size.toFixed(2)+'px','important');
  }
  var finalResult=measure();lastWorst=finalResult.worst;overflow=lastWorst>0.75;
  flow.setAttribute('data-viewport-fit-scale',(size/initial).toFixed(3));
  flow.setAttribute('data-viewport-fit-passes',String(passes));
  flow.setAttribute('data-viewport-overflow',overflow?'true':'false');
  flow.setAttribute('data-viewport-overflow-px',lastWorst.toFixed(2));
 }
 var QURAN_READING_STATS_KEY='noor_quran_daily_reading_stats_v1',QURAN_DAILY_GOAL_KEY='noor_quran_daily_goal_v1';
 function quranDateKey(date){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')}
 function readQuranReadingStats(){try{var value=JSON.parse(localStorage.getItem(QURAN_READING_STATS_KEY)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch(_){return {}}}
 function quranDailyGoal(){try{var value=Number(localStorage.getItem(QURAN_DAILY_GOAL_KEY));return [1,2,3,5,10,15,20].indexOf(value)>=0?value:2}catch(_){return 2}}
 function renderQuranReadingStats(){
  var summary=host.querySelector('#quranReadingStatsSummary'),streakLabel=host.querySelector('#quranReadingStreak'),bar=host.querySelector('#quranReadingGoalBar'),goalSelect=host.querySelector('#quranDailyPageGoal'),status=host.querySelector('#quranReadingGoalStatus');
  if(!summary||!streakLabel||!bar||!goalSelect||!status)return;
  var data=readQuranReadingStats(),today=new Date(),todayKey=quranDateKey(today),pages=Array.isArray(data[todayKey])?data[todayKey]:[],goal=quranDailyGoal(),done=pages.length,percent=Math.min(100,Math.round(done/goal*100));
  var cursor=new Date(today.getFullYear(),today.getMonth(),today.getDate(),12);
  if(!pages.length)cursor.setDate(cursor.getDate()-1);
  var streak=0;
  for(var i=0;i<120;i++){var key=quranDateKey(cursor),dayPages=data[key];if(!Array.isArray(dayPages)||!dayPages.length)break;streak++;cursor.setDate(cursor.getDate()-1)}
  summary.textContent='صفحات اليوم: '+done+' من '+goal;
  streakLabel.textContent='أيام القراءة المتتابعة: '+streak;
  bar.style.width=percent+'%';bar.setAttribute('aria-valuenow',String(percent));
  goalSelect.value=String(goal);
  status.textContent=done>=goal?'أحسنتِ، حققتِ هدف القراءة اليومي.':'بقي '+Math.max(0,goal-done)+' صفحة لإكمال هدف اليوم.';
 }
 function recordQuranPageVisit(page){
  var number=Number(page);if(!Number.isFinite(number)||number<1)return;
  var data=readQuranReadingStats(),today=quranDateKey(new Date()),pages=Array.isArray(data[today])?data[today]:[];
  if(pages.indexOf(number)<0){pages.push(number);pages.sort(function(a,b){return a-b});data[today]=pages;
   var keys=Object.keys(data).sort();while(keys.length>120){delete data[keys.shift()]}
   try{localStorage.setItem(QURAN_READING_STATS_KEY,JSON.stringify(data))}catch(_){toast('مساحة التخزين ممتلئة؛ تعذر حفظ إحصاءات القراءة')}
  }
  renderQuranReadingStats();
 }
function renderReader(){
  var rows=pageRows();if(!rows.length){var empty=host.querySelector('#quranPage'),info=host.querySelector('#quranPageInfo');if(empty){empty.style.display='block';empty.innerHTML='<div class="quran-empty">لا توجد آيات مسجلة لهذه الصفحة في بيانات الرواية المحمّلة. تحققي من اكتمال التنزيل، ثم احذفي النسخة وأعيدي تنزيلها إذا استمرت المشكلة.</div>'}if(info)info.textContent='تعذر عرض الصفحة '+state.page;return false}recordQuranPageVisit(state.page);
  var first=rows[0],last=rows[rows.length-1],container=host.querySelector('#quranPage');
   var cacheWidth=quranContentWidth(container,host.querySelector('.quran-reading-area'));
  var cacheKey=[state.edition,state.page,state.fontSize,state.fontReady?1:0,state.fontMode,state.tajweedEnabled?1:0,state.tajweedPalette,state.layoutMode,cacheWidth,rows.length].join('|');
  var text=pageRenderCache.get(cacheKey);
  if(!text){try{text=renderMushafLines(rows);if(typeof text!=='string'||!text.trim())throw new Error('empty page markup')}catch(renderError){if(window.console&&typeof console.error==='function')console.error('NOOR Quran page render failed',renderError);container.style.display='block';container.innerHTML='<div class="quran-empty">تعذر تجهيز محتوى هذه الصفحة للعرض. لم تُحذف بيانات المصحف؛ أعيدي فتح الرواية، وإذا تكرر الخطأ احذفي النسخة وأعيدي تنزيلها.</div>';var renderInfo=host.querySelector('#quranPageInfo');if(renderInfo)renderInfo.textContent='تعذر تجهيز الصفحة '+state.page;return false}pageRenderCache.set(cacheKey,text);if(pageRenderCache.size>24)pageRenderCache.delete(pageRenderCache.keys().next().value);}
  container.innerHTML='<div class="quran-page-head"><span>الجزء '+first.juz+'</span><span>الصفحة '+state.page+'</span></div><div class="quran-page-text" style="font-size:'+state.fontSize+'px;font-family:'+quranFontFamily()+'">'+text+'</div><div class="quran-page-foot">نور · رواية '+editions[state.edition].label+'</div>';var openingPage=first.surah===1&&first.ayah===1?'fatihah':(first.surah===2&&first.ayah===1?'baqarah':'');
  container.classList.toggle('quran-opening-page',!!openingPage);
  container.classList.toggle('quran-opening-fatiha',openingPage==='fatihah');
  container.classList.toggle('quran-opening-baqarah',openingPage==='baqarah');
  container.setAttribute('data-opening-page',openingPage||'');
  container.setAttribute('data-page-number',String(state.page));
  container.style.setProperty('--quran-font-size',state.fontSize+'px');
  // Make the page measurable and apply its selected Tajweed palette before fitting.
  // A hidden page reports zero-width glyph rectangles, which would silently skip fitting.
  container.style.display='block';
  host.classList.remove('quran-palette-qte','quran-palette-given','quran-palette-dar');host.classList.add('quran-palette-'+state.tajweedPalette);
  applyPageTheme();
  // Measure only after the page, theme, font and palette styles are active.
  fitMushafWordsToPage(container);
  var pct=Math.round(state.page/totalPages()*100),hizbIndex=0;for(var hi=0;hi<HIZB_STARTS.length;hi++){var hs=HIZB_STARTS[hi];if(first.surah>hs[0]||(first.surah===hs[0]&&first.ayah>=hs[1]))hizbIndex=hi;else break}var pageMarks=bookmarkList(state.edition).filter(function(mark){return Number(mark.page)===state.page}).length,markers=[];if(first.ayah===1)markers.push('بداية السورة');if(first.ayah===1&&first.juz>1)markers.push('بداية الجزء');if(HIZB_STARTS[hizbIndex]&&first.surah===HIZB_STARTS[hizbIndex][0]&&first.ayah===HIZB_STARTS[hizbIndex][1])markers.push('بداية الحزب');if(pageMarks)markers.push('علامة محفوظة '+pageMarks);host.querySelector('#quranPageInfo').textContent='صفحة '+state.page+' / '+totalPages()+' · '+pct+'٪';host.style.setProperty('--quran-page-progress',pct+'%');var topSurah=host.querySelector('#quranTopSurah'),topProgress=host.querySelector('#quranTopProgress'),topJuz=host.querySelector('#quranMetaJuz'),topHizb=host.querySelector('#quranMetaHizb'),topMarkers=host.querySelector('#quranMetaMarks');if(topSurah)topSurah.textContent='سورة '+String(first.surahName||'').replace(/^\s*سورة\s*/,'');if(topJuz)topJuz.textContent='الجزء '+first.juz;if(topHizb)topHizb.textContent='الحزب '+(Math.floor(hizbIndex/2)+1)+' · '+(hizbIndex%2?'النصف الثاني':'النصف الأول');if(topMarkers)topMarkers.textContent=markers.length?markers.join(' · '):'لا توجد علامة';if(topProgress){topProgress.style.width=pct+'%';var track=topProgress.parentNode;if(track){track.setAttribute('aria-valuemax',String(totalPages()));track.setAttribute('aria-valuenow',String(state.page))}}var phoneLegend=host.querySelector('#quranPhoneTajweed');if(phoneLegend){phoneLegend.classList.toggle('quran-phone-tajweed-warsh',state.edition==='warsh');phoneLegend.classList.toggle('quran-phone-tajweed-hafs',state.edition==='hafs');phoneLegend.innerHTML=tajweedPhoneLegendHtml();}host.querySelector('#quranEditionLabel').textContent='رواية '+editions[state.edition].label;host.querySelector('#quranPage').style.display='block';
  host.querySelector('#quranPrev').disabled=state.page<=1;host.querySelector('#quranNext').disabled=state.page>=totalPages();
  var barPrev=host.querySelector('#quranBarPrev'),barNext=host.querySelector('#quranBarNext');
  if(barPrev){barPrev.disabled=state.page<=1;barPrev.setAttribute('aria-disabled',barPrev.disabled?'true':'false')}
  if(barNext){barNext.disabled=state.page>=totalPages();barNext.setAttribute('aria-disabled',barNext.disabled?'true':'false')}
  host.querySelector('#quranPageSelect').value=String(state.page);
  host.querySelector('#quranSurahSelect').value=String(first.surah);host.querySelector('#quranJuzSelect').value=String(first.juz);
  var bm=bookmarkList(state.edition);host.querySelector('#quranBookmarkInfo').textContent=bm.length?'العلامات المرجعية المحفوظة: '+bm.length:'لا توجد علامات مرجعية لهذه الرواية بعد';renderBookmarks();
  var tajweedPanel=host.querySelector('#quranTajweedPanel');if(tajweedPanel)tajweedPanel.hidden=false;
  var legend=host.querySelector('.quran-tajweed-legend-items');if(legend)legend.innerHTML=tajweedLegendHtml();
  var legendSummary=host.querySelector('.quran-tajweed-legend>summary');if(legendSummary)legendSummary.textContent=state.edition==='warsh'?(state.tajweedPalette==='qte'?'مفتاح QTE — قواعده فقط':state.tajweedPalette==='dar'?'ألوان دار المعرفة — مواضع ورش المتاحة':'مفتاح المعطى — قواعده فقط'):'مفتاح قواعد التجويد';
  var paletteDescription=host.querySelector('#quranTajweedPaletteDescription');if(paletteDescription)paletteDescription.textContent=state.edition==='warsh'?(state.tajweedPalette==='qte'?'QTE: يعرض مواضع ورش من محرك Quran Tajweed Engine بلوحته اللونية الأصلية.':state.tajweedPalette==='dar'?'تُعرض 70 علامة حرفية مثبتة بصرياً فقط على 18 صفحة؛ بقية المواضع لا تُلوّن حتى اعتماد حروفها.':'المعطى: يستخدم مواضع QTE نفسها الموجودة في ملفك المرفق، لكن بألوان الملف الأصلية؛ الاختلاف هنا في لوحة الألوان لا في مصدر الأحكام.'):'قواعد عامة للتجويد، وهي طبقة تعليمية آلية وليست بديلاً عن المصحف المعتمد أو التلقي.';
  var paletteSource=host.querySelector('#quranTajweedPaletteSource');if(paletteSource)paletteSource.textContent=state.edition==='warsh'?(state.tajweedPalette==='qte'?'مصدر QTE: 14,139 نطاقاً حرفياً موثقاً في بيانات ورش، موزعة على 6,214 آية.':state.tajweedPalette==='dar'?'سجل دار المعرفة: '+(darPublisherMap?darPublisherMap.verifiedGlyphSpanCount.toLocaleString('ar')+' حرفاً مؤكداً عبر '+darPublisherMap.reviewedPrintedPages.length.toLocaleString('ar')+' صفحة مراجعة، مع شواهد للأحكام '+darPublisherMap.representedRules+'/'+darPublisherMap.totalRules+'. الباقي لم يعتمد بعد.':'الخريطة غير محملة.')+'':'مصدر المعطى: ملف HTML المرفق يحتوي مواضع QTE نفسها (14,139 نطاقاً) مع دليل ألوان مستقل؛ ليست مجموعة أحكام مستقلة عن QTE.'):'محرك Quran Tajweed Engine مفتوح المصدر بترخيص MIT.';
  var tajweedToggle=host.querySelector('#quranTajweedToggle');if(tajweedToggle){tajweedToggle.disabled=false;tajweedToggle.checked=state.tajweedEnabled}var toggleLabel=host.querySelector('#quranTajweedToggleLabel');if(toggleLabel)toggleLabel.textContent=state.edition==='warsh'?(state.tajweedPalette==='qte'?'تلوين ورش — قواعد QTE فقط':state.tajweedPalette==='dar'?'تلوين ورش — ألوان دار المعرفة':'تلوين ورش — ألوان الملف المرفق'):'تلوين أحكام التجويد'
  onQuranPageShown();
 }
 async function openEdition(e){
  if(!editions[e])return;var requestId=++editionOpenRequest,previousEdition=state.edition;state.edition=e;if(previousEdition&&previousEdition!==e){status(previousEdition);state.rows=[];pageRowsIndex=Object.create(null);pageRenderCache.clear();state.fontReady=false;state.page=1;state.selectedAyah=null;var switchingPage=host.querySelector('#quranPage');if(switchingPage){switchingPage.style.display='block';switchingPage.innerHTML='<div class="quran-empty">جارٍ فتح رواية '+editions[e].label+'…</div>'}var switchingInfo=host.querySelector('#quranPageInfo');if(switchingInfo)switchingInfo.textContent='جارٍ تحميل الرواية'}updateWarshReciterVisibility();try{localStorage.setItem('noor_quran_edition_v1',e)}catch(_){}try{state.tajweedEnabled=e==='warsh'?(localStorage.getItem(state.tajweedPalette==='dar'?'noor_quran_warsh_dar_v1':'noor_quran_warsh_qte_v1')!=='0'):(localStorage.getItem('noor_quran_tajweed_v1')!=='0')}catch(_){state.tajweedEnabled=true}host.querySelector('#quranEdition').value=e;host.querySelector('#quranReadTools').hidden=true;var savedEdition=await get(e);if(requestId!==editionOpenRequest||state.edition!==e)return;
  if(!hasValidEditionData(e,savedEdition)){state.rows=[];pageRowsIndex=Object.create(null);pageRenderCache.clear();state.fontReady=false;state.maxPage=604;state.page=1;state.selectedAyah=null;var editionLabel=host.querySelector('#quranEditionLabel');if(editionLabel)editionLabel.textContent='رواية '+editions[e].label;var emptyPage=host.querySelector('#quranPage');if(emptyPage){emptyPage.style.display='block';emptyPage.innerHTML='<div class="quran-empty">'+(savedEdition?'بيانات هذه الرواية غير مكتملة أو تالفة. احذفي النسخة ثم أعيدي تنزيلها.':'هذه الرواية غير محمّلة بعد. افتحي الإعدادات ثم اختاري تحميل الرواية للقراءة دون إنترنت.')+'</div>'}var emptyInfo=host.querySelector('#quranPageInfo');if(emptyInfo)emptyInfo.textContent=savedEdition?'النسخة غير مكتملة':'الرواية غير محمّلة';progress(e,savedEdition?'النسخة غير مكتملة — احذفيها وأعيدي تنزيلها':'حمّلي هذه الرواية أولاً لبدء القراءة',0);status(e);return}
  // Render the verified text data immediately with a safe system-font fallback.
  // Do not make the whole Mushaf page wait for FontFace decoding to finish.
  var editionRows=savedEdition.rows;state.rows=editionRows;buildPageRowsIndex();state.maxPage=Math.max.apply(null,state.rows.map(function(x){return Number(x.pageEnd)||(Number(x.lineEnd)<Number(x.lineStart)?Number(x.page)+1:Number(x.page)||1)}));state.fontReady=false;
  var bm=saved()[e],last=0;try{last=parseInt(localStorage.getItem('noor_quran_last_v2_'+e),10)||0}catch(_){}state.page=last>0&&last<=totalPages()?last:(bm&&bm.page&&bm.page<=totalPages()?bm.page:1);
  var sel=host.querySelector('#quranPageSelect');sel.innerHTML=Array.from({length:state.maxPage},function(_,i){return '<option value="'+(i+1)+'">'+(i+1)+'</option>'}).join('');
  host.querySelector('#quranSurahSelect').innerHTML=surahOptions();host.querySelector('#quranReadTools').hidden=false;if(switchQuranSettingsTab)switchQuranSettingsTab('quranSettingsRead',false);host.querySelector('#quranJuzSelect').innerHTML=Array.from({length:30},function(_,i){return '<option value=\"'+(i+1)+'\">الجزء '+(i+1)+'</option>'}).join('');renderReader();status(e);
  var fontReady=await loadFont(e,savedEdition.font);if(requestId!==editionOpenRequest||state.edition!==e)return;
  if(fontReady){state.fontReady=true;pageRenderCache.clear();renderReader();}
 }
 function normalizeSearch(s){return String(s||'').normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,' ').trim()}
 function searchForms(s){var base=normalizeSearch(s),forms=[base];if(base.indexOf('شيئا')>=0)forms.push(base.replace(/شيئا/g,'شئا'));if(base.indexOf('شئا')>=0)forms.push(base.replace(/شئا/g,'شيئا'));return forms.filter(function(x,i,a){return x&&a.indexOf(x)===i})}
 function search(q){
  var terms=searchForms(q),box=host.querySelector('#quranSearchResults');if(!terms.length){box.innerHTML='';return}
  var found=state.rows.filter(function(x){var hay=normalizeSearch(String(x.search||'')+' '+String(x.text||''));return terms.some(function(term){return hay.includes(term)})}).slice(0,40);
  box.innerHTML=found.length?found.map(function(x){return '<button type="button" class="quran-search-result" data-page="'+x.page+'"><b>'+esc(x.surahName)+' · '+x.surah+':'+x.ayah+'</b><span>'+esc(x.text)+'</span></button>'}).join(''):'<div class="muted">لا توجد نتائج في الرواية المحمّلة.</div>';
  box.querySelectorAll('[data-page]').forEach(function(b){b.onclick=function(){state.page=Number(b.dataset.page);renderReader();host.querySelector('#quranSearchResults').innerHTML='';host.querySelector('#quranSearch').value='';host.querySelector('#quranPage').scrollIntoView({behavior:'smooth',block:'start'})}})
 }

 function plainAyah(t){return String(t||'').replace(/[\s\u00a0]*[٠-٩۰-۹0-9]+$/u,'')}
 function openSheet(mode,tab){sheetMode=mode;if(tab)sheetTab[mode]=tab;var sh=host.querySelector('#quranSheet');if(!sh)return;sh.hidden=false;renderSheet();if(mode==='search'){var i=host.querySelector('#qsInput');if(i)i.focus()}}
 function closeSheet(){var sh=host.querySelector('#quranSheet');if(sh)sh.hidden=true}
 function firstRows(key){var seen={},out=[];state.rows.forEach(function(x){if(!seen[x[key]]){seen[x[key]]=1;out.push(x)}});return out}
 function hizbRows(){return HIZB_STARTS.map(function(pair,i){var x=state.rows.find(function(r){return r.surah===pair[0]&&r.ayah===pair[1]});return x?{hizb:i+1,page:x.page,surah:x.surah,ayah:x.ayah,surahName:x.surahName}:null}).filter(Boolean)}
 function togglePinnedSurah(value){var n=Number(value);if(!Number.isInteger(n)||n<1||n>114)return;var i=pinnedSurahs.indexOf(n);if(i>=0){pinnedSurahs.splice(i,1);toast('أزيلت السورة من المثبتة')}else{pinnedSurahs.push(n);pinnedSurahs.sort(function(a,b){return a-b});toast('أضيفت السورة إلى المثبتة')}try{localStorage.setItem('noor_quran_pinned_surahs_v1',JSON.stringify(pinnedSurahs))}catch(_){toast('تعذر حفظ قائمة السور المثبتة')}renderSheet()}
 function surahIndexCard(x){var list=state.rows.filter(function(r){return r.surah===x.surah}),last=list[list.length-1]||x,pinned=pinnedSurahs.indexOf(Number(x.surah))>=0;return '<div class="qs-index-row"><button type="button" class="qs-cell" data-go="'+x.page+'" data-s="'+x.surah+'" data-a="'+x.ayah+'"><i>'+x.surah+'</i><b>'+esc(String(x.surahName||'').replace(/^\s*سورة\s*/,''))+'</b><small>'+list.length+' آية · الصفحات '+x.page+'–'+last.page+'</small></button><button type="button" class="qs-pin'+(pinned?' is-pinned':'')+'" data-pin-surah="'+x.surah+'" aria-label="'+(pinned?'إزالة السورة من المثبتة':'تثبيت السورة')+'" title="'+(pinned?'إزالة من المثبتة':'تثبيت السورة')+'">'+(pinned?'★':'☆')+'</button></div>'}
 function tabsHtml(items,cur){return items.map(function(t){return '<button type="button" data-tab="'+t[0]+'" aria-pressed="'+(t[0]===cur)+'">'+t[1]+'</button>'}).join('')}
 function sheetResult(x){return '<button type="button" class="qs-item" data-go="'+x.page+'" data-s="'+x.surah+'" data-a="'+x.ayah+'"><b>'+esc(x.surahName)+' · '+x.surah+':'+x.ayah+'</b><span>'+esc(plainAyah(x.text))+'</span><small>صفحة '+x.page+'</small></button>'}
 function allMarks(){var all=saved(),out=[];['hafs','warsh'].forEach(function(e){bookmarkList(e).forEach(function(x){out.push({e:e,x:x})})});return out}
 function marksHtml(){var l=allMarks();if(!l.length)return '<div class="qs-empty">لا توجد علامات بعد. احفظي موضعاً أو حددي آية ثم اختاري «علامة».</div>';return l.map(function(v,i){var x=v.x;return '<div class="qs-mark"><button type="button" class="qs-item" data-mk="'+i+'"><b>'+esc(x.surahName||('السورة '+x.surah))+' · '+x.surah+':'+x.ayah+' <em>'+(v.e==='hafs'?'حفص':'ورش')+'</em></b><span>'+esc(String(x.text||'').slice(0,90))+'</span><small>صفحة '+x.page+' · المجموعة: '+esc(x.group||'عام')+'</small></button><button type="button" class="qs-del" data-md="'+i+'" aria-label="حذف العلامة">حذف</button></div>'}).join('')}
 function khatmaStorageKey(){return KEY_KHATMA+'_'+state.edition}
 function khatmaData(){try{var key=khatmaStorageKey(),value=JSON.parse(localStorage.getItem(key)||'null');if(value)return value;var legacy=JSON.parse(localStorage.getItem(KEY_KHATMA)||'null');if(legacy){localStorage.setItem(key,JSON.stringify(legacy));localStorage.removeItem(KEY_KHATMA);return legacy}return null}catch(_){return null}}
 function khatmaSave(v){try{localStorage.setItem(khatmaStorageKey(),JSON.stringify(v));return true}catch(_){toast('تعذر حفظ الختمة في مساحة التخزين');return false}}
 function khatmaMark(page){var k=khatmaData();if(!k||page<1||page>totalPages())return;k.read=k.read||{};if(!k.read[page]){k.read[page]=1;khatmaSave(k);if(!host.querySelector('#quranSheet').hidden&&sheetMode==='marks'&&sheetTab.marks==='k')renderSheet()}}
 function khatmaInfo(k){var start=new Date(k.start+'T00:00:00'),today=new Date(),d0=new Date(today.getFullYear(),today.getMonth(),today.getDate()),s0=new Date(start.getFullYear(),start.getMonth(),start.getDate()),idx=Math.max(0,Math.floor((d0-s0)/86400000)),day=Math.min(idx,k.days-1),read=k.read||{},count=Object.keys(read).length,from=Math.floor(totalPages()*day/k.days)+1,to=Math.min(totalPages(),Math.ceil(totalPages()*(day+1)/k.days)),left=[],owed=0;for(var p=from;p<=to;p++)if(!read[p])left.push(p);for(var q=1;q<=to;q++)if(!read[q])owed++;var next=1;while(next<=totalPages()&&read[next])next++;return {idx:idx,count:count,from:from,to:to,left:left,owed:owed,next:left.length?left[0]:Math.min(totalPages(),next)}}
 function khatmaHtml(){var k=khatmaData();if(!k)return '<p class="qs-note">اختاري مدة الختمة، وسيحسب التطبيق وردك اليومي ويتابع الصفحات التي تقرئينها بعد البقاء فيها عدة ثوانٍ.</p><div class="qs-grid qs-grid-2">'+[7,15,30,60].map(function(n){return '<button type="button" class="qs-cell" data-kh="new:'+n+'"><i>'+n+'</i><b>'+(n===7?'أسبوع':n===15?'نصف شهر':n===30?'شهر':'شهران')+'</b><small>'+Math.ceil(totalPages()/n)+' صفحة يومياً</small></button>'}).join('')+'</div>';var f=khatmaInfo(k),pct=Math.round(f.count/totalPages()*100);if(f.count>=totalPages())return '<div class="qs-done">أتممتِ الختمة، تقبّل الله منك.</div><button type="button" class="qs-btn" data-kh="reset">بدء ختمة جديدة</button>';return '<div class="qs-bar"><i style="width:'+pct+'%"></i></div><div class="qs-stats"><span><b>'+f.count+'</b> / '+totalPages()+' صفحة</span><span><b>'+pct+'%</b></span></div><div class="qs-today"><small>اليوم '+Math.min(f.idx+1,k.days)+' من '+k.days+'</small><b>ورد اليوم: الصفحات '+f.from+' – '+f.to+'</b><span>'+(f.left.length?'المتبقي اليوم '+f.left.length+' صفحة':'أتممتِ ورد اليوم')+(f.owed>f.left.length?' · المتأخر '+(f.owed-f.left.length)+' صفحة':'')+'</span></div><div class="qs-row"><button type="button" class="qs-btn" data-kh="go">تابعي القراءة (ص '+f.next+')</button><button type="button" class="qs-btn soft" data-kh="mark">تسجيل الصفحة الحالية</button></div><button type="button" class="qs-link" data-kh="reset">إنهاء الختمة وإعادة الضبط</button>'}
 function quranStatsHtml(){var marks=bookmarkList(state.edition),reviews=reviewList(state.edition),due=dueReviews(state.edition),notes=ayahNotes(),noteCount=Object.keys(notes).filter(function(k){return k.indexOf(state.edition+':')===0}).length,k=khatmaData(),pages=k&&k.read?Object.keys(k.read).length:0,classroom=classroomRead(),assignments=classroom.assignments.length,completed=classroom.assignments.filter(function(x){return x.status==='completed'||x.status==='reviewed'}).length;return '<div class="qs-note">ملخص تقدمك في رواية <b>'+esc(editions[state.edition].label)+'</b> — البيانات محفوظة على هذا الجهاز.</div><div class="qs-grid qs-grid-2"><div class="qs-cell"><i>'+marks.length+'</i><b>علامات مرجعية</b><small>مواضع محفوظة</small></div><div class="qs-cell"><i>'+noteCount+'</i><b>ملاحظات</b><small>فوائد وتدبرات</small></div><div class="qs-cell"><i>'+reviews.length+'</i><b>آيات للمراجعة</b><small>منها '+due.length+' مستحقة اليوم</small></div><div class="qs-cell"><i>'+pages+'</i><b>صفحات الختمة</b><small>من أصل '+totalPages()+'</small></div><div class="qs-cell"><i>'+assignments+'</i><b>تكليفات الحلقة</b><small>أُنجز '+completed+' منها</small></div><div class="qs-cell"><i>'+Math.round(pages/totalPages()*100)+'٪</i><b>إنجاز الختمة</b><small>بحسب الصفحات المسجلة</small></div></div><p class="qs-note">يمكنك حفظ بياناتك من زر «النسخ الاحتياطي لبيانات المصحف» في إعدادات القراءة. لا تشمل هذه الإحصاءات ما لم يتم تسجيله يدوياً.</p>'}
 function renderSheet(){var sh=host.querySelector('#quranSheet'),title=sh.querySelector('.qs-title'),tabs=sh.querySelector('.qs-tabs'),body=sh.querySelector('.qs-body');if(!state.rows.length){title.textContent='المصحف';tabs.innerHTML='';body.innerHTML='<div class="qs-empty">حمّلي الرواية أولاً من الإعدادات.</div>';return}if(sheetMode==='index'){title.textContent='فهرس المصحف';tabs.innerHTML=tabsHtml([['s','السور'],['j','الأجزاء'],['h','الأحزاب'],['p','المثبتة']],sheetTab.index);if(sheetTab.index==='s'||sheetTab.index==='p'){var list=firstRows('surah');if(sheetTab.index==='p')list=list.filter(function(x){return pinnedSurahs.indexOf(Number(x.surah))>=0});body.innerHTML=list.length?'<div class="qs-grid qs-surah-grid">'+list.map(surahIndexCard).join('')+'</div>':(sheetTab.index==='p'?'<div class="qs-empty">لم تثبّتي سوراً بعد. اضغطي ☆ بجانب أي سورة لإضافتها هنا.</div>':'<div class="qs-empty">لا توجد بيانات للسور.</div>')}else if(sheetTab.index==='h'){body.innerHTML='<div class="qs-grid">'+hizbRows().map(function(x){return '<button type="button" class="qs-cell" data-go="'+x.page+'" data-s="'+x.surah+'" data-a="'+x.ayah+'"><i>'+x.hizb+'</i><b>الحزب '+x.hizb+'</b><small>'+esc(x.surahName||('السورة '+x.surah))+' · '+x.surah+':'+x.ayah+' · صفحة '+x.page+'</small></button>'}).join('')+'</div>'}else{body.innerHTML='<div class="qs-grid">'+firstRows('juz').map(function(x){return '<button type="button" class="qs-cell" data-go="'+x.page+'" data-s="'+x.surah+'" data-a="'+x.ayah+'"><i>'+x.juz+'</i><b>الجزء '+x.juz+'</b><small>'+esc(x.surahName||'')+' · صفحة '+x.page+'</small></button>'}).join('')+'</div>'}}else if(sheetMode==='search'){title.textContent='البحث في الآيات';tabs.innerHTML='';body.innerHTML='<input id="qsInput" class="qs-input" type="search" inputmode="search" placeholder="كلمة من الآية أو رقم مثل 2:255" autocomplete="off"><div id="qsCount" class="qs-count"></div><div id="qsResults" class="qs-results"></div>';runSheetSearch('')}else{title.textContent='علاماتي والختمة';tabs.innerHTML=tabsHtml([['b','العلامات'],['k','الختمة'],['r','المراجعة'],['s','إحصائياتي']],sheetTab.marks);body.innerHTML=sheetTab.marks==='b'?marksHtml():sheetTab.marks==='r'?reviewHtml():sheetTab.marks==='s'?quranStatsHtml():khatmaHtml()}}
 function runSheetSearch(q){var box=host.querySelector('#qsResults'),cnt=host.querySelector('#qsCount');if(!box)return;q=String(q||'').trim();var normalizedDigits=q.replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}),ref=/^(\d{1,3})\s*[:：،\-\/. ]\s*(\d{1,3})$/.exec(normalizedDigits);if(ref){var row=state.rows.find(function(x){return x.surah===+ref[1]&&x.ayah===+ref[2]});cnt.textContent='';box.innerHTML=row?sheetResult(row):'<div class="qs-empty">لا توجد آية بهذا الرقم.</div>';return}var term=normalizeSearch(q);if(term.length<2){cnt.textContent='';box.innerHTML='<div class="qs-empty">اكتبي حرفين فأكثر للبحث، أو رقم آية مثل 2:255.</div>';return}var found=state.rows.filter(function(x){return normalizeSearch(x.search).indexOf(term)>=0});cnt.textContent=found.length?found.length+' نتيجة'+(found.length>80?' — تظهر أول 80':''):'';box.innerHTML=found.length?found.slice(0,80).map(sheetResult).join(''):'<div class="qs-empty">لا توجد نتائج.</div>'}
 function goSheetTo(page,s,a){closeSheet();state.page=Number(page)||1;renderReader();if(s&&a){var x=state.rows.find(function(r){return r.surah===Number(s)&&r.ayah===Number(a)}),el=host.querySelector('.quran-verse[data-surah="'+s+'"][data-ayah="'+a+'"]');if(x&&el){host.querySelectorAll('.quran-verse[data-surah="'+s+'"][data-ayah="'+a+'"]').forEach(function(v){v.classList.add('selected')});state.selectedAyah=x;showAyahBar(x,'');el.scrollIntoView({block:'center'})}}else{var p=host.querySelector('#quranPage');if(p)p.scrollTop=0}}
 function showAyahBar(x,rule){var bar=host.querySelector('#quranAyahBar');if(!bar)return;bar.hidden=false;bar.innerHTML='<div class="qab-info"><b>'+esc(String(x.surahName||'').replace(/^\s*سورة\s*/,''))+' · '+x.ayah+'</b>'+(rule?'<span class="qab-rule">'+esc(rule)+'</span>':'')+'</div><div class="qab-actions"><button type="button" data-qa="review">للمراجعة</button><button type="button" data-qa="mark">☆ علامة</button><button type="button" data-qa="copy">نسخ</button><button type="button" data-qa="share">مشاركة</button><button type="button" data-qa="study">تفسير</button><button type="button" data-qa="note">ملاحظة</button><button type="button" data-qa="speak">استماع</button><button type="button" data-qa="close" aria-label="إغلاق">×</button></div>'}
 var tajweedRuleExplanations={
lamShamsiyah:'تُدغم لام «أل» في الحرف الشمسي الذي بعدها، ويُشدّد الحرف الشمسي في النطق ولا تُنطق اللام.',
lamShamsiyyah:'تُدغم لام التعريف في الحرف الشمسي التالي، ويُنطق الحرف مشدداً من غير إظهار اللام.',
droppedLetter:'حرف مرسوم في الكلمة لا يُنطق في هذا الموضع وفق ضبط الرواية؛ يُراعى أداؤه كما في التلقي.',
hamzatWaslSilent:'همزة وصل تسقط في درج الكلام عند وصلها بما قبلها، وتثبت عند الابتداء.',
hamzatWasl:'همزة وصل تُنطق عند الابتداء وتسقط عند وصل الكلمة بما قبلها.',
idghamBilaGhunnah:'إدغام بغير غنة: تدخل النون الساكنة أو التنوين في اللام أو الراء من غير إبقاء صوت الغنة.',
idghamGhunnah:'إدغام بغنة: تدخل النون الساكنة أو التنوين في حروف «ينمو» مع بقاء الغنة بمقدار حركتين، بحسب الموضع والرواية.',
generalGhunnah:'الغنة صوت يخرج من الخيشوم، ومقدارها في مواضعها المقررة حركتان.',
ikhfaaLight:'إخفاء حقيقي مع غنة عند أحد حروف الإخفاء، ويكون الأداء بحسب صفة الحرف التالي.',
ikhfaaHeavy:'إخفاء حقيقي مع غنة، ويُراعى التفخيم عند الحروف المفخمة وفق أحكام الرواية.',
iqlaab:'إقلاب: تُقلب النون الساكنة أو التنوين ميماً مخفاة عند الباء مع الغنة.',
qalqalah:'قلقلة: اضطراب صوت الحرف الساكن من حروف «قطب جد» لإظهار نبرته من غير إضافة حركة.',
tafkhim:'تفخيم: تسمين صوت الحرف وامتلاء الفم بصداه، وفق الحروف والمواضع المقررة.',
maddNatural:'مد طبيعي بمقدار حركتين، ولا يتوقف على همز أو سكون.',
maddNaturalMiniature:'علامة المد الصغير في الرسم؛ يضبط مقدار أدائها وفق الرواية وعلامات المصحف.',
maddSukoon:'مد عارض للسكون: يطرأ السكون بسبب الوقف، ويجوز مده بمقادير ثلاث معروفة: حركتان أو أربع أو ست.',
maddSeparated:'مد جائز منفصل: يأتي حرف المد في آخر كلمة والهمز في أول الكلمة التالية، ومقداره تابع لطريق الرواية.',
maddConnected:'مد واجب متصل: يأتي حرف المد والهمز في كلمة واحدة، ومقداره تابع لطريق الرواية.',
maddNecessary:'مد لازم: يأتي بعد حرف المد سكون أصلي، ويمد ست حركات في أصله.',
ikhfa:'إخفاء النون الساكنة أو التنوين عند حروفه مع الغنة، دون إدغام كامل أو إظهار.',
idgham:'إدخال حرف ساكن في حرف متحرك بعده حتى يصيرا حرفاً واحداً مشدداً.',
izhar:'إظهار: إخراج الحرف واضحاً من مخرجه من غير إدغام أو إخفاء.',
madd:'إطالة الصوت بحرف من حروف المد وفق السبب ومقدار المد في هذا الموضع.'
};
function tajweedRulesOnElement(el){
 if(!el||!el.classList)return [];
 if(el.classList.contains('quran-tajweed-multi'))return String(el.dataset.tajweedRules||'').split(',').filter(Boolean);
 return Array.from(el.classList).filter(function(c){return c.indexOf('quran-tajweed-')===0&&c!=='quran-tajweed-multi'}).map(function(c){return c.slice('quran-tajweed-'.length)});
}
function tajweedWordLetters(word){
 var result=[];if(!word)return result;
 function splitClusters(value){var out=[],chars=Array.from(value||''),part='';chars.forEach(function(ch){if(part&&!warshIsMark(ch.codePointAt(0))){out.push(part);part=''}part+=ch});if(part)out.push(part);return out}
 function walk(node,inherited){
  if(node.nodeType===3){splitClusters(node.nodeValue).forEach(function(letter){result.push({letter:letter,rules:inherited.slice()})});return}
  if(node.nodeType!==1&&node.nodeType!==11)return;
  var rules=inherited.slice();tajweedRulesOnElement(node).forEach(function(rule){if(rules.indexOf(rule)<0)rules.push(rule)});
  Array.from(node.childNodes||[]).forEach(function(child){walk(child,rules)});
 }
 Array.from(word.childNodes).forEach(function(node){walk(node,[])});
 return result;
}
function tajweedRuleInfo(rule){
 var label=state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA&&window.NOOR_TAJWEED_EXTRA.labels&&window.NOOR_TAJWEED_EXTRA.labels[rule]||tajweedRuleNames[rule]||((givenWarshLegendByCode[Object.keys(givenWarshLegendByCode).find(function(k){return givenWarshLegendByCode[k].rule===rule})]||warshLegendByCode[Object.keys(warshLegendByCode).find(function(k){return warshLegendByCode[k].rule===rule})]||{}).arabic)||rule;
 return {rule:rule,label:label,color:tajweedRuleColor(rule),explanation:tajweedRuleExplanations[rule]||'هذا الحكم وارد في بيانات التلوين المختارة لهذا الموضع. يُعرض اسمه ولونه كما وردا في المصدر، ولم يُضف شرح تفصيلي غير موثق له.'};
}
function showWordTajweedBar(x,word){
 var bar=host.querySelector('#quranAyahBar');if(!bar)return;
 var wordText=word?word.textContent.trim():'',letters=tajweedWordLetters(word),allRules=[],seen=Object.create(null);
 letters.forEach(function(item){item.rules.forEach(function(rule){if(!seen[rule]){seen[rule]=true;allRules.push(tajweedRuleInfo(rule))}})});
 var letterHtml=letters.map(function(item){
  var infos=item.rules.map(tajweedRuleInfo),style='';
  if(infos.length===1)style='color:'+esc(infos[0].color)+';-webkit-text-fill-color:'+esc(infos[0].color)+';';
  else if(infos.length>1){var stops=[],step=100/infos.length;infos.forEach(function(info,i){stops.push(info.color+' '+(i*step)+'%',info.color+' '+((i+1)*step)+'%')});style='background-image:linear-gradient(to left,'+stops.join(',')+');background-clip:text;-webkit-background-clip:text;color:transparent;-webkit-text-fill-color:transparent;'}
  return '<article class="qab-letter"'+(style?' style="'+style+'"':'')+'><b>'+esc(item.letter)+'</b><div class="qab-letter-rules">'+(infos.length?infos.map(function(info){return '<button type="button" class="qab-letter-rule" data-tajweed-rule="'+esc(info.rule)+'" style="--qab-rule-color:'+esc(info.color)+'"><i style="background:'+esc(info.color)+'"></i><span>'+esc(info.label)+'</span></button>'}).join(''):'<span class="qab-letter-none">بلا حكم ملوّن</span>')+'</div></article>';
 }).join('');
 var rulesHtml=allRules.length?allRules.map(function(info){return '<button type="button" class="qab-word-rule" data-tajweed-rule="'+esc(info.rule)+'"><i style="background:'+esc(info.color)+'"></i>'+esc(info.label)+'</button>'}).join(''):'<span class="qab-no-rules">لا توجد أحكام ملوّنة مسجلة لهذه الكلمة في نظام الألوان المختار.</span>';
 bar.hidden=false;
 bar.innerHTML='<div class="qab-info"><header class="qab-panel-head"><div><b>'+esc(String(x.surahName||'').replace(/^\s*سورة\s*/,''))+' · الآية '+x.ayah+'</b><small>تفاصيل أحكام الكلمة المحددة</small></div></header><section class="qab-word-preview"><span class="qab-section-label">الكلمة في المصحف</span><span class="qab-word-colored">'+(word?word.innerHTML:esc(wordText))+'</span></section><section class="qab-letter-section"><div class="qab-section-heading"><b>تحليل الحروف</b><small>كل بطاقة تمثل حرفاً واحداً؛ اضغطي على الحكم لعرض شرحه</small></div><div class="qab-letters" dir="rtl">'+letterHtml+'</div></section><section class="qab-rules-section"><div class="qab-section-heading"><b>أحكام الكلمة</b><small>الأحكام الملوّنة في نظام الألوان المختار</small></div><div class="qab-word-rules">'+rulesHtml+'</div></section><section class="qab-rule-explanation" id="qabRuleExplanation" hidden aria-live="polite"></section></div><div class="qab-actions"><button type="button" data-qa="review">مراجعة</button><button type="button" data-qa="mark">☆ علامة</button><button type="button" data-qa="copy">نسخ</button><button type="button" data-qa="share">مشاركة</button><button type="button" data-qa="study">تفسير</button><button type="button" data-qa="note">ملاحظة</button><button type="button" data-qa="speak">استماع</button><button type="button" data-qa="close" aria-label="إغلاق">×</button></div>';
}
function onQuranPageShown(){try{localStorage.setItem('noor_quran_last_v2_'+state.edition,String(state.page))}catch(_){}if(shownPage!==state.page){var ab=host.querySelector('#quranAyahBar');if(ab)ab.hidden=true;state.selectedAyah=null;shownPage=state.page}clearTimeout(dwellTimer);if(khatmaData()){var pg=state.page;dwellTimer=setTimeout(function(){if(state.page===pg)khatmaMark(pg)},6000)}}
 function wireQuranSheets(){var sheet=host.querySelector('#quranSheet'),bar=host.querySelector('#quranAyahBar');if(!sheet||sheet.dataset.wired)return;sheet.dataset.wired='1';sheet.addEventListener('click',function(e){var t=e.target;if(t===this||t.closest('[data-qs-close]')){closeSheet();return}var tab=t.closest('[data-tab]');if(tab){if(sheetMode==='index')sheetTab.index=tab.dataset.tab;else sheetTab.marks=tab.dataset.tab;renderSheet();return}var pin=t.closest('[data-pin-surah]');if(pin){togglePinnedSurah(pin.dataset.pinSurah);return}var del=t.closest('[data-md]');if(del){var list=allMarks(),v=list[Number(del.dataset.md)];if(v){var all=saved(),arr=bookmarkList(v.e).filter(function(x){return !(x.surah===v.x.surah&&x.ayah===v.x.ayah&&(x.group||'عام')===(v.x.group||'عام')&&Number(x.savedAt||0)===Number(v.x.savedAt||0))});all[v.e]=arr;try{localStorage.setItem('noor_quran_bookmarks_v1',JSON.stringify(all))}catch(_){}renderSheet()}return}var mk=t.closest('[data-mk]');if(mk){var v=allMarks()[Number(mk.dataset.mk)];if(v){if(v.e!==state.edition){closeSheet();openEdition(v.e).then(function(){goSheetTo(v.x.page,v.x.surah,v.x.ayah)})}else goSheetTo(v.x.page,v.x.surah,v.x.ayah)}return}var kh=t.closest('[data-kh]');if(kh){var a=kh.dataset.kh,k=khatmaData();if(a.indexOf('new:')===0){var n=Number(a.slice(4)),d=new Date();khatmaSave({start:d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),days:n,read:{}})}else if(a==='reset'){try{localStorage.removeItem(khatmaStorageKey())}catch(_){}}else if(a==='mark'){khatmaMark(state.page)}else if(a==='go'&&k){goSheetTo(khatmaInfo(k).next);return}renderSheet();return}var reviewGrade=t.closest('[data-rg]');if(reviewGrade){gradeReview(reviewGrade.dataset.rg,reviewGrade.dataset.grade);return}var reviewGo=t.closest('[data-rgo]');if(reviewGo){var parts=reviewGo.dataset.rgo.split(':'),row=state.rows.find(function(x){return x.surah===Number(parts[0])&&x.ayah===Number(parts[1])});if(row)goSheetTo(row.page,row.surah,row.ayah);return}var go=t.closest('[data-go]');if(go)goSheetTo(go.dataset.go,go.dataset.s,go.dataset.a)});sheet.addEventListener('input',function(e){if(e.target.id==='qsInput'){clearTimeout(this._searchTimer);var v=e.target.value;this._searchTimer=setTimeout(function(){runSheetSearch(v)},160)}});bar.addEventListener('click',function(e){var ruleButton=e.target.closest('[data-tajweed-rule]');if(ruleButton){var info=tajweedRuleInfo(ruleButton.dataset.tajweedRule),explanation=bar.querySelector('#qabRuleExplanation');if(explanation){explanation.hidden=false;explanation.innerHTML='<b><i style="background:'+esc(info.color)+'"></i>'+esc(info.label)+'</b><p>'+esc(info.explanation)+'</p><small>الرواية: '+(state.edition==='warsh'?'ورش عن نافع':'حفص عن عاصم')+' · مصدر الألوان: '+(state.tajweedPalette==='qte'?'QTE':state.tajweedPalette==='given'?'المعطى':'دار المعرفة / المفتاح المرجعي')+'</small>';}return;}var b=e.target.closest('[data-qa]'),x=state.selectedAyah;if(!b||!x)return;var a=b.dataset.qa;if(a==='review'){scheduleReview(x);showAyahBar(x,'')}else if(a==='mark'){saveBookmark(x);showAyahBar(x,'')}else if(a==='copy'){var text=plainAyah(x.text)+' ﴿'+x.ayah+'﴾ — '+x.surahName;if(window.AndroidUsage&&typeof AndroidUsage.copyText==='function')AndroidUsage.copyText(text);else if(navigator.clipboard)navigator.clipboard.writeText(text).then(function(){toast('تم نسخ الآية')}).catch(function(){toast('تعذر النسخ')})}else if(a==='share'){shareSelectedAyah()}else if(a==='study'){var settings=host.querySelector('#quranSettings'),panel=host.querySelector('.quran-study-panel');if(settings)settings.open=true;loadStudyEditions();if(panel)panel.scrollIntoView({block:'nearest',behavior:'smooth'})}else if(a==='note'){var settings=host.querySelector('#quranSettings'),note=host.querySelector('#quranNoteText');if(settings)settings.open=true;if(note){note.scrollIntoView({block:'nearest',behavior:'smooth'});note.focus()}}else if(a==='speak'){if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.')}else if(window.AndroidUsage&&typeof AndroidUsage.speakDisplayedAyah==='function'){try{AndroidUsage.speakDisplayedAyah('الآية: '+x.text)}catch(_){playSelectedAyah()}}else playSelectedAyah()}else{bar.hidden=true;host.querySelectorAll('.quran-verse.selected').forEach(function(v){v.classList.remove('selected')});state.selectedAyah=null}})}

  host.innerHTML='<div class="quran-shell"><header class="quran-topbar"><div class="quran-top-heading"><div class="quran-top-identity"><b id="quranTopSurah">📖 المصحف الشريف</b><small id="quranEditionLabel">اختاري رواية القراءة</small></div><span class="quran-page-chip" id="quranPageInfo">جاهز للقراءة</span><button class="quran-close" id="quranClose" type="button" aria-label="إغلاق المصحف" title="إغلاق المصحف"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="quran-top-meta" id="quranTopMeta" aria-label="معلومات الصفحة"><span id="quranMetaJuz">الجزء —</span><span id="quranMetaHizb">الحزب —</span><span id="quranMetaMarks">—</span></div><div class="quran-top-progress" role="progressbar" aria-label="تقدم المصحف" aria-valuemin="1" aria-valuemax="604" aria-valuenow="1"><span id="quranTopProgress"></span></div></header><details class="quran-settings" id="quranSettings"><summary>⚙ إعدادات القراءة والمصحف <span>الرواية · المظهر · التجويد · التنزيل</span></summary><div class="quran-settings-body"><div class="quran-settings-head"><b>إعدادات المصحف</b><button class="btn soft" id="quranSettingsClose" type="button">إغلاق</button></div><nav class="quran-settings-nav" id="quranSettingsTabs" role="tablist" aria-label="أقسام إعدادات المصحف" aria-orientation="horizontal"><button id="quranSettingsTab-quranSettingsDownload" type="button" role="tab" aria-selected="true" aria-controls="quranSettingsDownload" data-quran-settings-target="quranSettingsDownload" class="is-active"><span aria-hidden="true">⬇</span> الروايات</button><button id="quranSettingsTab-quranSettingsRead" type="button" role="tab" aria-selected="false" aria-controls="quranSettingsRead" data-quran-settings-target="quranSettingsRead" disabled><span aria-hidden="true">📖</span> القراءة</button><button id="quranSettingsTab-quranSettingsAppearance" type="button" role="tab" aria-selected="false" aria-controls="quranSettingsAppearance" data-quran-settings-target="quranSettingsAppearance" disabled><span aria-hidden="true">🎨</span> المظهر</button><button id="quranSettingsTab-quranTajweedSettings" type="button" role="tab" aria-selected="false" aria-controls="quranTajweedSettings" data-quran-settings-target="quranTajweedSettings" disabled><span aria-hidden="true">🎨</span> التجويد</button><button id="quranSettingsTab-quranStudySettings" type="button" role="tab" aria-selected="false" aria-controls="quranStudySettings" data-quran-settings-target="quranStudySettings" disabled><span aria-hidden="true">📚</span> التفسير</button><button id="quranSettingsTab-quranAudioSettings" type="button" role="tab" aria-selected="false" aria-controls="quranAudioSettings" data-quran-settings-target="quranAudioSettings" disabled><span aria-hidden="true">🔊</span> الصوت</button><button id="quranSettingsTab-quranSettingsMemorization" type="button" role="tab" aria-selected="false" aria-controls="quranSettingsMemorization" data-quran-settings-target="quranSettingsMemorization" disabled><span aria-hidden="true">🔖</span> الحفظ والبيانات</button></nav><div class="panel quran-download-panel" id="quranSettingsDownload"><div class="row"><div><h3>تنزيل الروايات</h3><p class="muted">حمّلي الرواية مرة واحدة للقراءة دون اتصال.</p></div><span class="chip">مصدر موثوق</span></div><div class="quran-editions">'+Object.keys(editions).map(function(e){return '<article class="quran-edition"><div><b>'+editions[e].label+'</b><small>'+(e==='hafs'?'حفص عن عاصم':'ورش عن نافع')+' · نص عثماني وخط مخصص</small><span class="chip gray" data-status="'+e+'">جارٍ التحقق…</span></div><div class="quran-edition-actions"><button class="btn primary" type="button" data-download="'+e+'">تحميل</button><button class="btn soft" type="button" data-delete="'+e+'" hidden>حذف النسخة</button></div><div class="quran-progress" data-progress="'+e+'">لم يتم التنزيل</div></article>'}).join('')+'</div><div class="notice info">بيانات النص والخط من مجمع الملك فهد لطباعة المصحف الشريف، وتحفظ كل رواية بشكل مستقل.</div></div><div class="panel quran-controls" id="quranReadTools" hidden><div class="field two" id="quranSettingsRead"><label class="fld"><span>الرواية</span><select id="quranEdition"><option value="hafs">حفص عن عاصم</option><option value="warsh">ورش عن نافع</option></select></label><label class="fld"><span>السورة</span><select id="quranSurahSelect"></select></label><label class="fld"><span>الصفحة</span><select id="quranPageSelect"></select></label><label class="fld"><span>الجزء</span><select id="quranJuzSelect"></select></label></div><div class="quran-tajweed-panel" id="quranTajweedPanel"><label class="quran-tajweed-toggle"><input id="quranTajweedToggle" type="checkbox" checked><span id="quranTajweedToggleLabel">تلوين أحكام التجويد</span></label><label class="fld"><span>نظام ألوان التجويد</span><select id="quranTajweedPalette"><option value="qte">QTE — قواعده وألوانه</option><option value="given">المعطى — ألوان الملف المرفق</option><option value="dar">دار المعرفة — تلوين مواضع ورش</option></select></label><details class="quran-tajweed-legend" open><summary>مفتاح الألوان — '+(state.edition==='warsh'?(state.tajweedPalette==='qte'?'QTE — قواعد مستقلة':state.tajweedPalette==='dar'?'دار المعرفة — مفتاح مرجعي':'المعطى — ألوان الملف المرفق'):'17 قاعدة عامة')+'</summary><div class="quran-tajweed-legend-items">'+tajweedLegendHtml()+'</div>'+'<small id="quranTajweedPaletteDescription">'+(state.edition==='warsh'?(state.tajweedPalette==='qte'?'QTE: يعرض مواضع ورش من محرك Quran Tajweed Engine بلوحته اللونية الأصلية.':state.tajweedPalette==='dar'?'مفتاح دار المعرفة المرجعي: يعرض مجموعات الألوان المطبوعة فقط؛ لا يلوّن الحروف حتى تُوثّق مطابقة كل موضع من نسخة ورش الأصلية.':'المعطى: يستخدم مواضع QTE نفسها الموجودة في ملفك المرفق، لكن بألوان الملف الأصلية؛ الاختلاف هنا في لوحة الألوان لا في مصدر الأحكام.'):'قواعد عامة للتجويد، وهي طبقة تعليمية آلية وليست بديلاً عن المصحف المعتمد أو التلقي.')+'</small></details><small class="quran-tajweed-source" id="quranTajweedPaletteSource">'+(state.edition==='warsh'?(state.tajweedPalette==='qte'?'مصدر QTE: 14,139 نطاقاً حرفياً موثقاً في بيانات ورش، موزعة على 6,214 آية.':state.tajweedPalette==='dar'?'مرجع مطبوع: مفتاح الصفحة في مصحف دار المعرفة؛ ألوان الشاشة تقريبية وليست مواصفة لونية مطبوعة، والمطابقة الموضعية للحروف غير معتمدة بعد.':'مصدر المعطى: ملف HTML المرفق يحتوي مواضع QTE نفسها (14,139 نطاقاً) مع دليل ألوان مستقل؛ ليست مجموعة أحكام مستقلة عن QTE.'):'محرك Quran Tajweed Engine مفتوح المصدر بترخيص MIT.')+'</small></div><div class="field two" id="quranSettingsAppearance"><label class="fld"><span>لون صفحة المصحف</span><select id="quranPageTheme"><option value="paper">ورقي دافئ</option><option value="classic">مصحف كلاسيكي مزخرف</option><option value="white">أبيض</option><option value="green">أخضر هادئ</option><option value="night">ليلي داكن</option></select></label><label class="fld"><span>نوع الخط</span><select id="quranFontMode"><option value="mushaf">خط المصحف العثماني</option><option value="system">خط الجهاز الواضح</option></select></label></div><label class="fld"><span>البحث في الآيات</span><input id="quranSearch" type="search" placeholder="كلمة أو جزء من آية"></label><div id="quranSearchResults" class="quran-search-results"></div><div class="quran-tool-actions"><button class="btn soft" id="quranPrev" type="button">السابق</button><button class="btn soft" id="quranNext" type="button">التالي</button><button class="btn soft" id="quranSmaller" type="button">A−</button><button class="btn soft" id="quranLarger" type="button">A+</button><button class="btn soft" id="quranDark" type="button">ليلي</button><button class="btn soft" id="quranBookmark" type="button">حفظ الموضع</button><button class="btn soft" id="quranCopy" type="button">نسخ الآية</button><button class="btn soft" id="quranStop" type="button">إيقاف الصوت</button></div><p class="muted" id="quranBookmarkInfo"></p><div class="quran-bookmark-groups" id="quranBookmarkGroups"><label class="fld"><span>مجموعة العلامات</span><select id="quranBookmarkGroup" aria-label="مجموعة العلامات المرجعية"></select></label><div class="quran-bookmark-group-create"><label class="fld"><span>إنشاء مجموعة جديدة</span><input id="quranBookmarkGroupName" type="text" maxlength="30" placeholder="مثلاً: الحفظ والمراجعة"></label><button class="btn soft" id="quranBookmarkGroupAdd" type="button">إضافة المجموعة</button></div></div><div class="quran-extra-tools"><button class="btn soft" id="quranShowBookmarks" type="button">العلامات المرجعية</button><button class="btn soft" id="quranShareAyah" type="button">مشاركة الآية</button></div><div id="quranBookmarksList" class="quran-search-results" hidden></div><label class="fld"><span>ملاحظتي على الآية المحددة</span><textarea id="quranNoteText" rows="2" maxlength="500" placeholder="اكتبي فائدة أو تدبراً أو ملاحظة للحفظ"></textarea></label><button class="btn soft" id="quranSaveNote" type="button">حفظ الملاحظة محلياً</button><div class="quran-extra-tools quran-backup-tools"><button class="btn soft" id="quranBackupExport" type="button">نسخ احتياطي لبيانات المصحف</button><button class="btn soft" id="quranBackupImport" type="button">استعادة نسخة المصحف</button><input id="quranBackupFile" type="file" accept="application/json,.json" hidden></div><div class="quran-classroom-panel" id="quranClassroomPanel"><b>متابعة الحفظ — المعلّم والمتعلّم</b><small class="muted">تعمل محلياً دون حساب. يتبادل الطرفان التكليفات وتحديث الإنجاز بنسخ النص واستيراده.</small><div class="field two"><label class="fld"><span>الدور</span><select id="quranClassroomMode"><option value="learner">متعلّم</option><option value="teacher">معلّم</option></select></label><label class="fld"><span>الاسم</span><input id="quranClassroomName" maxlength="50" placeholder="اسم المعلّم أو المتعلّم"></label></div><div id="quranClassroomTeacherTools" hidden><label class="fld"><span>عنوان التكليف</span><input id="quranClassroomTitle" maxlength="80" placeholder="مثلاً: حفظ الآية ومراجعتها"></label><label class="fld"><span>موعد التسميع</span><input id="quranClassroomDue" type="date"></label><button class="btn primary" id="quranClassroomCreate" type="button">إنشاء تكليف للآية المحددة</button></div><div id="quranClassroomLearnerTools" hidden><small class="muted">الصقي هنا نص التكليف الذي أرسله المعلّم، ثم استورديه.</small></div><label class="fld"><span>تبادل التكليفات والتقدم</span><textarea id="quranClassroomTransfer" rows="3" placeholder="الصقي نص التكليف هنا للاستيراد، أو سيظهر هنا النص عند التصدير"></textarea></label><div class="quran-classroom-actions"><button class="btn soft" id="quranClassroomImport" type="button">استيراد / تحديث التكليفات</button><button class="btn soft" id="quranClassroomExport" type="button">نسخ التكليفات للمشاركة</button></div><div id="quranClassroomAssignments" class="quran-classroom-list" aria-live="polite"></div></div><div class="quran-study-panel" id="quranStudyPanel"><b>الترجمة والتفسير (يتطلبان الإنترنت)</b><button class="btn soft" id="quranLoadStudy" type="button">تحميل خيارات التفسير والترجمة</button><div class="field two"><label class="fld"><span>الترجمة</span><select id="quranTranslationSelect"><option value="">اختيار ترجمة</option></select></label><label class="fld"><span>التفسير</span><select id="quranTafsirSelect"><option value="">اختيار تفسير</option></select></label></div><div id="quranStudyInfo" class="muted" aria-live="polite">حددي آية ثم اختاري ترجمة أو تفسيراً.</div></div><div class="quran-audio-panel" id="quranAudioPanel"><b>استماع للآية (اتصال بالإنترنت)</b><div class="field two"><label class="fld"><span>القارئ</span><select id="quranReciter"><option value="ar.alafasy">مشاري العفاسي</option><option value="ar.husary">محمود خليل الحصري</option><option value="ar.minshawi">محمد صديق المنشاوي</option><option value="ar.sudais">عبدالرحمن السديس</option><option value="ar.shuraim">سعود الشريم</option><option value="ar.abdulbasit">عبد الباسط عبد الصمد</option></select></label><label class="fld"><span>تكرار الآية</span><select id="quranAudioRepeat"><option value="1">مرة واحدة</option><option value="3">3 مرات</option><option value="5">5 مرات</option><option value="10">10 مرات</option></select></label><label class="fld"><span>تكرار المقطع حتى نهاية السورة</span><select id="quranSurahRepeat"><option value="1">مرة واحدة</option><option value="2">مرتان</option><option value="3">3 مرات</option><option value="5">5 مرات</option></select></label><label class="fld"><span>سرعة التلاوة</span><select id="quranAudioSpeed"><option value="0.75">0.75× بطيئة</option><option value="1">1× عادية</option><option value="1.25">1.25×</option><option value="1.5">1.5× سريعة</option></select></label></div><div class="quran-sleep-timer"><label class="fld"><span>مؤقت إيقاف التلاوة</span><select id="quranSleepTimer"><option value="0">بدون مؤقت</option><option value="5">5 دقائق</option><option value="10">10 دقائق</option><option value="15">15 دقيقة</option><option value="20">20 دقيقة</option><option value="30">30 دقيقة</option><option value="45">45 دقيقة</option><option value="60">60 دقيقة</option><option value="90">90 دقيقة</option></select></label><small id="quranSleepStatus" class="muted" aria-live="polite">لا يوجد مؤقت إيقاف نشط</small></div><div class="quran-extra-tools"><button class="btn primary" id="quranPlayAyah" type="button">استمع للآية المحددة</button><button class="btn soft" id="quranPlaySurah" type="button">استمع للسورة من الآية المحددة</button><button class="btn soft" id="quranStopAudio" type="button">إيقاف التلاوة</button><button class="btn soft" id="quranDownloadAyahAudio" type="button">تنزيل صوت الآية</button><button class="btn soft" id="quranDeleteAyahAudio" type="button">حذف الصوت المحفوظ</button><button class="btn soft" id="quranMemorizeToggle" type="button">وضع الحفظ: إخفاء الآيات</button></div><audio id="quranAudio" controls preload="none"></audio><div class="quran-recording-panel"><b>تسميعك الشخصي (يُحفظ على هذا الجهاز)</b><div class="quran-extra-tools"><button class="btn primary" id="quranRecordStart" type="button">ابدأ تسجيل الآية</button><button class="btn soft" id="quranRecordStop" type="button">إيقاف وحفظ التسجيل</button><button class="btn soft" id="quranRecordPlay" type="button">استمع إلى تسميعي</button><button class="btn soft" id="quranRecordDelete" type="button">حذف التسجيل</button></div><audio id="quranOwnRecordingAudio" controls preload="none"></audio><small id="quranRecordingStatus" class="muted" aria-live="polite">حددي آية ثم سجّلي تلاوتك. التسجيلات محلية ومنفصلة بين حفص وورش.</small><small class="muted">هذه الأداة تحفظ صوتك فقط؛ لا تقيس صحة التجويد أو تطابق النطق آلياً.</small></div><small class="muted">التلاوة عبر AlQuran Cloud. التلاوات المتاحة هنا لا تُعدّ دليلاً على مطابقة رواية ورش؛ استخدميها للمراجعة الصوتية فقط بعد التأكد من الرواية.</small></div></div></div></details><main class="quran-reading-area"><div id="quranPage" class="quran-page" aria-live="polite"><div class="quran-empty">اختاري رواية حفص أو ورش من الإعدادات، ثم حمّليها لبدء القراءة.</div></div><p id="quranFeedback" class="muted" role="status"></p><div class="notice info quran-reading-hint">المسّي الآية لتحديدها وسماعها وحفظ موضع القراءة. لكل رواية موضع محفوظ مستقل.</div></main><nav class="quran-bottom-bar" aria-label="أدوات المصحف"><button id="quranBarAutoScroll" type="button" aria-label="التحريك التلقائي">▶<small>تحريك تلقائي</small></button><button id="quranBarIndex" type="button" aria-label="فهرس السور">☷<small>الفهرس</small></button><button id="quranBarBookmark" type="button" aria-label="حفظ الموضع">☆<small>حفظ</small></button><button id="quranBarMarks" type="button" aria-label="علاماتي والختمة">★<small>علاماتي</small></button><button id="quranBarSearch" type="button" aria-label="البحث">⌕<small>بحث</small></button><button id="quranBarSettings" type="button" aria-label="إعدادات المصحف">⚙<small>الإعدادات</small></button><button id="quranBarTafsir" type="button" aria-label="التفسير">📚<small>التفسير</small></button></nav><div class="quran-phone-tajweed" id="quranPhoneTajweed" aria-label="ألوان التجويد الأساسية"></div><div class="quran-ayah-bar" id="quranAyahBar" hidden></div><div class="quran-sheet" id="quranSheet" hidden><section class="qs-panel" role="dialog" aria-modal="true" aria-label="أدوات المصحف"><header class="qs-head"><b class="qs-title">أدوات المصحف</b><button type="button" class="qs-close" data-qs-close aria-label="إغلاق">×</button></header><div class="qs-tabs"></div><div class="qs-body"></div></section></div></div>';

 // Build real, exclusive settings tab panels from the existing controls.
 var quranSettingsNav=host.querySelector('#quranSettingsTabs');
 var quranSettingsDownload=host.querySelector('#quranSettingsDownload');
 var quranSettingsReadTools=host.querySelector('#quranReadTools');
 var quranSettingsPanels={};
 var switchQuranSettingsTab=null;
 function makeQuranSettingsPanel(id,title,description){
  var panel=document.createElement('section');
  panel.id=id;panel.className='quran-settings-panel';panel.setAttribute('role','tabpanel');panel.setAttribute('tabindex','0');
  var heading=document.createElement('header');heading.className='quran-settings-panel-heading';
  var titleNode=document.createElement('b');titleNode.textContent=title;heading.appendChild(titleNode);
  if(description){var note=document.createElement('small');note.textContent=description;heading.appendChild(note)}
  panel.appendChild(heading);quranSettingsPanels[id]=panel;return panel;
 }
 function moveQuranSetting(selector,panel){
  var node=quranSettingsReadTools.querySelector(selector);if(node)panel.appendChild(node);return node;
 }
 if(quranSettingsNav&&quranSettingsDownload&&quranSettingsReadTools){
  quranSettingsDownload.setAttribute('role','tabpanel');quranSettingsDownload.setAttribute('tabindex','0');
  var settingsContent=document.createElement('div');settingsContent.className='quran-settings-panels';
  var quranSettingsBody=host.querySelector('.quran-settings-body');
  quranSettingsBody.insertBefore(settingsContent,quranSettingsDownload);
  settingsContent.appendChild(quranSettingsDownload);settingsContent.appendChild(quranSettingsReadTools);

  var readingPanel=makeQuranSettingsPanel('quranSettingsRead','القراءة والتنقّل','اختيار السورة والصفحة والجزء والبحث وأدوات القراءة.');
  var appearancePanel=makeQuranSettingsPanel('quranSettingsAppearance','مظهر المصحف والخط','اضبطي حجم الخط وخلفية الصفحة بما يلائم شاشة هاتفك.');
  var tajweedPanel=makeQuranSettingsPanel('quranTajweedSettings','ألوان وأحكام التجويد','اختاري نظام الألوان المناسب للرواية، مع بقاء كل نظام مستقلاً.');
  var tafsirPanel=makeQuranSettingsPanel('quranStudySettings','التفسير والترجمة','حمّلي مصادر التفسير والترجمة ثم اعرضيها للآية المحددة.');
  var audioPanel=makeQuranSettingsPanel('quranAudioSettings','الصوت والتسميع','اختاري القارئ والتكرار والسرعة وأدوات التسجيل.');
  var memorizationPanel=makeQuranSettingsPanel('quranSettingsMemorization','الحفظ والعلامات والبيانات','تابعي مواضع القراءة والملاحظات والتكليفات واحتفظي بنسخة احتياطية.');

  var readGrid=moveQuranSetting('#quranSettingsRead',readingPanel);if(readGrid)readGrid.removeAttribute('id');
  var autoScrollBox=document.createElement('section');autoScrollBox.className='quran-auto-scroll';
  autoScrollBox.innerHTML='<div class="quran-auto-scroll-head"><b>التمرير التلقائي للقراءة</b><small>حرّكي صفحة المصحف ببطء دون لمس الشاشة.</small></div><div class="quran-auto-scroll-controls"><label class="fld"><span>سرعة التمرير</span><select id="quranAutoScrollSpeed"><option value="10">بطيء جداً</option><option value="20">بطيء</option><option value="35">متوسط</option><option value="52">سريع</option></select></label><button class="btn soft" id="quranAutoScrollToggle" type="button">▶ بدء التمرير</button></div><small id="quranAutoScrollStatus" class="muted" aria-live="polite">متوقف</small>';
  readingPanel.appendChild(autoScrollBox);
  var readingStatsBox=document.createElement('section');readingStatsBox.className='quran-reading-stats';
  readingStatsBox.innerHTML='<div class="quran-reading-stats-head"><b>إحصاءات القراءة اليومية</b><small>تُحفظ محلياً على هذا الجهاز.</small></div><div id="quranReadingStatsSummary" class="quran-reading-stats-summary">صفحات اليوم: 0 من 2</div><div class="quran-reading-stats-track"><span id="quranReadingGoalBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></span></div><div class="quran-reading-stats-row"><small id="quranReadingStreak">أيام القراءة المتتابعة: 0</small><label class="fld"><span>هدف الصفحات اليومي</span><select id="quranDailyPageGoal"><option value="1">صفحة واحدة</option><option value="2">صفحتان</option><option value="3">3 صفحات</option><option value="5">5 صفحات</option><option value="10">10 صفحات</option><option value="15">15 صفحة</option><option value="20">20 صفحة</option></select></label></div><small id="quranReadingGoalStatus" class="muted" aria-live="polite"></small>';
  readingPanel.appendChild(readingStatsBox);
  var searchInput=quranSettingsReadTools.querySelector('#quranSearch');
  if(searchInput&&searchInput.parentNode)readingPanel.appendChild(searchInput.parentNode);
  moveQuranSetting('#quranSearchResults',readingPanel);

  var oldActions=quranSettingsReadTools.querySelector('.quran-tool-actions');
  if(oldActions){
   var readActions=document.createElement('div');readActions.className='quran-tool-actions quran-reading-actions';
   var appearanceActions=document.createElement('div');appearanceActions.className='quran-tool-actions quran-appearance-actions';
   ['quranPrev','quranNext','quranBookmark','quranCopy','quranStop'].forEach(function(id){var button=oldActions.querySelector('#'+id);if(button)readActions.appendChild(button)});
   ['quranSmaller','quranLarger','quranDark'].forEach(function(id){var button=oldActions.querySelector('#'+id);if(button)appearanceActions.appendChild(button)});
   oldActions.remove();readingPanel.appendChild(readActions);appearancePanel.appendChild(appearanceActions);
  }
  var themeLabel=moveQuranSetting('#quranSettingsAppearance',appearancePanel);if(themeLabel)themeLabel.removeAttribute('id');
  var layoutModeControl=document.createElement('label');layoutModeControl.className='fld quran-layout-mode-control';
  layoutModeControl.innerHTML='<span>طريقة توزيع الكلمات والأسطر</span><select id="quranLayoutMode"><option value="printed">حسب أسطر المصحف المطبوعة — 15 سطراً</option><option value="optimized">التحسين — توزيع متوازن</option><option value="current">كما هي الآن — الطريقة الحالية</option></select><small>وضع الأسطر المطبوعة يستخدم بيانات بداية ونهاية السطر لكل آية، ويقسم الآيات العابرة للصفحات بين الصفحة السابقة واللاحقة دون تكرارها.</small>';
  appearancePanel.appendChild(layoutModeControl);
  var layoutModeSelect=layoutModeControl.querySelector('#quranLayoutMode');
  layoutModeSelect.value=state.layoutMode;
  layoutModeSelect.addEventListener('change',function(){
   state.layoutMode=['printed','optimized','current'].indexOf(layoutModeSelect.value)>=0?layoutModeSelect.value:'printed';
   try{localStorage.setItem('noor_quran_layout_mode_v1',state.layoutMode)}catch(_){}
   pageRenderCache.clear();
   if(state.rows.length)renderReader();
  });
  var designOptionDefaults={frame:true,opening:true,surahBanner:true,paperTexture:true,pageMeta:true};
  var designOptions=Object.assign({},designOptionDefaults);
  try{var savedDesign=JSON.parse(localStorage.getItem('noor_quran_design_options_v1')||'{}');Object.keys(designOptionDefaults).forEach(function(k){if(typeof savedDesign[k]==='boolean')designOptions[k]=savedDesign[k]})}catch(_){}
  var designBox=document.createElement('section');designBox.className='quran-design-options';
  designBox.innerHTML='<div class="quran-design-options-head"><b>اختيار عناصر التصميم</b><small>فعّلي أو أوقفي كل عنصر بصورة مستقلة، ويمكن جمع أكثر من عنصر.</small></div><div class="quran-design-option-list">'+
   '<label class="quran-design-option"><input type="checkbox" data-design-option="frame"><span><b>إطار وزخرفة الصفحة</b><small>إطار مزدوج هادئ وزوايا زخرفية للصفحات.</small></span><i class="design-swatch frame"></i></label>'+
   '<label class="quran-design-option"><input type="checkbox" data-design-option="opening"><span><b>زخرفة صفحات الفاتحة والبقرة</b><small>إطار افتتاحي أوسع وتوسيط خاص لصفحات البداية.</small></span><i class="design-swatch opening"></i></label>'+
   '<label class="quran-design-option"><input type="checkbox" data-design-option="surahBanner"><span><b>لوحة عنوان السورة</b><small>شريط زخرفي لاسم السورة وبداية القراءة.</small></span><i class="design-swatch banner"></i></label>'+
   '<label class="quran-design-option"><input type="checkbox" data-design-option="paperTexture"><span><b>ملمس الورق</b><small>خلفية ورقية دافئة بتدرّج خفيف.</small></span><i class="design-swatch paper"></i></label>'+
   '<label class="quran-design-option"><input type="checkbox" data-design-option="pageMeta"><span><b>رأس الصفحة ورقمها</b><small>إظهار بيانات الصفحة وترويسة المصحف وتذييله.</small></span><i class="design-swatch meta"></i></label>'+
   '</div><button type="button" class="btn soft quran-design-reset">استعادة التصميم الافتراضي</button>';
  appearancePanel.appendChild(designBox);
  function applyDesignOptions(){
   ['frame','opening','surahBanner','paperTexture','pageMeta'].forEach(function(k){host.classList.toggle('quran-design-'+k,!!designOptions[k])});
   designBox.querySelectorAll('[data-design-option]').forEach(function(input){input.checked=!!designOptions[input.dataset.designOption]});
   try{localStorage.setItem('noor_quran_design_options_v1',JSON.stringify(designOptions))}catch(_){}
  }
  designBox.addEventListener('change',function(e){var input=e.target.closest('[data-design-option]');if(!input)return;designOptions[input.dataset.designOption]=input.checked;applyDesignOptions()});
  designBox.querySelector('.quran-design-reset').addEventListener('click',function(){designOptions=Object.assign({},designOptionDefaults);applyDesignOptions();toast('تمت استعادة عناصر التصميم الافتراضية')});
  applyDesignOptions();

  moveQuranSetting('#quranTajweedPanel',tajweedPanel);
  moveQuranSetting('#quranStudyPanel',tafsirPanel);
  moveQuranSetting('#quranAudioPanel',audioPanel);

  // Warsh audio is offered through explicitly identified external full-mushaf
  // recordings only. Never route these links through the Hafs ayah player.
  quranAudioPanel=host.querySelector('#quranAudioPanel');
  warshRecitersBox=document.createElement('section');
  warshRecitersBox.className='quran-warsh-reciter-list';
  warshRecitersBox.setAttribute('aria-label','قراء رواية ورش عن نافع');
  var warshRecitersTitle=document.createElement('b');
  warshRecitersTitle.textContent='قراء المصحف المرتل برواية ورش عن نافع';
  var warshRecitersNote=document.createElement('p');
  warshRecitersNote.textContent='اختاري قارئاً لفتح تسجيل المصحف الكامل برواية ورش عبر مصدر خارجي. هذه الروابط للاستماع عبر الإنترنت، ولا تستخدم مشغل حفص الداخلي.';
  warshRecitersBox.appendChild(warshRecitersTitle);
  warshRecitersBox.appendChild(warshRecitersNote);
  var warshReciters=[
   ['عبد الباسط عبد الصمد','https://www.assajda.com/ar/abdelbasset-abdessamad-2/collection/al-mus-haf-al-murattal-warsh-241'],
   ['محمود خليل الحصري','https://www.assajda.com/ar/mahmoud-khalil-al-hussary-27/collection/al-mus-haf-al-murattal-warsh-213'],
   ['ياسين الجزائري','https://www.assajda.com/ar/yassen-al-jazairi-37.html'],
   ['العيون الكوشي','https://www.assajda.com/ar/laayoun-el-kouchi-22.html'],
   ['مصطفى غربي','https://www.assajda.com/ar/mustapha-gharbi-101.html'],
   ['رشيد بلعالية','https://www.assajda.com/ar/rachid-belalia-219.html']
  ];
  var warshRecitersList=document.createElement('div');
  warshRecitersList.className='quran-warsh-reciter-links';
  warshReciters.forEach(function(item){
   var link=document.createElement('a');
   link.href=item[1];link.target='_blank';link.rel='noopener noreferrer';
   link.addEventListener('click',function(ev){if(window.AndroidUsage&&typeof window.AndroidUsage.openWarshReciter==='function'){ev.preventDefault();if(!window.AndroidUsage.openWarshReciter(item[1]))toast('تعذر فتح صفحة القارئ')}});
   link.textContent='▶ '+item[0];
   warshRecitersList.appendChild(link);
  });
  warshRecitersBox.appendChild(warshRecitersList);
  audioPanel.appendChild(warshRecitersBox);
  updateWarshReciterVisibility();

  moveQuranSetting('#quranBookmarkInfo',memorizationPanel);
  var bookmarkTools=quranSettingsReadTools.querySelector('.quran-extra-tools:not(.quran-backup-tools)');
  if(bookmarkTools)memorizationPanel.appendChild(bookmarkTools);
  ['#quranBookmarkGroups','#quranBookmarksList','#quranNoteText','#quranSaveNote','.quran-backup-tools','#quranClassroomPanel'].forEach(function(selector){
   var node=quranSettingsReadTools.querySelector(selector);
   if(node){if(selector==='#quranNoteText'&&node.parentNode)memorizationPanel.appendChild(node.parentNode);else memorizationPanel.appendChild(node)}
  });
  var readingEmpty=document.createElement('div');readingEmpty.className='quran-settings-empty-state';readingEmpty.setAttribute('role','status');readingEmpty.textContent='اختاري رواية من تبويب «الروايات» ونزّليها أولاً. يمكنك ضبط المظهر والصوت والتجويد الآن، وستُفعّل أدوات التنقل والقراءة بعد اكتمال التنزيل.';readingEmpty.hidden=!!state.rows.length;readingPanel.appendChild(readingEmpty);
  readingPanel.setAttribute('aria-labelledby','quranSettingsTab-quranSettingsRead');
  appearancePanel.setAttribute('aria-labelledby','quranSettingsTab-quranSettingsAppearance');
  tajweedPanel.setAttribute('aria-labelledby','quranSettingsTab-quranTajweedSettings');
  tafsirPanel.setAttribute('aria-labelledby','quranSettingsTab-quranStudySettings');
  audioPanel.setAttribute('aria-labelledby','quranSettingsTab-quranAudioSettings');
  memorizationPanel.setAttribute('aria-labelledby','quranSettingsTab-quranSettingsMemorization');
  quranSettingsReadTools.appendChild(readingPanel);
  quranSettingsReadTools.appendChild(appearancePanel);
  quranSettingsReadTools.appendChild(tajweedPanel);
  quranSettingsReadTools.appendChild(tafsirPanel);
  quranSettingsReadTools.appendChild(audioPanel);
  quranSettingsReadTools.appendChild(memorizationPanel);

  switchQuranSettingsTab=function(id,notify){
   var isDownload=id==='quranSettingsDownload';
   quranSettingsDownload.hidden=!isDownload;
   quranSettingsReadTools.hidden=isDownload;
   Object.keys(quranSettingsPanels).forEach(function(key){quranSettingsPanels[key].hidden=key!==id});
   if(readingEmpty)readingEmpty.hidden=!!state.rows.length;
   quranSettingsNav.querySelectorAll('[data-quran-settings-target]').forEach(function(button){
    var active=button.getAttribute('data-quran-settings-target')===id;
    button.classList.toggle('is-active',active);button.setAttribute('aria-selected',active?'true':'false');button.tabIndex=active?0:-1;
    button.disabled=false;
   });
   var activeButton=quranSettingsNav.querySelector('[data-quran-settings-target="'+id+'"]');
   if(activeButton&&activeButton.scrollIntoView){try{activeButton.scrollIntoView({block:'nearest',inline:'nearest'})}catch(_){}}
  };
  quranSettingsNav.querySelectorAll('[data-quran-settings-target]').forEach(function(button){
   button.addEventListener('click',function(){switchQuranSettingsTab(button.getAttribute('data-quran-settings-target'),true)});
   button.addEventListener('keydown',function(event){
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight'&&event.key!=='Home'&&event.key!=='End')return;
    event.preventDefault();var enabled=Array.prototype.slice.call(quranSettingsNav.querySelectorAll('button:not(:disabled)')),index=enabled.indexOf(button);
    if(event.key==='Home')index=0;else if(event.key==='End')index=enabled.length-1;else index=(index+(event.key==='ArrowLeft'?1:-1)+enabled.length)%enabled.length;
    if(enabled[index]){enabled[index].focus();enabled[index].click()}
   });
  });
  switchQuranSettingsTab('quranSettingsDownload',false);
 }

 Object.keys(editions).forEach(status);
 var closeButton=host.querySelector('#quranClose');
 if(closeButton){closeButton.style.display=(window.AndroidUsage&&typeof AndroidUsage.isBubbleOverlay==='function'&&AndroidUsage.isBubbleOverlay())?'grid':'none';closeButton.onclick=function(){if(window.AndroidUsage&&typeof AndroidUsage.closeQuranReader==='function')AndroidUsage.closeQuranReader();else document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'more'}))}}
 host.querySelectorAll('[data-download]').forEach(function(b){b.onclick=function(){if(b.dataset.downloaded==='true')openEdition(b.dataset.download);else download(b.dataset.download)}});
 host.querySelectorAll('[data-delete]').forEach(function(b){b.onclick=function(){removeEdition(b.dataset.delete)}});
 host.querySelector('#quranEdition').onchange=function(){openEdition(this.value);host.querySelector('#quranSettings').open=false};
 host.querySelector('#quranReciter').value=initialReciter;host.querySelector('#quranAudioRepeat').value=initialRepeat;host.querySelector('#quranAudioSpeed').value=initialAudioSpeed;
 host.querySelector('#quranReciter').onchange=function(){try{localStorage.setItem('noor_quran_reciter_v1',this.value)}catch(_){}};
 host.querySelector('#quranAudioRepeat').onchange=function(){try{localStorage.setItem('noor_quran_audio_repeat_v1',this.value)}catch(_){}};
 host.querySelector('#quranAudioSpeed').onchange=function(){var speed=Number(this.value);if([0.75,1,1.25,1.5].indexOf(speed)<0)return;try{localStorage.setItem('noor_quran_audio_speed_v1',String(speed))}catch(_){}var audio=host.querySelector('#quranAudio');if(audio)audio.playbackRate=speed;toast('سرعة التلاوة: '+speed+'×')};
 var autoScrollSpeed=host.querySelector('#quranAutoScrollSpeed');if(autoScrollSpeed){try{var savedScrollSpeed=localStorage.getItem('noor_quran_autoscroll_speed_v1');if(['10','20','35','52'].indexOf(savedScrollSpeed)>=0)autoScrollSpeed.value=savedScrollSpeed}catch(_){}autoScrollSpeed.onchange=function(){if(['10','20','35','52'].indexOf(this.value)<0){this.value='20';return}try{localStorage.setItem('noor_quran_autoscroll_speed_v1',this.value)}catch(_){}}}
 var autoScrollButton=host.querySelector('#quranAutoScrollToggle');if(autoScrollButton)autoScrollButton.onclick=function(){if(autoScrollActive)stopQuranAutoScroll(true);else startQuranAutoScroll()};
 var dailyGoalSelect=host.querySelector('#quranDailyPageGoal');if(dailyGoalSelect){dailyGoalSelect.value=String(quranDailyGoal());dailyGoalSelect.onchange=function(){var goal=Number(this.value);if([1,2,3,5,10,15,20].indexOf(goal)<0){this.value=String(quranDailyGoal());return}try{localStorage.setItem(QURAN_DAILY_GOAL_KEY,String(goal))}catch(_){}renderQuranReadingStats()}}
 var sleepTimerSelect=host.querySelector('#quranSleepTimer');if(sleepTimerSelect)sleepTimerSelect.onchange=function(){setQuranSleepTimer(this.value)};
 var pageThemeSelect=host.querySelector('#quranPageTheme');if(pageThemeSelect){pageThemeSelect.value=state.pageTheme;pageThemeSelect.onchange=function(){state.pageTheme=this.value;try{localStorage.setItem('noor_quran_page_theme_v1',state.pageTheme)}catch(_){}applyPageTheme()}}
 var fontModeSelect=host.querySelector('#quranFontMode');if(fontModeSelect){fontModeSelect.value=state.fontMode;fontModeSelect.onchange=function(){var mode=this.value;if(['mushaf','system'].indexOf(mode)<0){this.value=state.fontMode;return}state.fontMode=mode;try{localStorage.setItem('noor_quran_font_mode_v1',mode)}catch(_){}pageRenderCache.clear();renderReader();toast(mode==='mushaf'?'تم اختيار خط المصحف العثماني':'تم اختيار خط الجهاز الواضح')}}
 host.querySelector('#quranSettingsClose').onclick=function(){host.querySelector('#quranSettings').open=false};
  
 host.querySelector('#quranBarAutoScroll').onclick=function(){if(autoScrollActive){stopQuranAutoScroll(true);this.innerHTML='▶<small>تحريك تلقائي</small>'}else{startQuranAutoScroll();this.innerHTML='Ⅱ<small>إيقاف التحريك</small>'}};
 host.querySelector('#quranBarTafsir').onclick=function(){var x=state.selectedAyah||pageRows()[0];if(!x){toast('حمّلي المصحف وحددي آية أولاً');return}state.selectedAyah=x;host.querySelector('#quranSettings').open=true;if(switchQuranSettingsTab)switchQuranSettingsTab('quranStudySettings',true);loadStudyEditions();loadAyahStudy();var info=host.querySelector('#quranStudyInfo');if(info&&!host.querySelector('#quranTafsirSelect').value)info.textContent='اختاري مصدر التفسير من القائمة لعرض تفسير الآية '+x.ayah+' من سورة '+x.surahName+'.'};
 host.querySelector('#quranBarIndex').onclick=function(){openSheet('index')};
 host.querySelector('#quranBarBookmark').onclick=function(){var x=state.selectedAyah||pageRows()[0];if(x)saveBookmark(x)};
 host.querySelector('#quranBarSearch').onclick=function(){openSheet('search')};
 host.querySelector('#quranBarMarks').onclick=function(){openSheet('marks')};
 wireQuranSheets();
 host.querySelector('#quranBarSettings').onclick=function(){host.querySelector('#quranSettings').open=!host.querySelector('#quranSettings').open};
 var tajweedToggle=host.querySelector('#quranTajweedToggle');if(tajweedToggle){tajweedToggle.checked=state.tajweedEnabled;tajweedToggle.onchange=function(){state.tajweedEnabled=!!this.checked;try{var tajweedKey=state.edition==='warsh'?(state.tajweedPalette==='dar'?'noor_quran_warsh_dar_v1':'noor_quran_warsh_qte_v1'):'noor_quran_tajweed_v1';localStorage.setItem(tajweedKey,state.tajweedEnabled?'1':'0')}catch(_){}renderReader()}}
 var paletteSelect=host.querySelector('#quranTajweedPalette');if(paletteSelect){paletteSelect.value=state.tajweedPalette;paletteSelect.onchange=function(){var v=this.value;if(['qte','given','dar'].indexOf(v)<0)return;if(v==='dar'&&state.edition!=='warsh'){toast('مفتاح دار المعرفة مخصص لمرجع ورش');this.value=state.tajweedPalette;return}state.tajweedPalette=v;if((v==='given'||v==='dar')&&state.edition==='warsh'){state.tajweedEnabled=true;try{localStorage.setItem(v==='dar'?'noor_quran_warsh_dar_v1':'noor_quran_warsh_qte_v1','1')}catch(_){}if(v==='given'&&window.NOOR_TAJWEED_EXTRA&&typeof window.NOOR_TAJWEED_EXTRA.ensureEnabled==='function')window.NOOR_TAJWEED_EXTRA.ensureEnabled()}else if(v==='qte'&&state.edition==='warsh'){try{state.tajweedEnabled=localStorage.getItem('noor_quran_warsh_qte_v1')!=='0'}catch(_){state.tajweedEnabled=true}}try{localStorage.setItem('noor_quran_tajweed_palette_v1',v)}catch(_){}renderReader()}}
 host.querySelector('#quranPrev').onclick=function(){if(state.page>1){state.page--;renderReader()}};
 host.querySelector('#quranNext').onclick=function(){if(state.page<totalPages()){state.page++;renderReader()}};
 host.querySelector('#quranPageSelect').onchange=function(){state.page=Number(this.value);renderReader()};
 host.querySelector('#quranSurahSelect').onchange=function(){var n=Number(this.value),x=state.rows.find(function(r){return r.surah===n});if(x){state.page=x.page;renderReader()}};
 host.querySelector('#quranJuzSelect').onchange=function(){var n=Number(this.value),x=state.rows.find(function(r){return r.juz===n});if(x){state.page=x.page;renderReader()}};
 host.querySelector('#quranSmaller').onclick=function(){state.fontSize=Math.max(18,state.fontSize-2);try{localStorage.setItem('noor_quran_font_size_v1',String(state.fontSize))}catch(_){}renderReader()};
 host.querySelector('#quranLarger').onclick=function(){state.fontSize=Math.min(42,state.fontSize+2);try{localStorage.setItem('noor_quran_font_size_v1',String(state.fontSize))}catch(_){}renderReader()};
 host.querySelector('#quranDark').onclick=function(){state.dark=!state.dark;host.classList.toggle('quran-dark',state.dark);this.textContent=state.dark?'نهاري':'ليلي'};
 host.querySelector('#quranBookmark').onclick=function(){var x=state.selectedAyah||pageRows()[0];if(x)saveBookmark(x)};
 host.querySelector('#quranShowBookmarks').onclick=function(){var box=host.querySelector('#quranBookmarksList');box.hidden=!box.hidden;if(!box.hidden)renderBookmarks()};
 host.querySelector('#quranBookmarkGroup').onchange=function(){saveBookmarkGroups(state.edition,bookmarkGroups(state.edition),this.value);renderBookmarks()};
 host.querySelector('#quranBookmarkGroupAdd').onclick=createBookmarkGroup;
 host.querySelector('#quranBookmarkGroupName').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();createBookmarkGroup()}});
 host.querySelector('#quranShareAyah').onclick=shareSelectedAyah;
 host.querySelector('#quranSaveNote').onclick=saveAyahNote;host.querySelector('#quranBackupExport').onclick=exportQuranBackup;host.querySelector('#quranBackupImport').onclick=function(){host.querySelector('#quranBackupFile').click()};host.querySelector('#quranBackupFile').onchange=function(){var f=this.files&&this.files[0];this.value='';importQuranBackup(f)};host.querySelector('#quranClassroomMode').onchange=classroomSetMode;host.querySelector('#quranClassroomName').onchange=classroomSetMode;host.querySelector('#quranClassroomCreate').onclick=classroomCreateAssignment;host.querySelector('#quranClassroomImport').onclick=classroomImport;host.querySelector('#quranClassroomExport').onclick=classroomExport;host.querySelector('#quranClassroomAssignments').onclick=function(e){var b=e.target.closest('[data-quran-classroom-action]');if(b)classroomUpdate(b.getAttribute('data-quran-classroom-id'),b.getAttribute('data-quran-classroom-action'))};classroomRender();
 host.querySelector('#quranRecordStart').onclick=startAyahRecording;host.querySelector('#quranRecordStop').onclick=stopAyahRecording;host.querySelector('#quranRecordPlay').onclick=playAyahRecording;host.querySelector('#quranRecordDelete').onclick=deleteAyahRecording;host.querySelector('#quranPlayAyah').onclick=playSelectedAyah;host.querySelector('#quranPlaySurah').onclick=playSelectedSurah;host.querySelector('#quranStopAudio').onclick=stopQuranAudio;host.querySelector('#quranDownloadAyahAudio').onclick=downloadSelectedAyahAudio;host.querySelector('#quranDeleteAyahAudio').onclick=removeSelectedAyahAudio;host.querySelector('#quranMemorizeToggle').onclick=toggleMemorize;host.querySelector('#quranTranslationSelect').onchange=function(){try{localStorage.setItem('noor_quran_translation_v1',this.value)}catch(_){}loadAyahStudy()};host.querySelector('#quranTafsirSelect').onchange=function(){try{localStorage.setItem('noor_quran_tafsir_v1',this.value)}catch(_){}loadAyahStudy()};host.querySelector('#quranLoadStudy').onclick=loadStudyEditions;
 host.querySelector('#quranCopy').onclick=function(){if(!state.selectedAyah){toast('حددي آية أولًا');return}if(window.AndroidUsage&&typeof AndroidUsage.copyText==='function')AndroidUsage.copyText(state.selectedAyah.text);else if(navigator.clipboard)navigator.clipboard.writeText(state.selectedAyah.text).then(function(){toast('تم نسخ الآية')}).catch(function(){toast('تعذر النسخ على هذا الجهاز')})};
 host.querySelector('#quranStop').onclick=function(){try{window.AndroidUsage&&AndroidUsage.stopAssistantSpeech&&AndroidUsage.stopAssistantSpeech()}catch(_){}};
 host.querySelector('#quranSearch').oninput=function(){search(this.value)};
 var swipeStart=null,pinchStart=null,pinchBaseFont=state.fontSize,pinchLastFont=state.fontSize,pinchFrame=0,pinchChanged=false;
 var quranPageGesture=host.querySelector('#quranPage');
 function touchDistance(touches){var dx=touches[0].clientX-touches[1].clientX,dy=touches[0].clientY-touches[1].clientY;return Math.sqrt(dx*dx+dy*dy)}
 function saveQuranFontSize(){try{localStorage.setItem('noor_quran_font_size_v1',String(state.fontSize))}catch(_){}}
 quranPageGesture.addEventListener('touchstart',function(e){
  if(e.touches&&e.touches.length===2){swipeStart=null;pinchStart=touchDistance(e.touches);pinchBaseFont=state.fontSize;pinchLastFont=state.fontSize;pinchChanged=false}
  else if(e.touches&&e.touches.length===1&&!pinchStart)swipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY};
 },{passive:true});
 quranPageGesture.addEventListener('touchmove',function(e){
  if(!pinchStart||!e.touches||e.touches.length!==2)return;
  if(e.cancelable)e.preventDefault();
  var ratio=touchDistance(e.touches)/Math.max(1,pinchStart),next=Math.max(18,Math.min(42,Math.round(pinchBaseFont*ratio)));
  if(next===pinchLastFont)return;
  pinchLastFont=next;pinchChanged=true;state.fontSize=next;
  // Preview zoom with lightweight style updates during the gesture. Rebuilding the
  // complete Mushaf DOM on every animation frame causes avoidable jank on Android 8.1.
  if(!pinchFrame){var update=function(){
   pinchFrame=0;if(!pinchStart||!pinchChanged)return;pinchChanged=false;var previewSize=pinchLastFont;
   var pageText=quranPageGesture.querySelector('.quran-page-text');
   var flow=quranPageGesture.querySelector('.quran-mushaf-flow, .quran-mushaf-lines');
   if(pageText)pageText.style.fontSize=previewSize+'px';
   if(flow)flow.style.setProperty('font-size',previewSize+'px','important');
   quranPageGesture.style.setProperty('--quran-font-size',previewSize+'px');
  };pinchFrame=window.requestAnimationFrame?window.requestAnimationFrame(update):window.setTimeout(update,16)}
 },{passive:false});
 quranPageGesture.addEventListener('touchend',function(e){
  if(pinchStart&&(!e.touches||e.touches.length<2)){
   pinchStart=null;swipeStart=null;
   if(pinchFrame){if(window.cancelAnimationFrame)window.cancelAnimationFrame(pinchFrame);else window.clearTimeout(pinchFrame);pinchFrame=0}
   if(pinchChanged||state.fontSize!==pinchBaseFont){pinchChanged=false;saveQuranFontSize();renderReader()}
   return;
  }
  if(!swipeStart||!e.changedTouches||!e.changedTouches.length)return;
  var dx=e.changedTouches[0].clientX-swipeStart.x,dy=e.changedTouches[0].clientY-swipeStart.y;swipeStart=null;
  if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.25){if(dx<0&&state.page<totalPages())state.page++;else if(dx>0&&state.page>1)state.page--;renderReader();quranPageGesture.scrollTop=0}
 },{passive:true});
 quranPageGesture.addEventListener('touchcancel',function(){pinchStart=null;swipeStart=null;if(pinchFrame){if(window.cancelAnimationFrame)window.cancelAnimationFrame(pinchFrame);else window.clearTimeout(pinchFrame);pinchFrame=0}if(state.fontSize!==pinchBaseFont){saveQuranFontSize();renderReader()}},{passive:true});
 host.querySelector('#quranPage').addEventListener('click',function(e){var word=e.target.closest('.quran-word'),el=word||e.target.closest('[data-ayah]');if(!el)return;var x=state.rows.find(function(r){return r.surah===Number(el.dataset.surah)&&r.ayah===Number(el.dataset.ayah)});if(!x)return;if(host.querySelector('#quranPage').classList.contains('quran-memorize-hidden')){el.classList.toggle('memorize-revealed');return}host.querySelectorAll('.quran-verse.selected').forEach(function(v){v.classList.remove('selected')});host.querySelectorAll('.quran-verse[data-surah="'+x.surah+'"][data-ayah="'+x.ayah+'"]').forEach(function(v){v.classList.add('selected')});state.selectedAyah=x;var notes=ayahNotes(),note=notes[state.edition+':'+x.surah+':'+x.ayah];host.querySelector('#quranNoteText').value=note?note.note:'';loadAyahStudy();if(word)showWordTajweedBar(x,word);else showAyahBar(x,'')});
 host.addEventListener('click',function(e){
  var hafs=e.target.closest('[data-hafs-toggle],[data-hafs-preset]');
  if(hafs){
   if(hafs.dataset.hafsToggle){hafsRuleSwitches[hafs.dataset.hafsToggle]=!isHafsRuleOn(hafs.dataset.hafsToggle);saveHafsRuleSwitches()}
   else{var enableHafs=hafs.dataset.hafsPreset==='all';Object.keys(tajweedRuleNames).forEach(function(rule){hafsRuleSwitches[rule]=enableHafs});saveHafsRuleSwitches()}
   renderReader();return;
  }
  var dar=e.target.closest('[data-dar-toggle],[data-dar-preset]');
  if(dar){
   if(dar.dataset.darToggle){darRuleSwitches[dar.dataset.darToggle]=!isDarRuleOn(dar.dataset.darToggle);saveDarRuleSwitches()}
   else{var enable=dar.dataset.darPreset==='all';var catalog=window.NOOR_DAR_ALMAARIFAH_WARSH_CATALOG;if(catalog&&Array.isArray(catalog.rules))catalog.rules.forEach(function(rule){darRuleSwitches[rule.id]=enable});saveDarRuleSwitches()}
   renderReader();return;
  }
  var b=e.target.closest('[data-qtj],[data-qtj-preset],[data-qtj-ul]'),E=window.NOOR_TAJWEED_EXTRA;
  if(!b||!E)return;
  if(b.dataset.qtj)E.toggle(b.dataset.qtj);
  else if(b.dataset.qtjPreset)E.preset(b.dataset.qtjPreset);
  else E.setUl(!E.ul());
  host.classList.toggle('quran-ul',E.ul());
  renderReader();
 });
 if(window.NOOR_TAJWEED_EXTRA)host.classList.toggle('quran-ul',window.NOOR_TAJWEED_EXTRA.ul());
 function setQuranImmersive(enabled){document.body.classList.toggle('quran-immersive',!!enabled);try{if(window.AndroidUsage&&typeof AndroidUsage.setQuranImmersive==='function')AndroidUsage.setQuranImmersive(!!enabled)}catch(_){}}
  window.NOOR_QURAN_BACK=function(){var sheet=host.querySelector('#quranSheet');if(sheet&&!sheet.hidden){closeSheet();return true}var ayahBar=host.querySelector('#quranAyahBar');if(ayahBar&&!ayahBar.hidden){ayahBar.hidden=true;return true}var settings=host.querySelector('#quranSettings');if(settings&&settings.open){settings.open=false;return true}setQuranImmersive(false);document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'more'}));return true};
  document.addEventListener('alislah:tab',function(e){setQuranImmersive(e.detail==='quran');if(e.detail!=='quran')stopQuranAutoScroll(false);if(e.detail==='quran'){Object.keys(editions).forEach(status);host.querySelector('#quranEdition').value=state.edition;isDownloaded(state.edition).then(function(ok){if(ok)openEdition(state.edition);else{host.querySelector('#quranReadTools').hidden=true;host.querySelector('#quranSettings').open=true;host.querySelector('#quranPage').style.display='none'}})}});
 // Reflow the 15-line Mushaf page whenever the available reading width changes.
 // This keeps word grouping correct after rotation, split-screen, or overlay resizing.
 function refreshReaderLayout(){
  var reading=host.querySelector('.quran-reading-area'),page=host.querySelector('#quranPage');
  var width=(reading&&reading.clientWidth)||(page&&page.clientWidth)||window.innerWidth;
  if(!state.rows.length||width<150||Math.abs(width-lastReaderWidth)<2)return;
  lastReaderWidth=width;
  if(responsiveLayoutFrame){
   if(window.cancelAnimationFrame)window.cancelAnimationFrame(responsiveLayoutFrame);
   else window.clearTimeout(responsiveLayoutFrame);
  }
  var refresh=function(){responsiveLayoutFrame=0;if(state.rows.length)renderReader()};
  if(window.requestAnimationFrame)responsiveLayoutFrame=window.requestAnimationFrame(refresh);
  else responsiveLayoutFrame=window.setTimeout(refresh,16);
 }
 var readerArea=host.querySelector('.quran-reading-area');
 if(readerArea&&'ResizeObserver' in window){
  var readerLayoutObserver=new window.ResizeObserver(refreshReaderLayout);
  readerLayoutObserver.observe(readerArea);
 }else{
  window.addEventListener('resize',refreshReaderLayout,{passive:true});
 }
 window.addEventListener('orientationchange',refreshReaderLayout,{passive:true});

})();
