'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('app/src/main/assets/index.html');
const css = read('app/src/main/assets/app.css');
const modules = [
  'adhkar-counter.js',
  'calendar-grid.js',
  'prayer-progress.js'
];
for (const name of modules) {
  assert.ok(fs.existsSync(path.join(root, 'app/src/main/assets/js', name)), name + ' must exist');
  assert.ok(html.includes('js/' + name), name + ' must be loaded by index.html');
}
assert.ok(html.indexOf('js/adhkar.js') < html.indexOf('js/adhkar-counter.js'),
  'adhkar counter must load after adhkar screen');
assert.ok(html.indexOf('js/prayer.js') < html.indexOf('js/prayer-progress.js'),
  'prayer progress must load after prayer module');
assert.ok(html.indexOf('js/hijri.js') < html.indexOf('js/calendar-grid.js'),
  'Hijri helper must load before calendar grid');
for (const selector of ['.dh-count', '.dh-summary', '.cg-grid', '.cg-cell', '.np-prog']) {
  assert.ok(css.includes(selector), 'Missing UI upgrade CSS selector: ' + selector);
}
// The ZIP carried older Quran assets. Keep the newer branch reader and tajweed switch API intact.
assert.ok(read('app/src/main/assets/js/calendar-grid.js').includes('ALI_HIJRI'), 'calendar must use the existing local Hijri helper');
assert.ok(read('app/src/main/assets/js/prayer-progress.js').includes('ALI_NEXT_PRAYER'), 'prayer progress must use the existing next-prayer API');
const reader = read('app/src/main/assets/js/quran-reader.js');
const extra = read('app/src/main/assets/js/quran-tajweed-extra.js');
assert.ok(reader.includes('setQuranImmersive'), 'newer immersive Quran reader must be preserved');
assert.ok(reader.includes('quranBarBookmark'), 'newer bookmark controls must be preserved');
assert.ok(extra.includes('isOn:function'), 'per-rule enable/disable API must be preserved');

for (const selector of ['#adhTabs button.on','#adhkar .dhikr','#qibla .compass-wrap','#qibla #qstate','#calendar .cg-head','#calendar .cg-nav','#settings details.panel[open]>summary','#assistant .messages','#assistant .compose']) {
 assert.ok(css.includes(selector),'Missing inner-screen visual selector: '+selector);
}
assert.ok(html.includes('id="appVersion">1.5.8') && html.includes('id="appVersion2">1.5.8'),'About screen and footer must show current app version');

for (const selector of ['#quranReader .quran-page:before','#quranReader .quran-page-head:after','#quranReader .quran-page-foot:before','#quranReader.quran-theme-white .quran-page','#quranReader.quran-theme-green .quran-page','#quranReader.quran-theme-night .quran-page']) {
 assert.ok(css.includes(selector),'Missing Mushaf visual selector: '+selector);
}
console.log('NOOR UI upgrade integration tests passed.');
const polish = read('app/src/main/assets/noor-polish.css');
assert.ok(html.includes('href="noor-polish.css"'), 'Polish stylesheet must load after the base stylesheet');
for (const selector of ['#quranReader .quran-settings-body','#quranReader .quran-settings-nav','#quranReader .quran-edition-actions','#bubbleCustomizationPanel .bubble-icon-groups','#bubbleCustomizationPanel .bubble-icon-option .atlas-icon-vector img','#bubbleCustomizationPanel .bubble-icon-option>svg','#bubbleCustomizationPanel .bubble-icon-option em','#noorBubbleStylePicker .noor-bubble-style-grid']) {
 assert.ok(polish.includes(selector), 'Missing responsive settings/customization selector: '+selector);
}
assert.ok(polish.includes('@media(max-width:380px)'), 'Settings and icon gallery must adapt to narrow Android screens');
assert.ok(polish.includes('max-width:76px;max-height:76px;object-fit:contain'), 'Bubble icon artwork must scale up within its tile without cropping');
