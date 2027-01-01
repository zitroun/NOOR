'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = (p) => fs.readFileSync(p, 'utf8');
const index = read('app/src/main/assets/index.html');
const gallery = read('app/src/main/assets/js/bubble-customize.js');
const atlasSource = read('app/src/main/assets/bubble_icons/gallery/atlas.js');
const vector = read('app/src/main/java/dz/alislah/app/BubbleVectorIcons.kt');
const activity = read('app/src/main/java/dz/alislah/app/MainActivity.kt');
const service = read('app/src/main/java/dz/alislah/app/FloatingBubbleService.kt');
const main = read('app/src/main/assets/js/main.js');
const appCss = read('app/src/main/assets/app.css');
const polish = read('app/src/main/assets/noor-polish.css');
const overlay = read('app/src/main/assets/js/overlay-interactions.js');

function group(name) {
  const line = gallery.split('\n').find((row) => row.trimStart().startsWith('var ' + name + ' = '));
  assert.ok(line, name + ' must be defined');
  const start = line.indexOf('=') + 1;
  return JSON.parse(line.slice(start, line.lastIndexOf(';')).trim());
}

const first = group('ICON_GROUPS_1');
const second = group('ICON_GROUPS_2');
assert.equal(first.length, 12, 'first icon pack must contain 12 services');
assert.equal(second.length, 24, 'second icon pack must contain 24 services');
for (const [label, items] of [['first', first], ['second', second]]) {
  assert.equal(new Set(items.map(x => x.id)).size, items.length, label + ' icon IDs must be unique');
  assert.equal(new Set(items.map(x => x.name)).size, items.length, label + ' service labels must not be duplicated');
}
assert.equal(first.find(x => x.id === 'p1-7').icon, 'customize');
assert.equal(first.find(x => x.id === 'p1-8').icon, 'khatma');
assert.equal(first.find(x => x.id === 'p1-12').icon, 'assistant');

const atlas = JSON.parse(atlasSource.slice(atlasSource.indexOf('{'), atlasSource.lastIndexOf(';')));
assert.equal(Object.keys(atlas).length, 180, 'all 36 services must retain five static artworks');
assert.equal(new Set(Object.values(atlas)).size, 180, 'all 180 artworks must be visually distinct assets');
for (const item of first.concat(second)) {
  for (let shape = 1; shape <= 5; shape++) {
    assert.ok(atlas[item.id + '-v' + shape], 'missing ' + item.id + ' shape ' + shape);
  }
}

for (const style of ['الخطوط الملكية', 'الأيقونات العصرية', 'الزجاج الملوّن']) {
  assert.ok(index.includes(style), 'missing icon art family ' + style);
}
for (const shape of ['دائري', 'ماسي', 'سداسي', 'زخرفي', 'أصلي']) {
  assert.ok(gallery.includes(shape), 'missing distinct shape label ' + shape);
}
assert.match(gallery, /function styleArtwork/);
assert.match(vector, /artStyle: Int = 1/);
assert.match(vector, /applyArtworkStyle\(artwork, style, accent\)/);
assert.match(service, /BubbleVectorIcons\.render\(this, iconName, option,[\\s\\S]*bubbleIconArtStyle/);
assert.match(activity, /setBubbleIconArtStyle\(style: Int\)/);
assert.match(service, /setBubbleIconArtStyle\(style: Int\)/);
assert.match(activity, /selected in 6\.\.8/);
assert.match(service, /selected in 6\.\.8/);
assert.match(service, /"khatma" -> listOf\("p2-7", "p1-8"\)/);
assert.match(service, /"ask", "assistant" -> listOf\("p2-16", "p1-12"\)/);
assert.doesNotMatch(service, /useNativeGlyph = activeSideIconStyle/);

assert.doesNotMatch(appCss, /color-mix\(/, 'legacy WebView must not depend on color-mix');
assert.doesNotMatch(polish, /color-mix\(/, 'polish CSS must not depend on color-mix');
assert.doesNotMatch(index, /<script src=\"bubble_icons\\/gallery\\/atlas\\.js\"><\\/script>/, 'large icon atlas must not load at app startup');
assert.match(gallery, /ensureIconAtlas/, 'the icon atlas must load on demand when the gallery opens');
assert.match(appCss, /max-height:68vh;max-height:min\(68dvh,650px\)/);
assert.match(overlay, /width:100%;max-width:420px;max-height:82vh/);
assert.match(index, /padding-top:10px;padding-top:max\(10px,env\(safe-area-inset-top\)\)/);
assert.match(polish, /button:focus,a:focus,input:focus/);

assert.match(main, /if\(!ENDPOINT\)/, 'empty endpoint must not trigger a false network request');
assert.doesNotMatch(main, /setInterval\(checkInternetConnection,60000\)/);
assert.doesNotMatch(main, /setInterval\(syncActiveTab,3000\)/);
assert.match(service, /else -> "more"/, 'unknown bubble routes must land on the service hub');
assert.match(service, /if\(!panel\)\{target='more';panel=document\.getElementById\('more'\);\}/);
assert.match(service, /loadDataWithBaseURL/, 'failed overlay pages must show a recoverable error screen');

console.log('NOOR icon packs, five shapes, three art families, overlay fallbacks and Android 8.1 CSS checks passed.');
