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
assert.equal(first.find(x => x.id === 'p1-2').icon, 'quran');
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
assert.ok(gallery.includes('function styleArtwork'));
assert.ok(vector.includes('artStyle: Int = 1'));
assert.ok(vector.includes('applyArtworkStyle(artwork, style, accent)'));
assert.ok(service.includes('BubbleVectorIcons.render(this, iconName, option, selectedIconTint ?: tintColor, prefs().getInt("bubbleIconArtStyle"'));
assert.ok(activity.includes('setBubbleIconArtStyle(style: Int)'));
assert.ok(service.includes('setBubbleIconArtStyle(style: Int)'));
assert.ok(activity.includes('selected in 6..8'));
assert.ok(service.includes('selected in 6..8'));
assert.ok(service.includes('"khatma" -> listOf("p2-7", "p1-8")'));
assert.ok(service.includes('"ask", "assistant" -> listOf("p2-16", "p1-12")'));
assert.ok(!service.includes('useNativeGlyph = activeSideIconStyle'));

assert.ok(!appCss.includes('color-mix('), 'legacy WebView must not depend on color-mix');
assert.ok(!polish.includes('color-mix('), 'polish CSS must not depend on color-mix');
assert.ok(!appCss.includes('backdrop-filter:blur('), 'persistent blur effects must not cause GPU repaint flicker');
assert.ok(appCss.includes('max-height:68vh;max-height:min(68dvh,650px)'));
assert.ok(overlay.includes('width:100%;max-width:420px;max-height:82vh'));
assert.ok(index.includes('padding-top:10px;padding-top:max(10px,env(safe-area-inset-top))'));
assert.ok(polish.includes('button:focus,a:focus,input:focus'));

assert.ok(main.includes('if(!ENDPOINT)'), 'empty endpoint must not trigger a false network request');
assert.ok(!main.includes('setInterval(checkInternetConnection,60000)'));
assert.ok(!main.includes('setInterval(syncActiveTab,3000)'));
assert.ok(service.includes('else -> "more"'), 'unknown bubble routes must land on the service hub');
assert.ok(service.includes("if(!panel){target='more';panel=document.getElementById('more');}"));
assert.ok(service.includes('loadDataWithBaseURL'), 'failed overlay pages must show a recoverable error screen');
assert.ok(service.includes('NoorBubbleIconWarmup'), 'first bubble artwork must be warmed off the UI thread');
assert.ok(service.includes('miniWindows.keys.lastOrNull() == key'), 'frontmost windows must not be detached and re-added');
assert.ok(service.includes('quickMenuRefreshGeneration'), 'deferred icon refresh must not reopen a menu the user closed');
assert.ok(!index.includes('<script src="bubble_icons/gallery/atlas.js"></script>'));
assert.ok(gallery.includes('ensureIconAtlas'), 'the icon atlas must load on demand');

console.log('NOOR icon packs, unique artwork, five shapes, three art families, overlays and Android 8.1 checks passed.');
