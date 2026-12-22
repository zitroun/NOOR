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
assert(reader.includes('renderTajweedText(pureText,x.surah,x.ayah)'), 'Both riwayat must use the shared tajweed renderer');
assert(reader.includes("state.edition==='hafs'&&window.NOOR_TAJWEED_ENGINE"), 'Unverified generic heuristic rules must not be painted over Warsh text');
assert(reader.includes("'علامات QTE — مصدر مستقل عن دار المعرفة'") && reader.includes('initialWarshQte=false') && reader.includes("noor_quran_warsh_qte_v1')==='1'"), 'Independent Warsh QTE annotations must remain opt-in and must not be confused with publisher colors');
assert(reader.includes('darAlMaarifahKeyHtml()') && reader.includes('دليل دار المعرفة — تفريغ جدول ورش الموجود في مكتبة المستخدم'), 'Dar Al-Maarifah printed key must remain visible as a reference only');
assert(reader.includes('localLetterIndex'), 'Multiple Warsh annotations in one word must retain independent letter indexes');
assert(reader.includes('window.NOOR_QURAN_BACK') && reader.includes('AndroidUsage.setQuranImmersive'), 'Quran reader must enter and exit native immersive mode');
assert(html.indexOf('quran-tajweed-engine.js') < html.indexOf('quran-reader.js'), 'Tajweed engine must load before the Quran reader');
for (const rule of ['lamShamsiyah','idghamGhunnah','ikhfaaLight','ikhfaaHeavy','iqlaab','qalqalah','tafkhim','maddNatural','maddSeparated','maddConnected','maddNecessary']) {
  assert(css.includes('quran-tajweed-' + rule), 'Missing Tajweed color style for ' + rule);
}
console.log('Quran Tajweed and immersive reader contracts passed');

const sourceSelector = reader.indexOf('id="quranTajweedSource"');
assert(sourceSelector >= 0, 'Reader must expose the three independent tajweed sources');
assert(reader.includes('ألوان QTE') && reader.includes('ألوان دار المعرفة') && reader.includes('ألوان الملف المعطى'), 'All three named sources must be visible');
assert(reader.includes('noor_quran_tajweed_source_v1'), 'Selected tajweed source must persist');
assert(reader.includes('NOOR_DAR_ALMAARIFAH_TAJWEED') && reader.includes('NOOR_FILE_TAJWEED'), 'Publisher and supplied-file adapters must remain separate');
assert(reader.includes('لن نستبدلها بألوان QTE') && reader.includes('لن نخترع ألواناً له'), 'Missing source mappings must never silently fall back to QTE');
assert(reader.includes("noor_quran_tajweed_rules_v1_'+state.edition+'_'+state.tajweedSource"), 'Per-rule preferences must be isolated by source and riwayah');

assert(reader.includes('validTajweedDataset') && reader.includes("data.coordinateSystem==='ayah-utf16'"), 'Non-QTE sources must pass explicit coordinate and data validation');
assert(reader.includes('noor_quran_tajweed_enabled_v1_') && reader.includes("state.tajweedSource==='qte'"), 'Tajweed enable state must persist independently for each source');
assert(reader.includes('style="color:'+"'+color+'""), 'Publisher/file palettes must use their own validated color values');
