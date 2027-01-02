const fs=require('fs');
const assert=require('node:assert/strict');
const reader=fs.readFileSync('app/src/main/assets/js/quran-reader.js','utf8');
const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
const css=fs.readFileSync('app/src/main/assets/app.css','utf8');
const polish=fs.readFileSync('app/src/main/assets/noor-polish.css','utf8');
const extra=fs.readFileSync('app/src/main/assets/js/quran-tajweed-extra.js','utf8');
const warsh=fs.readFileSync('app/src/main/assets/js/warsh-tajweed-data.js','utf8');
const givenWarsh=fs.readFileSync('app/src/main/assets/js/given-warsh-tajweed-data.js','utf8');
const nativeActivity=fs.readFileSync('app/src/main/java/dz/alislah/app/MainActivity.kt','utf8');
const androidManifest=fs.readFileSync('app/src/main/AndroidManifest.xml','utf8');

// Regression: Warsh visibility is shared by download completion and edition switching.
const warshVisibilityFn=reader.indexOf('function updateWarshReciterVisibility()');
const openEditionFn=reader.indexOf('async function openEdition(e)');
if(warshVisibilityFn<0||openEditionFn<0||warshVisibilityFn>openEditionFn)throw new Error('Warsh reciter visibility helper must be in the reader IIFE scope before openEdition');
if(!reader.includes('var quranAudioPanel=null,warshRecitersBox=null;')||!reader.includes('quranAudioPanel=host.querySelector(\'#quranAudioPanel\');')||!reader.includes('warshRecitersBox=document.createElement(\'section\');'))throw new Error('Warsh visibility targets must be shared safely with the reader-level helper');
if(reader.indexOf('function updateWarshReciterVisibility()',openEditionFn)>0)throw new Error('Warsh visibility helper must not be block-scoped inside settings initialization');
if(!reader.includes('updateWarshReciterVisibility();try{localStorage.setItem(\'noor_quran_edition_v1\',e)'))throw new Error('Edition switching must refresh Warsh reciter visibility before loading the saved edition');

for(const feature of [
 'await openEdition(e)','quran-settings','quranPage','quranEditionLabel','function hasValidEditionData(e,x)','if(!hasValidEditionData(e,savedEdition))','بيانات هذه الرواية غير مكتملة أو تالفة',
 'hafsData_v18.json','warshData_v10.json','hafs.18.woff2','warsh.10.woff2',
 'indexedDB','noor_quran_bookmarks_v1','quranPageSelect','quranSearch',
 'quran-bottom-bar','quranBarIndex','quranBarBookmark','quranBarSearch',
 'quranBarSettings','quranPageTheme','applyPageTheme','noor_quran_page_theme_v1',
 'function bookmarkList(','function saveAyahNote(','function shareSelectedAyah(',
 'quranBookmarksList','quranNoteText','quranShareAyah','function loadStudyEditions(',
 'function loadAyahStudy(','function playSelectedAyah(','function toggleMemorize(',
 'quranAudioRepeat','quranTafsirSelect','quranTranslationSelect','quranMemorizeToggle',
 'quranLoadStudy','لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش'
])if(!reader.includes(feature))throw new Error('Missing Quran reader feature: '+feature);

if(!html.includes('js/quran-reader.js')||!html.includes('js/given-warsh-tajweed-data.js')||!html.includes('id="quranReader"')||!html.includes('data-go="quran"'))throw new Error('Quran reader or isolated supplied Warsh data not mounted');
if(!reader.includes("state.edition==='hafs'||(state.edition==='warsh'&&state.tajweedPalette==='given')"))throw new Error('Shared engine spans must be included for the supplied Warsh palette, not QTE');
if(!reader.includes("state.tajweedPalette==='qte'||state.tajweedPalette==='given'")||!reader.includes('applyWarshAnnotationMap(text,surah,ayah,marks);')||!reader.includes("state.tajweedPalette==='dar'")||!reader.includes('renderDarAlMaarifahText'))throw new Error('QTE/given mappings and verified Dar glyph renderer must remain separate');
if(!reader.includes("state.edition==='warsh'&&state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA"))throw new Error('Supplied rules must render only in the supplied palette');
if(!reader.includes("var data=state.tajweedPalette==='given'?givenWarshTajweed:warshTajweed"))throw new Error('Supplied and QTE annotations must load from separate data objects');
if(!reader.includes('function applyWarshAnnotationMap(text,surah,ayah,marks)'))throw new Error('Supplied Warsh letter-level annotations must be available to the given palette');
if(!reader.includes("state.tajweedPalette==='qte'||state.tajweedPalette==='given'")||!reader.includes('applyWarshAnnotationMap(text,surah,ayah,marks);'))throw new Error('The supplied palette must apply its exact Warsh surah/ayah/word/letter map');
if(reader.indexOf('applyWarshAnnotationMap(text,surah,ayah,marks);')>reader.indexOf('window.NOOR_TAJWEED_EXTRA.apply(text,marks,warshClusters);'))throw new Error('Exact supplied annotations must be applied before supplementary heuristic rules');
// Tapping a Quran word must show every grapheme with its actual Tajweed color and rule.
for(const feature of ['function tajweedWordLetters(word)','function tajweedRulesOnElement(el)','function tajweedRuleInfo(rule)','function showWordTajweedBar(x,word)','qab-letters','qab-word-colored','qab-rule-explanation','data-tajweed-rule','if(word)showWordTajweedBar(x,word)'])if(!reader.includes(feature))throw new Error('Per-letter word-tap Tajweed inspector is missing: '+feature);
if(!css.includes('.qab-letters{')||!css.includes('.qab-letter{')||!css.includes('.qab-word-rules{')||!css.includes('.qab-rule-explanation{'))throw new Error('Per-letter Tajweed inspector styling is missing');
// Overlapping Tajweed rules must accumulate on a single Arabic grapheme and render as equal RTL color slices.
for(const feature of ['function addTajweedMark(marks,index,rule)','current.indexOf(rule)<0','addTajweedMark(marks,p,entry.rule)','addTajweedMark(marks,p,category)','function flushMulti(cluster,rules)','linear-gradient(to left,','data-tajweed-rules=','step=100/rules.length','function tajweedRuleColor(rule)'])if(!reader.includes(feature))throw new Error('Multi-rule Tajweed split-color rendering missing: '+feature);
if(!extra.includes('if(current.indexOf(cat)<0)current.push(cat)')||extra.includes('if(force||!m[p])m[p]=cat'))throw new Error('Supplementary Tajweed rules must accumulate instead of overwrite/skip existing rules');
if(!css.includes('.quran-tajweed-multi{')||!css.includes('-webkit-background-clip:text!important'))throw new Error('Split-color Tajweed glyph styling is missing');
const qteMapStart=warsh.indexOf('window.NOOR_WARSH_TAJWEED=')+'window.NOOR_WARSH_TAJWEED='.length;
const qteMapEnd=warsh.indexOf(';',qteMapStart);
if(qteMapEnd<0)throw new Error('QTE Warsh annotation map must be embedded as valid JSON');
const qteMap=JSON.parse(warsh.slice(qteMapStart,qteMapEnd));
const givenMapStart=givenWarsh.indexOf('window.NOOR_GIVEN_WARSH_TAJWEED=')+'window.NOOR_GIVEN_WARSH_TAJWEED='.length;
const givenMapEnd=givenWarsh.indexOf(';',givenMapStart);
if(givenMapEnd<0)throw new Error('Supplied Warsh annotation map must be embedded as valid JSON');
const warshMap=JSON.parse(givenWarsh.slice(givenMapStart,givenMapEnd));
if(!warsh.includes('window.NOOR_WARSH_TAJWEED=')||warsh.includes('window.NOOR_GIVEN_WARSH_TAJWEED=')||!givenWarsh.includes('window.NOOR_GIVEN_WARSH_TAJWEED=')||givenWarsh.includes('window.NOOR_WARSH_TAJWEED='))throw new Error('QTE and supplied Warsh maps must expose separate global names and files');
if(warshMap.riwayah!=='warsh'||warshMap.legend.length!==8)throw new Error('Warsh map must retain its eight distinct supplied rule codes');
let suppliedSpans=0;
for(const verses of Object.values(warshMap.rules))for(const words of Object.values(verses))for(const ranges of Object.values(words))for(const range of ranges){if(!warshMap.legend.some(x=>x.code===range[0])||!Number.isInteger(range[1])||!Number.isInteger(range[2])||range[2]<range[1])throw new Error('Invalid supplied Warsh letter annotation range');suppliedSpans++}
if(suppliedSpans!==14139)throw new Error('Supplied Warsh map coverage changed unexpectedly: '+suppliedSpans);

if(!reader.includes("return window.NOOR_TAJWEED_EXTRA.legendHtml('warsh')"))throw new Error('Supplied palette must show its own rule key');
if(!reader.includes("window.NOOR_TAJWEED_EXTRA.legendHtml('qte')")||!extra.includes("if(ed==='qte')")||!extra.includes('WARSH_ONLY.indexOf(rule[0])>=0'))throw new Error('QTE must show its own eight-rule key and independent switches');
if(!reader.includes("['qte','given','dar'].indexOf(savedPalette)>=0"))throw new Error('Palette persistence must accept the three distinct Warsh display modes');
if(!reader.includes("var initialWarshDar=true;try{initialWarshDar=localStorage.getItem('noor_quran_warsh_dar_v1')!=='0'}catch(_){}")||reader.includes("if(initialPalette==='dar')initialWarshQte=true"))throw new Error('Dar enable state must persist independently from QTE');
if(!reader.includes("state.tajweedPalette==='dar'?'noor_quran_warsh_dar_v1':'noor_quran_warsh_qte_v1'"))throw new Error('Warsh palette toggle must save its own independent enable state');
if(!reader.includes("if(['qte','given','dar'].indexOf(v)<0)return;"))throw new Error('UI must expose QTE, supplied and Dar reference modes');
if(!reader.includes('value="dar"')||reader.includes('darAlMaarifahKeyHtml()'))throw new Error('Dar reference mode must be explicitly selectable without invented letter mappings');
if(!reader.includes("state.tajweedPalette==='dar'?'ألوان دار المعرفة — مواضع ورش المتاحة'"))throw new Error('Dar palette legend heading must identify the active colour mode');
if(reader.includes("state.tajweedPalette==='dar'?'مفتاح مرجعي — دون تلوين موضعي'")||reader.includes('tajweedToggle.disabled=darReference'))throw new Error('Dar palette must actively colour the available Warsh annotations');

const paletteMatch=/var C=(\[[\s\S]*?\]);\s*var G=/.exec(extra);
if(!paletteMatch)throw new Error('Supplied palette table cannot be parsed');
const palette=Function('return '+paletteMatch[1])();
if(palette.length!==33)throw new Error('Expected all 33 supplied palette rules');
const ruleIds=new Set(palette.map(x=>x[0]));
for(const id of ['maddNatural','madd_leen','maddNecessary','idghamGhunnah','ikhfaaLight','ikhfaaHeavy','iqlaab','tafkhim','lam_mughallazah','qalqalah','raa_muraqqaqah','izhar','idghamMutamathilayn','maddIwad','madd_badal','idghamBilaGhunnah','idgham','lamShamsiyyah','lamShamsiyah','alifTafriq','droppedLetter','idghamMutajanisayn','idghamMutaqaribayn','hamzatWasl','hamzatWaslSilent','khilaf_harf','taqlil'])if(!ruleIds.has(id))throw new Error('Missing supplied rule: '+id);
if(!extra.includes("R+='#quranReader.quran-palette-given .quran-tajweed.quran-tajweed-'"))throw new Error('Supplied palette CSS must be scoped to its own selection');
if(!extra.includes("if(!allowed||!ON[cat])return"))throw new Error('Supplied Warsh rules must respect edition-specific rule availability');
if(!extra.includes("L+='--k-'+c[0]+':'+c[4]+';'")||!extra.includes("D+='--k-'+c[0]+':'+c[5]+';'"))throw new Error('Supplied palette light/dark colors are not generated from its own table');
if(!reader.includes("window.NOOR_TAJWEED_EXTRA.colorVar(runRule)"))throw new Error('Supplied colors must bind to the selected rule variable');
if(!css.includes('--warsh-khilaf:#d94c9b')||!css.includes('--warsh-idgham:#264b8f')||!css.includes('--warsh-taqlil:#d83c3c')||!css.includes('--warsh-badal:#22a9c7'))throw new Error('QTE palette colors are missing');
if(!warsh.includes('Source: Quran Tajweed Engine,')||!warsh.includes('Quran-Tajweed-Engine'))throw new Error('QTE provenance must remain independent');

if(!reader.includes('<details class="quran-tajweed-legend" open>'))throw new Error('Tajweed key must be visible by default');
if(!reader.includes("host.classList.add('quran-palette-'+state.tajweedPalette)"))throw new Error('Selected palette must be applied to the reader root');
if(!reader.includes('noor_quran_tajweed_color_recovery_v1')||!reader.includes("localStorage.setItem('noor_quran_warsh_qte_v1','1')"))throw new Error('Existing installs must recover enabled Tajweed display');
if(!html.includes('src="js/warsh-tajweed-data.js"')||!html.includes('src="js/quran-tajweed-extra.js"'))throw new Error('Both independent annotation sources must be loaded');


// Viewport fitting must happen only after the page is visible and the active palette/theme are applied.
const pageMarkupAt=reader.indexOf("container.innerHTML='<div class=\"quran-page-head\">");
const visibleAt=reader.indexOf("container.style.display='block';",pageMarkupAt);
const paletteAt=reader.indexOf("host.classList.add('quran-palette-'+state.tajweedPalette)",pageMarkupAt);
const themeAt=reader.indexOf('applyPageTheme();',pageMarkupAt);
const fitAt=reader.indexOf('fitMushafWordsToPage(container);',pageMarkupAt);
if(pageMarkupAt<0||visibleAt<pageMarkupAt||paletteAt<visibleAt||themeAt<paletteAt||fitAt<themeAt)throw new Error('Mushaf fitting must run after visible page, palette and theme initialization');
// The active Mushaf compositor creates viewport-width word groups; it does not currently honor source line_start/line_end metadata. Keep its viewport-fit contract bounded and its Arabic spacing natural.
// The current compositor uses at most three bounded viewport measurements and records fit metadata without changing the saved font preference.
if(!reader.includes('for(var pass=0;pass<10;pass++)')||!reader.includes('data-viewport-fit-scale')||!reader.includes('data-viewport-fit-passes')||!reader.includes("setAttribute('data-viewport-overflow'"))throw new Error('Mushaf page must use bounded measured viewport fitting, include all visible text blocks, and expose fitting diagnostics without changing saved font preference');
if(!reader.includes('function quranContentWidth(')||reader.includes('availableWidth*.16'))throw new Error('Mushaf word-group width must derive from the actual page and text gutters');
if(reader.includes('quranSplitWords(')||reader.includes('lineWidths[absoluteLine-1]'))throw new Error('Unused legacy line-partition helper must not be mistaken for the active continuous-flow renderer');
if(!reader.includes("data-layout=\"continuous\"")||!reader.includes("function quranRichWords(")||!reader.includes("function quranWordWidth("))throw new Error('Mushaf must use continuous word-flow composition without brittle line metadata');
if(!reader.includes("addBlock('<span class=\"quran-surah-heading\">")||!reader.includes("addBlock('<span class=\"quran-basmala\">")||!reader.includes('if(x.surah!==9)'))throw new Error('Surah title and basmala must be composed as independent opening blocks');
if(!css.includes('overflow:visible!important')||css.includes('clip-path:inset(-.18em 0 -.18em 0)'))throw new Error('Arabic marks must remain unclipped above and below the line');
if(!css.includes('text-align:right!important')||!css.includes('white-space:nowrap!important'))throw new Error('Mushaf words must retain natural RTL alignment and remain indivisible');

// Edition-specific page totals: navigation, resume, and khatma must follow the
// actual downloaded text rather than assuming every edition is exactly 604 pages.
if(!reader.includes('function totalPages(){return Math.max(1,Number(state.maxPage)||604)}'))throw new Error('Reader must expose a safe page-count helper');
if(!reader.includes('state.maxPage=Math.max.apply(null,state.rows.map(function(x){return Number(x.pageEnd)||(Number(x.lineEnd)<Number(x.lineStart)?Number(x.page)+1:Number(x.page)||1)}))'))throw new Error('Reader must derive page count from downloaded edition rows');
if(reader.includes('if(state.page<604)')||reader.includes('if(dx<0&&state.page<604)')||reader.includes('state.page>=604'))throw new Error('Reader navigation still hard-codes a 604-page limit');
if(!reader.includes('Math.ceil(totalPages()/n)'))throw new Error('Khatma daily page target must follow edition page count');
if(!reader.includes('state.page/totalPages()*100'))throw new Error('Reader must expose current page progress');
if(!css.includes('--quran-page-progress')||!css.includes('.quran-page-chip:after'))throw new Error('Immersive reader progress indicator is missing');


// Khatma progress is edition-specific; migrate a legacy single-edition record
// once, then keep Hafs and Warsh reading plans separate.
if(!reader.includes("function khatmaStorageKey(){return KEY_KHATMA+'_'+state.edition}"))throw new Error('Khatma storage must be isolated by selected riwayah');
if(!reader.includes("localStorage.setItem(key,JSON.stringify(legacy));localStorage.removeItem(KEY_KHATMA)"))throw new Error('Legacy khatma progress must migrate without being duplicated between editions');
if(!reader.includes("localStorage.removeItem(khatmaStorageKey())"))throw new Error('Reset must clear only the selected edition khatma');

// Reading preferences persist across app restarts without accepting unsupported values.
for(const key of ['noor_quran_font_size_v1','noor_quran_reciter_v1','noor_quran_audio_repeat_v1'])if(!reader.includes(key))throw new Error('Missing persisted reader preference: '+key);
if(!reader.includes("var initialFontSize=Number(readSetting('noor_quran_font_size_v1','25'"))throw new Error('Font size must restore a validated saved value');
if(!reader.includes("var initialReciter=readSetting('noor_quran_reciter_v1','ar.alafasy'"))throw new Error('Reciter must restore only from the supported reciter list');
if(!reader.includes("var initialRepeat=readSetting('noor_quran_audio_repeat_v1','1'"))throw new Error('Repeat count must restore only from supported values');
if(!reader.includes("localStorage.setItem('noor_quran_font_size_v1',String(state.fontSize))"))throw new Error('Font size controls must save changes');
if(!reader.includes("localStorage.setItem('noor_quran_reciter_v1',this.value)"))throw new Error('Reciter selection must save changes');
if(!reader.includes("localStorage.setItem('noor_quran_audio_repeat_v1',this.value)"))throw new Error('Repeat selection must save changes');

// Spaced memorization review: independent by edition, due-date queue and four recall grades.
for(const feature of ['noor_quran_review_v1','function reviewList(edition)','function scheduleReview(row)','function dueReviews(edition)','function gradeReview(key,grade)','function reviewHtml()','data-qa="review"','data-rgo=','data-rg=','data-grade="again"','data-grade="hard"','data-grade="good"','data-grade="easy"'])if(!reader.includes(feature))throw new Error('Missing spaced review feature: '+feature);
if(!reader.includes("all[state.edition]=list"))throw new Error('Review records must be stored separately for Hafs and Warsh');
if(!reader.includes("entry.nextReview=localDay(interval)"))throw new Error('Review grades must schedule the next review date');
if(!reader.includes("tabsHtml([['b','العلامات'],['k','الختمة'],['r','المراجعة'],['s','إحصائياتي']]"))throw new Error('Marks, khatma, review and statistics must be accessible from the marks sheet');
if(!reader.includes("function localDay(offset)"))throw new Error('Review scheduler must use local calendar dates');
if(!reader.includes("interval=reps===0?1:reps===1?3:Math.max(1,Math.round(interval*ease))"))throw new Error('Successful recall must use increasing spaced intervals');
if(!reader.includes("all[state.edition]=list;try{localStorage.setItem('noor_quran_review_v1'"))throw new Error('Review progress must persist independently for each edition');
if(!css.includes('.qs-review-grades')||!css.includes('.qs-review-item'))throw new Error('Review queue controls need responsive styling');
// Continuous surah playback must begin at the selected ayah and stop cleanly.
for(const feature of ['function playAudioRow(row,reciter)','function playSelectedSurah()','function stopQuranAudio()','audioMode===\'surah\'','audioQueueIndex<audioQueue.length','id="quranPlaySurah"','onclick=playSelectedSurah','onclick=stopQuranAudio'])if(!reader.includes(feature))throw new Error('Missing continuous surah playback feature: '+feature);
if(!reader.includes("audioQueue=state.rows.filter(function(row){return row.surah===x.surah&&row.ayah>=x.ayah})"))throw new Error('Surah playback must start at the selected ayah and remain within that surah');
if(!reader.includes("audioMode='idle';audioQueue=[];audioQueueIndex=0;audioSurahRepeatRemaining=1;if(audio){audio.pause();audio.currentTime=0}clearQuranAudioHighlight();clearQuranSleepTimer(false);toast('تم إيقاف التلاوة')"))throw new Error('Stopping audio must cancel the queue, reset its index, surah repeat and sleep timer');
if(!reader.includes("if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.')"))throw new Error('Surah playback must not imply unverified Warsh recitation compatibility');

// Personal recitation recording: MediaRecorder + local IndexedDB, isolated per riwayah.
for(const feature of ['noor-quran-recordings-v1','function recordingDb()','function recordingKey(row){return state.edition+\':\'+row.surah+\':\'+row.ayah}','function startAyahRecording()','function stopAyahRecording()','function playAyahRecording()','function deleteAyahRecording()','id="quranRecordStart"','id="quranRecordStop"','id="quranRecordPlay"','id="quranRecordDelete"','id="quranOwnRecordingAudio"','getUserMedia({audio:true})','new MediaRecorder(stream','new Blob(chunks'])if(!reader.includes(feature))throw new Error('Missing local recitation recording contract: '+feature);
if(!reader.includes('لا تقيس صحة التجويد أو تطابق النطق آلياً'))throw new Error('Recording UI must not claim automated Tajweed assessment');
if(!css.includes('.quran-recording-panel'))throw new Error('Recording panel styles are missing');
for(const token of ['noor-quran-study-cache-v1','function studyCacheKey(edition,kind,identifier,row)','function readStudyCache(key)','function saveStudyCache(key,value)','function fetchStudyContent(kind,identifier,row,edition)','item.cached=true','نسخة محفوظة على الجهاز — تعمل دون اتصال',"localStorage.setItem('noor_quran_translation_v1'","localStorage.setItem('noor_quran_tafsir_v1'","restoreStudyChoice(translation,'noor_quran_translation_v1'","restoreStudyChoice(tafsir,'noor_quran_tafsir_v1'"])if(!reader.includes(token))throw new Error('Offline tafsir/translation cache contract missing: '+token);

for(const token of ['recordingStarting=false','recordingSaving=true','recordingSaving=false','var chunks=[],edition=state.edition,key=edition+','recorder.mimeType||\'audio/webm\'','if(recordingMedia===recorder)recordingMedia=null','stream.getTracks().forEach(function(t){t.stop()})'])if(!reader.includes(token))throw new Error('Recording race-safety contract missing: '+token);
if(!androidManifest.includes('android.permission.RECORD_AUDIO'))throw new Error('Android manifest must request the microphone permission for Quran recitation');
for(const token of ['override fun onPermissionRequest(request: PermissionRequest)','PermissionRequest.RESOURCE_AUDIO_CAPTURE','pendingWebPermission = request','requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), AUDIO_PERMISSION_REQUEST)','request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))','request.deny()'])if(!nativeActivity.includes(token))throw new Error('Android WebView microphone permission bridge missing: '+token);

// Dar al-Ma'arifah colors only exact, visually verified letter spans; QTE and supplied maps stay independent.
for(const token of [
 "['qte','given','dar'].indexOf(savedPalette)>=0",
 '<option value="dar">دار المعرفة — تلوين مواضع ورش</option>',
 "state.tajweedPalette==='dar'",
 "تُعرض 70 علامة حرفية مثبتة بصرياً فقط",
 "if(v==='dar'&&state.edition!=='warsh')",
 "state.tajweedPalette==='qte'||state.tajweedPalette==='given'"
])if(!reader.includes(token))throw new Error('Missing active Dar al-Ma\'arifah palette contract: '+token);
if(reader.includes('tajweedToggle.disabled=darReference')||reader.includes('مفتاح مرجعي — دون تلوين موضعي'))throw new Error('Dar palette must no longer be disabled as a reference-only key');

const darCatalog=fs.readFileSync('app/src/main/assets/js/dar-almaarifah-warsh-catalog.js','utf8');
if(!reader.includes('darLegendHtml(darCatalog)')||!reader.includes('catalog.rules.map')||!darCatalog.includes('مد البدل')||!darCatalog.includes('wheel28')||!darCatalog.includes('verifiedLetterSpans:70')||!css.includes('#a60b58')||!css.includes('#de0275')||!css.includes('#e68713')||!css.includes('#e0ae0a')||!css.includes('#006990')||!css.includes('#0a9a39')||!css.includes('#9f9f9f'))throw new Error('Dar 28-rule catalogue, verified-span disclosure or publisher colour mapping is missing');
// Teacher/learner assignments are local, schema-validated, and exchanged manually.
for(const token of ['noor_quran_classroom_v1',"schema:'noor.quran.classroom.v1'",'function classroomCreateAssignment()','function classroomImport()','function classroomExport()','function classroomUpdate(id,action)','data-quran-classroom-action="complete"','data-quran-classroom-action="review"','id="quranClassroomMode"','id="quranClassroomCreate"','id="quranClassroomImport"','id="quranClassroomExport"','تم استيراد التكليفات وتحديث التقدم'])if(!reader.includes(token))throw new Error('Teacher/learner Quran assignment contract missing: '+token);
if(!css.includes('.quran-classroom-panel')||!css.includes('.quran-classroom-item'))throw new Error('Teacher/learner assignment styling is missing');
for(const token of ['Object.create(null)','raw.length>200000','payload.assignments.length>500','Number(a.ayah)<=286'])if(!reader.includes(token))throw new Error('Classroom import safety limit missing: '+token);

console.log('Quran reader feature contracts passed');
console.log('QTE and supplied palette source-separation regression tests passed');
console.log('All 33 supplied color definitions and independent light/dark palette tokens passed');

// Audio playback speed is user-selectable, validated, persisted and applied to each queued ayah.
if(!reader.includes("noor_quran_audio_speed_v1"))throw new Error('Audio speed preference must persist');
if(!reader.includes("id=\"quranAudioSpeed\""))throw new Error('Audio speed selector is missing');
if(!reader.includes("audio.playbackRate=Number(host.querySelector('#quranAudioSpeed').value)||1"))throw new Error('Playback speed must apply to each audio row');
if(!reader.includes("[0.75,1,1.25,1.5].indexOf(speed)<0"))throw new Error('Audio speed must reject unsupported values');

if(!reader.includes("format:'noor-quran-backup'"))throw new Error('Quran backup format missing');
if(!reader.includes("function exportQuranBackup()"))throw new Error('Quran backup export missing');
if(!reader.includes("function importQuranBackup(file)"))throw new Error('Quran backup restore missing');
if(!reader.includes('function validateBackupItems(items,limit,restoreBlob)'))throw new Error('Backup records must be validated before restore');
if(!reader.includes('Decode every embedded audio blob before changing any existing data.'))throw new Error('Backup restore must stage audio decoding before changing existing data');
if(!reader.includes('await writeAllStore(REC_DB,REC_STORE,preparedRecordings,false)'))throw new Error('Validated recordings must be committed only after staging');
if(!reader.includes('data.local[keys[i]]'))throw new Error('Backup restore must preserve validated local values without coercion');
if(!reader.includes("url.length>21*1024*1024"))throw new Error('Embedded audio must have a strict per-item size limit');

if(!reader.includes("noor-quran-recordings-v1")||!reader.includes("noor-quran-study-cache-v1"))throw new Error('Quran backup must include recording and study stores');
if(!reader.includes("quranBackupExport")||!reader.includes("quranBackupImport"))throw new Error('Quran backup controls missing');

if(!reader.includes("function downloadSelectedAyahAudio()"))throw new Error('Offline audio download missing');
if(!reader.includes("function getCachedAudio(key)"))throw new Error('Offline audio cache lookup missing');
if(!reader.includes("noor-quran-audio-cache-v1"))throw new Error('Offline audio database missing');
if(!reader.includes("getCachedAudio(audioCacheKey(row,reciter))"))throw new Error('Audio playback must prefer offline cache');
if(!reader.includes("quranDownloadAyahAudio"))throw new Error('Offline audio download control missing');

if(!reader.includes("function quranStatsHtml()"))throw new Error('Quran learning statistics missing');
if(!reader.includes("['s','إحصائياتي']"))throw new Error('Quran statistics tab missing');

// The current Mushaf compositor flows Arabic words naturally and measures against the real viewport.
for(const feature of ['function quranRichWords(','function quranWordWidth(','function renderMushafLines(rows)','function quranContentWidth(','quran-mushaf-flow','quran-mushaf-line','data-layout="continuous"','data-first-word=','data-last-word=','data-page-start=','data-page-end=','data-word-count='])if(!reader.includes(feature))throw new Error('Missing continuous Mushaf composition contract: '+feature);
if(!reader.includes('quranWordWidth(word,ctx)')||!reader.includes('var lineHtml=lines.map(function(parts,index){')||!reader.includes('parts.join(\' \')'))throw new Error('Mushaf must measure words and render each composed line in reading order');
if(!reader.includes('addBlock(\'<span class="quran-surah-heading">')||!reader.includes('addBlock(\'<span class="quran-basmala">')||!reader.includes('if(x.surah!==9)'))throw new Error('Surah headings and basmala must be independent opening blocks');
if(!reader.includes('function fitMushafWordsToPage(container)')||!reader.includes('getBoundingClientRect()')||!reader.includes("flow.setAttribute('data-viewport-overflow'"))throw new Error('Rendered Mushaf words must be fitted against actual WebView geometry');
if(!reader.includes("container.innerHTML='<div class=\"quran-page-head\"")||!reader.includes("container.classList.toggle('quran-opening-page'")||!reader.includes('fitMushafWordsToPage(container);'))throw new Error('Continuous-flow renderer must mount the composed page and run viewport fitting after theme activation');
if(!css.includes('.quran-mushaf-line{display:block')||!css.includes('text-align:right!important')||!css.includes('white-space:nowrap!important')||!css.includes('.quran-mushaf-flow .quran-word'))throw new Error('Mushaf must keep indivisible Arabic words in natural RTL flow');
if(!css.includes('overflow:visible!important')||!css.includes('NOOR 1.4.7 — keep the rendered Arabic word stream inside the real viewport')||!css.includes('.quran-page-text{box-sizing:border-box!important;width:100%!important;min-width:0!important'))throw new Error('Mushaf viewport must preserve Arabic marks and fit the real text box');

console.log('Mushaf continuous-page natural-spacing regression tests passed');

for(const feature of [
 "first.surah===1&&first.ayah===1?'fatihah'",
 "first.surah===2&&first.ayah===1?'baqarah'",
 "quran-opening-page",
 "quran-opening-fatiha",
 "quran-opening-baqarah",
 "data-opening-page",
 "data-page-number"
])if(!reader.includes(feature))throw new Error('Opening Mushaf page mode missing: '+feature);
for(const feature of [
 'id="quranSettingsTabs"',
 'role="tablist"',
 'data-quran-settings-target="quranSettingsDownload"',
 'data-quran-settings-target="quranSettingsRead"',
 'data-quran-settings-target="quranSettingsAppearance"',
 'switchQuranSettingsTab=function(id,notify)',
 "button.addEventListener('click',function(){switchQuranSettingsTab(",
 'quranStudyPanel',
 'quranAudioPanel'
])if(!reader.includes(feature))throw new Error('Mushaf settings navigation missing: '+feature);
for(const feature of [
 '.quran-page.quran-opening-page',
 'align-items:center!important',
 'justify-content:center!important',
 'quran-opening-fatiha',
 'quran-opening-baqarah',
 '.quran-settings-nav',
 '.quran-settings-nav button.is-active',
 '#quranReader .quran-settings-body select'
])if(!css.includes(feature))throw new Error('Opening-page or settings presentation style missing: '+feature);
console.log('Opening pages ornamentation/centering and settings navigation tests passed');

// Regression contracts: preserve the page ornament and make selected-ayah tools directly accessible.
for(const token of [
 'quran-mushaf-flow{',
 'text-align:right!important',
 'quran-ayah-number',
 'quran-page:after',
 'content:"۞"',
 'data-qa="share"',
 'data-qa="study"',
 'data-qa="note"',
 'data-qa="review"'
])if(!css.includes(token)&&!reader.includes(token))throw new Error('Missing continuous Mushaf composition or direct ayah tool: '+token);
if(!reader.includes('else if(a===\'share\'){shareSelectedAyah()}')||!reader.includes("loadStudyEditions()")||!reader.includes("note.focus()"))throw new Error('Selected ayah actions must work directly from the context bar');
 
// Useful navigation patterns from the reviewed reader: complete hizb index and local surah favorites.
const hizbMatch=/var HIZB_STARTS=(\[[\s\S]*?\]);/.exec(reader);
if(!hizbMatch)throw new Error('Quran hizb start index is missing');
const hizbStarts=JSON.parse(hizbMatch[1]);
if(hizbStarts.length!==60||hizbStarts.some(x=>!Array.isArray(x)||x.length!==2||x[0]<1||x[0]>114||x[1]<1))throw new Error('Hizb index must contain 60 valid surah/ayah starting points');
for(const feature of ['function hizbRows()','HIZB_STARTS.map','function togglePinnedSurah(value)','function surahIndexCard(x)','noor_quran_pinned_surahs_v1','data-pin-surah','sheetTab.index===\'h\'','sheetTab.index===\'p\''])if(!reader.includes(feature))throw new Error('Missing Quran index/favorite feature: '+feature);
for(const feature of ['.qs-surah-grid','.qs-index-row','.qs-pin.is-pinned'])if(!css.includes(feature))throw new Error('Missing Quran index/favorite styling: '+feature);
console.log('Quran hizb index and pinned-surah navigation tests passed');


// Quran settings must switch actual tab panels, not merely scroll to anchors.
for(const feature of [
 'id="quranSettingsTabs"',
 'role="tablist"',
 'aria-controls="quranSettingsMemorization"',
 'function makeQuranSettingsPanel(',
 'function moveQuranSetting(',
 "switchQuranSettingsTab=function(id,notify)",
 "button.addEventListener('click',function(){switchQuranSettingsTab(",
 "quranSettingsDownload.hidden=!isDownload",
 "quranSettingsReadTools.hidden=isDownload",
 "quranSettingsPanels[key].hidden=key!==id",
 "button.setAttribute('aria-selected',active?'true':'false')",
 "button.disabled=false",
 "quranSettingsTab-quranSettingsRead",
 "quranSettingsTab-quranSettingsAppearance",
 "quranSettingsTab-quranTajweedSettings",
 "quranSettingsTab-quranStudySettings",
 "quranSettingsTab-quranAudioSettings",
 "quranSettingsTab-quranSettingsMemorization"
])if(!reader.includes(feature))throw new Error('Functional Quran settings tab contract missing: '+feature);
if(reader.includes("body.scrollTop=Math.max(0,top)"))throw new Error('Scroll-only Quran settings navigation returned');
for(const feature of [
 '.quran-settings-nav button[aria-selected="true"]',
 '.quran-settings-panel[hidden]',
 '.quran-settings-panels #quranReadTools[hidden]',
 '.quran-settings-panel-heading',
 '.quran-settings-panel select',
 '.quran-settings-panel .quran-tool-actions'
])if(!css.includes(feature))throw new Error('Quran settings tab presentation missing: '+feature);
console.log('Quran settings functional tabs and mobile panel contracts passed');

// 1.4.9 reader polish: enforce line-grid precedence, opening-page frame and usable toolbar state.
for(const feature of [
 "grid-template-rows:repeat(15,minmax(1.55em,auto))!important",
 "display:grid!important",
 ".quran-page:not(.quran-opening-page):after",
 ".quran-page.quran-opening-page:after",
 ".quran-bottom-bar>button:disabled",
 ".quran-settings-nav button[aria-selected=\"true\"]"
])if(!css.includes(feature))throw new Error('Missing reader visual refinement: '+feature);
for(const feature of [
 "var barPrev=host.querySelector('#quranBarPrev')",
 "barPrev.disabled=state.page<=1",
 "barNext.disabled=state.page>=totalPages()",
 "setAttribute('aria-disabled'"
])if(!reader.includes(feature))throw new Error('Bottom navigation state contract missing: '+feature);
console.log('1.4.9 Mushaf decoration, line-grid precedence and toolbar-state contracts passed');
for(const feature of ["'classic'","quran-theme-classic","مصحف كلاسيكي مزخرف"])if(!reader.includes(feature)&&!css.includes(feature))throw new Error('Classic Mushaf theme missing: '+feature);
console.log('Classic illuminated-paper theme contract passed');



// Responsiveness: reuse rendered page markup during adjacent-page navigation and cap synchronous layout probes.
for(const feature of [
 'pageRenderCache=new Map()',
 'var cacheKey=[state.edition,state.page,state.fontSize,state.fontReady?1:0,state.fontMode,state.tajweedEnabled?1:0,state.tajweedPalette,state.layoutMode,cacheWidth,rows.length].join(\'|\')',
 'pageRenderCache.get(cacheKey)',
 'pageRenderCache.set(cacheKey,text)',
 'pageRenderCache.size>24',
 'for(var pass=0;pass<10;pass++)'
])if(!reader.includes(feature))throw new Error('Mushaf responsiveness optimization missing: '+feature);
console.log('Mushaf page-render cache and bounded layout measurement tests passed');

// Two-finger pinch zoom must update and persist the Mushaf font size without triggering page swipes.
for(const feature of [
 'function touchDistance(touches)',
 'touches.length===2',
 "addEventListener('touchmove'",
 'e.preventDefault()',
 'pinchBaseFont*ratio',
 'Math.max(18,Math.min(42',
 'saveQuranFontSize()',
 "localStorage.setItem('noor_quran_font_size_v1'",
 "addEventListener('touchcancel'",
 'if(!pinchStart||!pinchChanged)return',
 'var previewSize=pinchLastFont',
 "pageText.style.fontSize=previewSize+'px'",
 "flow.style.setProperty('font-size',previewSize+'px','important')",
 'if(pinchStart&&(!e.touches||e.touches.length<2))'
])if(!reader.includes(feature))throw new Error('Two-finger Mushaf zoom behavior missing: '+feature);
console.log('Two-finger pinch zoom, persistence and swipe separation tests passed');


// Selectable Mushaf design gallery: independent, persistent visual options.
for (const feature of [
  'noor_quran_design_options_v1',
  'quran-design-options',
  'data-design-option="frame"',
  'data-design-option="opening"',
  'data-design-option="surahBanner"',
  'data-design-option="paperTexture"',
  'data-design-option="pageMeta"',
  'quran-design-reset',
  'applyDesignOptions()',
  "host.classList.toggle('quran-design-'+k",
  'designOptionDefaults={frame:true,opening:true,surahBanner:true,paperTexture:true,pageMeta:true}'
]) if (!reader.includes(feature)) throw new Error('Selectable Mushaf design option missing: '+feature);
console.log('Selectable Mushaf design gallery and persistence contracts passed');

// Current full-screen reader bars: status-area metadata, visible Tajweed palette and quick actions.
for(const feature of [
 'quranTopSurah','quranTopMeta','quranTopProgress','quranPhoneTajweed',
 'quranBarAutoScroll','quranBarTafsir','ألوان التجويد الأساسية',
 'الحزب ','النصف الثاني','علامة محفوظة','tajweedLegendHtml()'
])if(!reader.includes(feature))throw new Error('Missing full-screen Mushaf bar feature: '+feature);
for(const feature of [
 '.quran-top-meta','.quran-top-progress','.quran-phone-tajweed',
 'quran-tajweed-legend-item','quran-tajweed-swatch'
])if(!css.includes(feature))throw new Error('Missing Mushaf bar styling: '+feature);
if(!reader.includes("host.querySelector('#quranBarAutoScroll').onclick")||!reader.includes("host.querySelector('#quranBarTafsir').onclick"))throw new Error('Quick toolbar actions are not wired');
console.log('Full-screen Mushaf status metadata, Tajweed palette and quick toolbar contracts passed');


// Printed Mushaf lines plus two flexible layouts remain selectable.
for (const feature of [
  "noor_quran_layout_mode_v1",
  "initialLayoutMode=readSetting('noor_quran_layout_mode_v1','printed',['printed','optimized','current'])",
  "layoutMode:initialLayoutMode",
  "function flush(){",
  "state.layoutMode!=='optimized'",
  "state.layoutMode==='printed'",
  "function partitionMushafWordsByLines(",
  "function renderPrintedMushafLines(rows)",
  "data-layout-mode=\"'+esc(state.layoutMode)+'\"",
  "layoutModeSelect.addEventListener('change'",
  "pageRenderCache.clear()"
]) if (!reader.includes(feature)) throw new Error('Mushaf layout mode contract missing: '+feature);
for (const feature of [
  'quran-layout-mode-control',
  'data-layout-mode="optimized"',
  'data-layout-mode="current"',
  '.quran-mushaf-lines{'
]) if (!css.includes(feature)) throw new Error('Mushaf layout mode style missing: '+feature);
console.log('Mushaf printed/optimized/current layout mode persistence and cache invalidation contracts passed');

// A completed edition is an open action, not a misleading second download button.
if(!reader.includes("button.dataset.downloaded=ok?'true':'false'")||!reader.includes("button.textContent=ok?'فتح المصحف':exists?'إعادة التنزيل':'تحميل'"))throw new Error('Downloaded, incomplete and absent Quran editions must expose distinct open/retry/download actions');
if(!reader.includes("if(b.dataset.downloaded==='true')openEdition(b.dataset.download);else download(b.dataset.download)"))throw new Error('Downloaded edition button must open the stored edition instead of downloading it again');
console.log('Downloaded-edition open-state regression tests passed');
if(!reader.includes("function removeEditionData(key)")||!reader.includes("async function removeEdition(e)"))throw new Error('Quran edition removal must delete only the selected IndexedDB record');
if(!reader.includes("host.querySelectorAll('[data-delete]')")||!reader.includes("removeEdition(b.dataset.delete)"))throw new Error('Each downloaded edition must expose a working delete action');
if(!reader.includes("if(state.edition===e&&state.rows.length){toast('افتحي الرواية الأخرى قبل حذف هذه النسخة');return}"))throw new Error('The active Quran edition must be protected from accidental deletion');
if(!reader.includes("data-delete=\"'+e+'\" hidden"))throw new Error('Delete action must remain hidden until the edition is confirmed downloaded');
console.log('Per-edition Quran deletion safety tests passed');
if(!reader.includes("active=active.filter(isHafsRuleOn)")||!reader.includes("hafsRuleSwitches[hafs.dataset.hafsToggle]"))throw new Error('Hafs rule toggles must filter rendered engine marks and persist each rule independently');
if(!reader.includes("if(previousEdition&&previousEdition!==e){status(previousEdition);state.rows=[];")||!reader.includes("renderReader();status(e);"))throw new Error('Active edition delete action must refresh both prior and newly opened edition states');
if(!reader.includes("else if(data.type==='removed')"))throw new Error('Downloaded-edition deletion state must synchronize to other reader windows');
console.log('Hafs independent-rule and cross-window edition-state tests passed');
if(!reader.includes('wordWidthCache=new Map()')||!reader.includes("key=ctx.font+'|'+(state.fontReady?'ready':'fallback')+'|'+plain+'|'+(isNumber?'number':'word'),cached=wordWidthCache.get(key)")||!reader.includes('wordWidthCache.size>12000'))throw new Error('Quran page layout must cache word measurements with a bounded memory limit');
console.log('Quran word-measurement cache performance contract passed');
if(!polish.includes('#quran.view.active{animation:none}')||!polish.includes('#quranReader .quran-bottom-bar{backdrop-filter:none;-webkit-backdrop-filter:none}'))throw new Error('Mushaf navigation must avoid unnecessary fade and fixed-bar blur');
const suppliedPalette={
 maddNatural:['#e0a800','#ffd23f'],maddNaturalMiniature:['#a07c00','#b5a642'],madd_leen:['#f28c1c','#ffa24a'],maddSukoon:['#d4500c','#ff7a3d'],maddSeparated:['#f0455f','#ff7388'],maddConnected:['#e5198a','#ff5cb3'],silah_meem:['#bf3fc4','#e080ea'],maddNecessary:['#8e0f4d','#d63a86'],idghamGhunnah:['#0b9f55','#34d98a'],generalGhunnah:['#55b82a','#8fe05a'],ikhfaaLight:['#12a69a','#4fe0d0'],ikhfaaHeavy:['#0b6b3f','#2fa86a'],iqlaab:['#b7c92a','#dcec5e'],tafkhim:['#0b6aa2','#4aa8e8'],lam_mughallazah:['#3b4fc9','#8da0ff'],qalqalah:['#19b0f0','#7fd8ff'],khilaf_harf:['#8e3fc7','#c49cf5'],taqlil:['#8a3f26','#d99a7a'],lamShamsiyah:['#a3a8b3','#8c93a6'],alifTafriq:['#b8a99a','#b3a592'],idghamBilaGhunnah:['#7d8494','#6f778c'],idgham:['#7d8494','#6f778c'],idghamMutajanisayn:['#8fa3ad','#7fa0ad'],idghamMutaqaribayn:['#b0a3c0','#a79bc2'],hamzatWasl:['#c4c8d0','#5f6680'],raa_muraqqaqah:['#000000','#ffffff'],izhar:['#0d2a73','#9ec5ff'],maddIwad:['#5a2a0a','#ffd9b3'],madd_badal:['#3a0f5c','#e3c7ff'],idghamMutamathilayn:['#0b4a3a','#b8f0d8']
};
for(const [rule,pair] of Object.entries(suppliedPalette)){
 const light='#quranReader.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-'+rule+'{color:'+pair[0]+'!important;-webkit-text-fill-color:'+pair[0]+'!important}';
 const dark='#quranReader.quran-dark.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-'+rule+'{color:'+pair[1]+'!important;-webkit-text-fill-color:'+pair[1]+'!important}';
 const night='#quranReader.quran-theme-night.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-'+rule+'{color:'+pair[1]+'!important;-webkit-text-fill-color:'+pair[1]+'!important}';
 assert.ok(polish.includes(light),'Provided-file light color mismatch for '+rule);
 assert.ok(polish.includes(dark),'Provided-file dark color mismatch for '+rule);
 assert.ok(polish.includes(night),'Provided-file night-theme color mismatch for '+rule);
 assert.ok(polish.includes('--k-'+rule+':'+pair[0]+';'),'Provided-file legend swatch variable mismatch for '+rule);
 assert.ok(polish.includes('--k-'+rule+':'+pair[1]+';'),'Provided-file dark legend swatch variable mismatch for '+rule);
}
assert.ok(reader.includes('المعطى — ألوان الملف المرفق')&&reader.includes('الاختلاف هنا في لوحة الألوان لا في مصدر الأحكام'),'Provided preset must be described honestly as the supplied color palette over QTE annotations');
assert.ok(givenWarsh.includes('locations/rules match QTE')&&givenWarsh.includes('30 light/dark color tokens'),'Provided annotation provenance and separate color palette must remain explicit');
for(const alias of ['--k-lamShamsiyah:#a3a8b3;','--k-droppedLetter:#b8a99a;','--k-hamzatWaslSilent:#c4c8d0;'])assert.ok(polish.includes(alias),'Missing supplied-file compatibility alias '+alias);


// A downloaded edition must cover every printed page; partial page indexes must never masquerade as a valid download.
if(!reader.includes('var pages=Object.create(null),seenAyat=Object.create(null),validRows=0;')||!reader.includes('Object.keys(pages).length===604')||!reader.includes('pageEnd=Number(row&&row.pageEnd)||(Number(row&&row.lineEnd)<Number(row&&row.lineStart)?page+1:page)'))throw new Error('Downloaded Mushaf validation must reject missing/invalid page and ayah coverage while inferring legacy page ranges');
if(!reader.includes('لا توجد آيات مسجلة لهذه الصفحة في بيانات الرواية المحمّلة'))throw new Error('An empty page must display a recovery message instead of silently leaving a blank Mushaf');
if(!reader.includes("Object.keys(index).forEach(function(page){index[page].sort(function(a,b){return (Number(a.surah)-Number(b.surah))||(Number(a.ayah)-Number(b.ayah))})})"))throw new Error('Mushaf page rows must be sorted by canonical surah and ayah order before rendering');
console.log('Mushaf full-page coverage and empty-page recovery contracts passed');


 // Execute the real edition validator with representative full and damaged editions.
 const validatorStart=reader.indexOf('function hasValidEditionData(e,x)');
  const validatorEnd=reader.indexOf('\n function isDownloaded(e)',validatorStart);
 if(validatorStart<0||validatorEnd<0)throw new Error('Cannot isolate the real Mushaf edition validator for behavior tests');
 const validatorSource=reader.slice(validatorStart,validatorEnd).trim();
 const validateEdition=Function('editions','return '+validatorSource)({hafs:{expected:6214},warsh:{expected:6214}});
 const validRows=Array.from({length:6214},(_,i)=>({text:'آية',page:(i%604)+1,pageEnd:(i%604)+1,lineStart:1,lineEnd:1,surah:Math.floor(i/55)+1,ayah:(i%55)+1}));
 const validEdition={rows:validRows,font:new Uint8Array(12000)};
 if(!validateEdition('warsh',validEdition))throw new Error('A complete 604-page Warsh edition must pass validation');
 const crossPageRows=validRows.map((row,i)=>i===100?Object.assign({},row,{page:101,pageEnd:102,lineStart:14,lineEnd:1}):row);
if(!validateEdition('warsh',{rows:crossPageRows,font:new Uint8Array(12000)}))throw new Error('A valid verse spanning printed pages must count both pages');
const legacyCrossPageRows=crossPageRows.map((row,i)=>{if(i!==100)return row;var copy=Object.assign({},row);delete copy.pageEnd;return copy});
if(!validateEdition('warsh',{rows:legacyCrossPageRows,font:new Uint8Array(12000)}))throw new Error('Legacy downloaded Warsh metadata must infer page breaks from descending line spans');
const invalidLineRows=validRows.map((row,i)=>i===100?Object.assign({},row,{lineStart:0,lineEnd:1}):row);
if(validateEdition('warsh',{rows:invalidLineRows,font:new Uint8Array(12000)}))throw new Error('An edition with invalid printed line bounds must be rejected');
 const missingPageRows=validRows.map(row=>Object.assign({},row,{page:row.page===604?603:row.page,pageEnd:row.pageEnd===604?603:row.pageEnd}));
 if(validateEdition('warsh',{rows:missingPageRows,font:new Uint8Array(12000)}))throw new Error('An edition missing page 604 must be rejected');
 const invalidAyahRows=validRows.map((row,i)=>i===20?Object.assign({},row,{text:''}):row);
 if(validateEdition('warsh',{rows:invalidAyahRows,font:new Uint8Array(12000)}))throw new Error('An edition containing an empty ayah must be rejected');
 if(validateEdition('warsh',{rows:validRows,font:new Uint8Array(100)}))throw new Error('An incomplete font must be rejected');
 console.log('Mushaf validator behavior tests passed for full, missing-page, empty-ayah and truncated-font editions');

const pageIndexStart=reader.indexOf('function buildPageRowsIndex(){'),pageIndexEnd=reader.indexOf('function saved(){',pageIndexStart);
if(pageIndexStart<0||pageIndexEnd<0)throw new Error('Cannot isolate the Mushaf page-fragment index builder');
const pageIndexBuilder=Function('state','pageRenderCache','var pageRowsIndex={};'+reader.slice(pageIndexStart,pageIndexEnd)+'buildPageRowsIndex();return pageRowsIndex;');
const crossingRow={surah:2,ayah:44,page:85,pageEnd:86,lineStart:14,lineEnd:1,text:'نص آية ممتدة'};
const pageFragments=pageIndexBuilder({rows:[crossingRow]},{clear:function(){}});
if(!pageFragments[85]||!pageFragments[86])throw new Error('A cross-page ayah must be indexed on both printed pages');
if(pageFragments[85][0].lineStart!==14||pageFragments[85][0].lineEnd!==15||pageFragments[85][0]._sourceLineOffset!==0)throw new Error('The first page fragment must occupy its remaining printed lines');
if(pageFragments[86][0].lineStart!==1||pageFragments[86][0].lineEnd!==1||pageFragments[86][0]._sourceLineOffset!==2)throw new Error('The continuation fragment must begin at line one on the next page');
const partitionStart=reader.indexOf('function partitionMushafWordsByLines('),partitionEnd=reader.indexOf('function renderPrintedMushafLines(',partitionStart);
if(partitionStart<0||partitionEnd<0)throw new Error('Printed-line word partitioner is missing');
const partitionWords=Function('quranWordWidth','return ('+reader.slice(partitionStart,partitionEnd).trim()+')')(function(word){return String(word).length});
const words=['one','two','three','four','five','six'];
const groups=partitionWords(words,3,{measureText:function(){return {width:1}}},20,0);
if(groups.length!==3||groups.flat().join('|')!==words.join('|'))throw new Error('Printed-line partition must preserve every Quran word exactly once and in source order');
console.log('Mushaf cross-page fragment indexing and printed-line word partition behavior passed');



// Renderer failures and empty markup must become visible recovery states, not silent blank pages.
if(!reader.includes("if(typeof text!=='string'||!text.trim())throw new Error('empty page markup')")||!reader.includes('NOOR Quran page render failed')||!reader.includes('تعذر تجهيز محتوى هذه الصفحة للعرض'))throw new Error('Mushaf renderer must catch failures and expose a visible recovery message');
console.log('Mushaf renderer exception recovery contract passed');

if(!reader.includes("empty.style.display='block'")||!reader.includes("container.style.display='block';container.innerHTML='<div class=\"quran-empty\">تعذر تجهيز محتوى هذه الصفحة"))throw new Error('Mushaf recovery messages must force the page container visible');
console.log('Mushaf recovery visibility contract passed');


// A missing/corrupt edition must explicitly reveal its recovery message even if the page was hidden before opening it.
if(!reader.includes("if(emptyPage){emptyPage.style.display='block';emptyPage.innerHTML='<div class=\"quran-empty\">'"))throw new Error('openEdition invalid-data recovery must force quranPage visible');
console.log('Mushaf unavailable-edition visibility contract passed');


// Asynchronous edition/font loads must not let an older request overwrite the latest selected Mushaf.
if(!reader.includes('var editionOpenRequest=0;')||!reader.includes('var requestId=++editionOpenRequest,previousEdition=state.edition;'))throw new Error('Mushaf edition switching must sequence asynchronous requests');
if(!reader.includes('if(requestId!==editionOpenRequest||state.edition!==e)return;'))throw new Error('A stale Mushaf edition request must stop after each asynchronous boundary');
const rowsReady=reader.indexOf('var editionRows=savedEdition.rows;state.rows=editionRows;buildPageRowsIndex();');
const fallbackRender=reader.indexOf('renderReader();status(e);',rowsReady);
const fontWait=reader.indexOf('var fontReady=await loadFont(e,savedEdition.font);',rowsReady);
if(rowsReady<0||fallbackRender<rowsReady||fontWait<fallbackRender)throw new Error('Verified Mushaf text must render with the system-font fallback before waiting for the embedded font');
if(!reader.includes('if(fontReady){state.fontReady=true;pageRenderCache.clear();renderReader();}'))throw new Error('The embedded Mushaf font must upgrade the already visible page when it finishes loading');
if(!reader.includes('Promise.race([loading,new Promise(function(resolve){timer=setTimeout(function(){resolve(null)},8000)})])')||!reader.includes('if(!loaded)return false;document.fonts.add(loaded);return true'))throw new Error('Mushaf font loading must time out safely and retain the already rendered system-font page');
if(!reader.includes('if(requestId!==editionOpenRequest||state.edition!==e)return;'))throw new Error('A stale font request must not overwrite the latest selected Mushaf edition');
console.log('Mushaf rapid-edition-switch race contract passed');


// Never persist an incomplete or malformed Mushaf payload as a successful download.
if(!reader.includes("if(!hasValidEditionData(e,{rows:normalized,font:font}))throw new Error('بيانات الرواية لا تغطي صفحات المصحف الـ604 كاملة أو تحتوي سجلات غير صالحة؛ لم تُحفظ النسخة')"))throw new Error('Mushaf downloads must pass the shared full-edition validator before IndexedDB persistence');
console.log('Mushaf pre-persistence download validation contract passed');


// Duplicate surah/ayah rows must not make a damaged download look complete.
if(!reader.includes("var ayahKey=surah+':'+ayah;if(seenAyat[ayahKey])return false;seenAyat[ayahKey]=true")||!reader.includes('return validRows===editions[e].expected&&Object.keys(seenAyat).length===editions[e].expected&&Object.keys(pages).length===604'))throw new Error('Mushaf validation must reject duplicate ayah records and enforce exact row counts');
console.log('Mushaf duplicate-ayah validation contract passed');


// Switching editions must not leave the previous edition's content visible under the new label.
if(!reader.includes("if(previousEdition&&previousEdition!==e){status(previousEdition);state.rows=[];pageRowsIndex=Object.create(null);pageRenderCache.clear();state.fontReady=false;state.page=1;state.selectedAyah=null;var switchingPage=host.querySelector('#quranPage');if(switchingPage){switchingPage.style.display='block';switchingPage.innerHTML='<div class=\"quran-empty\">جارٍ فتح رواية '"))throw new Error('Mushaf edition changes must clear stale rows and show a loading state');
console.log('Mushaf edition-switch loading state contract passed');


// A corrupt saved edition must remain deletable so the user can recover without clearing app data.
if(!reader.includes("get(e).then(function(savedEdition){var ok=hasValidEditionData(e,savedEdition),exists=!!savedEdition"))throw new Error('Edition status must distinguish absent data from a corrupt saved record');
if(!reader.includes('remove.hidden=!exists;remove.disabled=exists&&state.edition===e&&state.rows.length>0'))throw new Error('The delete action must stay available for corrupt inactive/empty editions');
if(!reader.includes("exists?'نسخة ناقصة — احذفيها':'غير محمّل'"))throw new Error('The user must be told when a saved Quran edition is incomplete');
console.log('Mushaf corrupt-edition deletion recovery contract passed');

if(!reader.includes("button.textContent=ok?'فتح المصحف':exists?'إعادة التنزيل':'تحميل'"))throw new Error('An incomplete saved edition must offer an explicit redownload action');

// The viewport fitter must be executed for each freshly rendered Mushaf page, not merely defined.
const fitCall=reader.indexOf('fitMushafWordsToPage(container);');
const pageMarkup=reader.indexOf('var openingPage=first.surah===1&&first.ayah===1');
const themeApply=reader.indexOf('applyPageTheme();',pageMarkup);
if(pageMarkup<0||themeApply<0||fitCall<=pageMarkup||fitCall<=themeApply)throw new Error('Mushaf viewport fitting must run after page markup is inserted and page theme is applied');
if(!reader.includes("flow.setAttribute('data-viewport-fit-scale',(size/initial).toFixed(3))")||!reader.includes("flow.setAttribute('data-viewport-overflow',overflow?'true':'false')"))throw new Error('Mushaf viewport fitting must expose scale and remaining-overflow diagnostics');
console.log('Mushaf viewport word-fit invocation and diagnostics contracts passed');

// Avoid browser/WebView full justification on each single-block Quran line;
// it stretches the only line and creates unnatural gaps between words.
if(!css.includes('#quranReader .quran-mushaf-line:not(.quran-mushaf-special)')||!css.includes('text-align-last:right!important')||!css.includes('word-spacing:normal!important'))throw new Error('Mushaf lines must preserve natural RTL word spacing instead of stretching every line');
console.log('Mushaf natural word-spacing contract passed');

// Quran reader regex literals must use single escapes; doubled escapes match backslashes instead of whitespace/digits.
if(!reader.includes(String.raw`x.text.replace(/[\u00a0\s]*[٠-٩۰-۹0-9]+$/u`))throw new Error('Mushaf verse cleanup must remove whitespace and the trailing ayah number');
if(!reader.includes(String.raw`String(t||'').replace(/[\s\u00a0]*[٠-٩۰-۹0-9]+$/u`))throw new Error('Quran index text normalization must remove the ayah number');
if(!reader.includes(String.raw`.replace(/^\s*سورة\s*/`))throw new Error('Surah headings must remove the Arabic surah prefix using real whitespace');
if(!reader.includes(String.raw`ref=/^(\d{1,3})\s*[:：،\-\/. ]\s*(\d{1,3})$/`))throw new Error('Quran reference search must parse surah:ayah input using digit and whitespace classes');
const quranRef='2:255'.match(/^(\d{1,3})\s*[:：،\-\/. ]\s*(\d{1,3})$/);
if(!quranRef||quranRef[1]!=='2'||quranRef[2]!=='255')throw new Error('Quran reference parser must resolve 2:255');
if('  سورة البقرة'.replace(/^\s*سورة\s*/,'')!=='البقرة')throw new Error('Surah title cleanup must trim the prefix and spaces');
if('الْحَمْدُ لِلَّهِ ١'.replace(/[\s\u00a0]*[٠-٩۰-۹0-9]+$/u,'')!=='الْحَمْدُ لِلَّهِ')throw new Error('Ayah text cleanup must remove Arabic trailing verse numbers');
console.log('Mushaf regex escaping and Quran reference search contracts passed');

// Page ranges and printed line spans must survive normalization and split a cross-page Warsh ayah into ordered fragments.
if(!reader.includes(String.raw`pageMatch=String(x.page||'1').match(/^(\d+)(?:-(\d+))?$/)`))throw new Error('Quran page-range metadata must parse start and end pages');
if(!reader.includes("pageEnd:pageEnd"))throw new Error('Normalized Quran rows must retain their final page');
if(!reader.includes("_sourceLineCount:total")||!reader.includes("_sourceLineOffset:offset")||!reader.includes("_pageSegment:segment"))throw new Error('Ayat crossing a printed page boundary must split their source line range across page fragments');
if(!reader.includes("state.layoutMode==='printed'?rows:rows.filter(function(row){return row._pageSegment!=='end'})"))throw new Error('Non-printed layouts must not duplicate the continuation fragment of a cross-page ayah');
if(!reader.includes("Number(x.pageEnd)||(Number(x.lineEnd)<Number(x.lineStart)?Number(x.page)+1:Number(x.page)||1)"))throw new Error('The last printed page of a cross-page ayah must be included in page navigation');
console.log('Printed-line page-range and cross-page Warsh continuation contracts passed');
