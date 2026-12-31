'use strict';
const fs = require('fs');
const path = require('path');
const css = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/noor-polish.css'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/index.html'), 'utf8');

// The product uses these shared sheet classes for task, voice and confirmation dialogs.
assert(css.includes('.sheet-backdrop>.sheet'));
assert(css.includes('max-height:88vh!important'));
assert(css.includes('max-width:680px!important'));
assert(!css.includes('dvh')&&!css.includes('width:min('), 'Sheet sizing must remain compatible with the Android 8 WebView baseline');
assert(css.includes('overflow-y:auto!important'));
assert(css.includes('env(safe-area-inset-bottom,0px)'));
assert(css.includes('.sheet .actions>.btn'));
assert(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
assert(css.includes('min-height:48px'));
assert(html.includes('class="sheet-backdrop" id="dlg"'));
assert(html.includes('class="sheet-backdrop" id="taskSheet"'));
assert(html.includes('class="sheet-backdrop" id="voiceTaskSheet"'));
console.log('Responsive service sheet contracts passed.');

function assert(value) { if (!value) throw new Error('Responsive sheet contract failed'); }
