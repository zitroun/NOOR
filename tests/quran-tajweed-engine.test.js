const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = 'app/src/main/';
const engineSource = fs.readFileSync(root + 'assets/js/quran-tajweed-engine.js', 'utf8');
assert(!/^\\s*export\\s/m.test(engineSource), 'Tajweed engine must be a browser script, not an ES module');
global.window = {};
require('../app/src/main/assets/js/quran-tajweed-engine.js');
assert(global.window.NOOR_TAJWEED_ENGINE, 'Tajweed engine global is missing');
const sample = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
const spans = global.window.NOOR_TAJWEED_ENGINE.tajweedSpans(sample, { surahId: 1, ayahId: 1 });
assert(spans.length > 0, 'The engine should color real tajweed spans in Al-Fatihah');
for (const span of spans) {
  assert(span.start >= 0 && span.end > span.start && span.end <= sample.length, 'Tajweed span is out of bounds');
  assert.equal(sample.slice(span.start, span.end), span.text, 'Tajweed offsets must preserve exact Arabic source text');
}
const reader = fs.readFileSync(root + 'assets/js/quran-reader.js', 'utf8');
const html = fs.readFileSync(root + 'assets/index.html', 'utf8');
const css = fs.readFileSync(root + 'assets/app.css', 'utf8');
assert(reader.includes('renderTajweedText(pure,x.surah,x.ayah)') && reader.includes('renderMushafLines(rows)'), 'Both riwayat must use the shared tajweed renderer inside the line-oriented page renderer');
assert(reader.includes("state.edition==='hafs'||(state.edition==='warsh'&&state.tajweedPalette==='given')"), 'The supplied Warsh palette must include the shared tajweed-engine spans just like its HTML reference, while QTE remains isolated');
assert(reader.includes('initialWarshQte=true') && reader.includes("noor_quran_warsh_qte_v1')!=='0'"), 'Warsh QTE annotations must be enabled by default and remain user-toggleable');
assert(reader.includes("state.tajweedPalette==='qte'||state.tajweedPalette==='given'||state.tajweedPalette==='dar'") && reader.includes('applyWarshAnnotationMap(text,surah,ayah,marks);'), 'QTE and supplied palettes must render their pinned Warsh letter annotations');
assert(reader.includes("state.edition==='warsh'&&state.tajweedPalette==='given'&&window.NOOR_TAJWEED_EXTRA"), 'The supplied palette must use its own rule engine, without QTE overlays');
assert(reader.includes("if(category==='lamShamsiyah')category='lamShamsiyyah';else if(category==='hamzatWaslSilent')category='hamzatWasl'"), 'Shared engine category names must map to the supplied Warsh palette identifiers');
assert(reader.includes("window.NOOR_TAJWEED_EXTRA.labels[runRule]"), 'Supplied rule names must be shown for shared engine spans');
assert(reader.includes('value="dar"')&&reader.includes("state.tajweedPalette==='qte'||state.tajweedPalette==='given'||state.tajweedPalette==='dar'")&&!reader.includes('tajweedToggle.disabled=darReference')&&reader.includes('تُعرض مواضع ورش المتاحة بألوان مرجع دار المعرفة'), 'Dar palette must colour available Warsh annotation spans while clearly disclosing that exact Dar letter matching is incomplete');
assert(reader.includes('localLetterIndex'), 'Multiple Warsh annotations in one word must retain independent letter indexes');
assert(reader.includes('window.NOOR_QURAN_BACK') && reader.includes('AndroidUsage.setQuranImmersive'), 'Quran reader must enter and exit native immersive mode');
assert(html.indexOf('quran-tajweed-engine.js') < html.indexOf('quran-reader.js'), 'Tajweed engine must load before the Quran reader');
for (const rule of ['lamShamsiyah','idghamGhunnah','ikhfaaLight','ikhfaaHeavy','iqlaab','qalqalah','tafkhim','maddNatural','maddSeparated','maddConnected','maddNecessary']) {
  assert(css.includes('quran-tajweed-' + rule), 'Missing Tajweed color style for ' + rule);
}
console.log('Quran Tajweed and immersive reader contracts passed');
