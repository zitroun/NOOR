'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const reader = fs.readFileSync('app/src/main/assets/js/quran-reader.js', 'utf8');
const css = fs.readFileSync('app/src/main/assets/app.css', 'utf8');
for (const token of [
  "var initialFontMode=readSetting('noor_quran_font_mode_v1','mushaf',['mushaf','system'])",
  "fontMode:initialFontMode",
  "function quranFontFamily()",
  "if(state.fontMode==='system')return 'sans-serif'",
  "var fontModeSelect=host.querySelector('#quranFontMode')",
  "localStorage.setItem('noor_quran_font_mode_v1',mode)",
  'id="quranFontMode"',
  'خط الجهاز الواضح',
  'state.fontMode,state.tajweedEnabled',
  'var quranAudio=null,audioRepeatRemaining=1,audioSurahRepeatRemaining=1,audioQueue=[]',
  'id=\"quranSurahRepeat\"',
  'audioSurahRepeatRemaining=Number(host.querySelector(\'#quranSurahRepeat\').value)||1',
  'audioSurahRepeatRemaining>1',
  'تكرار المقطع حتى نهاية السورة',
  "function startQuranAutoScroll()",
  "function autoScrollTick(now)",
  "if(state.page<totalPages()){state.page++;renderReader()}",
  "var sleepSelect=host.querySelector('#quranSleepTimer');if(sleepSelect)sleepSelect.value=String(minutes)",
  "navigator.wakeLock.request('screen')",
  'id="quranAutoScrollSpeed"',
  'id="quranAutoScrollToggle"',
  'function setQuranSleepTimer(minutes)',
  'id="quranSleepTimer"',
  'انتهى مؤقت النوم، وأُوقفت التلاوة',
  "function clearQuranAudioHighlight()",
  "function highlightQuranAudioAyah(row)",
  "host.querySelectorAll('.quran-audio-current')",
  "var targetPage=Number(row.page)||state.page",
  "if(targetPage!==state.page){state.page=targetPage;renderReader()}",
  "word.classList.add('quran-audio-current')",
  "highlightQuranAudioAyah(row);setQuranMediaSession(row,reciter)",
  "clearQuranAudioHighlight();clearQuranSleepTimer(false);toast('تم إيقاف التلاوة')"
]) assert.ok(reader.includes(token), 'Missing Quran enhancement contract: '+token);
for (const token of ['<span aria-hidden="true">⬇</span> الروايات','<span aria-hidden="true">📖</span> القراءة','<span aria-hidden="true">🎨</span> المظهر','<span aria-hidden="true">📚</span> التفسير','<span aria-hidden="true">🔊</span> الصوت','<span aria-hidden="true">🔖</span> الحفظ والبيانات']) assert.ok(reader.includes(token), 'Quran settings navigation must retain its compact visual tab labels: '+token);
assert.ok(css.includes('.quran-word.quran-audio-current'));
assert.ok(css.includes('.quran-theme-night .quran-page-text .quran-word.quran-audio-current'));
assert.ok(css.includes('.quran-auto-scroll'));
assert.ok(css.includes('.quran-sleep-timer'));
// Viewport fitting must cover special headings and allow enough bounded passes on narrow Android WebViews.
assert.ok(reader.includes("querySelectorAll('.quran-word, .quran-surah-heading, .quran-basmala')"), 'Viewport fitting must include all visible Mushaf text blocks.');
assert.ok(reader.includes('for(var pass=0;pass<10;pass++)'), 'Viewport fitting must have enough bounded passes for small screens.');
assert.ok(reader.includes("data-viewport-fit-passes"), 'Viewport fitting diagnostics must expose the number of fitting passes.');
for (const token of ['function partitionMushafWordsByLines(','function renderPrintedMushafLines(rows)','function renderMushafLines(rows)','function quranContentWidth(page,reading)','data-first-word=','data-last-word=','data-layout="continuous"','data-layout="printed-lines"']) assert.ok(reader.includes(token), 'Mushaf compositor contract changed: '+token);
for (const token of [
  'function tajweedWordLetters(word)',
  'function tajweedRulesOnElement(el)',
  'function tajweedRuleInfo(rule)',
  'var tajweedRuleExplanations=',
  'qab-letter-rule',
  'qab-word-colored',
  'qab-rule-explanation',
  'data-tajweed-rule'
]) assert.ok(reader.includes(token), 'Missing per-letter Tajweed inspector feature: '+token);
for (const token of ['.qab-letters{','.qab-letter{','.qab-letter-rule{','.qab-rule-explanation{']) assert.ok(css.includes(token), 'Missing per-letter Tajweed inspector style: '+token);
// Android 8.1 commonly ships an older Chromium WebView; optional chaining is a parse-time
// syntax error there and prevents the entire Quran reader script from loading.
assert.ok(!reader.includes('?.'), 'Quran reader must not use optional chaining unsupported by Android 8.1 WebView.');
assert.ok(reader.includes("var probeText=probe.textContent||'',probeWords=probeText.match(/\\S+/g);if(probeWords)probeWords.forEach("),
  'Mushaf metadata word scanning must use syntax supported by Android 8.1 WebView.');
new Function(reader); // Parse the complete reader script in the Node test runtime.
console.log('Quran reader enhancements passed: accessible font option, audio ayah follow and layout regression guard.');


// Pinch zoom previews by changing existing styles; full page reflow happens only at gesture end.
const pinchStart = reader.indexOf("quranPageGesture.addEventListener('touchmove'");
const pinchEnd = reader.indexOf("quranPageGesture.addEventListener('touchend'", pinchStart);
const pinchBlock = reader.slice(pinchStart, pinchEnd);
assert.ok(pinchBlock.includes("var previewSize=pinchLastFont"), 'The scheduled preview must use the latest pinch size.');
assert.ok(pinchBlock.includes("pageText.style.fontSize=previewSize+'px'"), 'Pinch preview must update the existing page text.');
assert.ok(pinchBlock.includes("flow.style.setProperty('font-size',previewSize+'px','important')"), 'Pinch preview must update existing line flow.');
assert.ok(!pinchBlock.includes('renderReader()'), 'Pinch movement must not rebuild the complete page DOM.');
assert.ok(reader.includes("if(pinchChanged||state.fontSize!==pinchBaseFont){pinchChanged=false;saveQuranFontSize();renderReader()}"), 'A final persisted refit must happen when the gesture ends.');
