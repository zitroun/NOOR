'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const css = fs.readFileSync('app/src/main/assets/app.css', 'utf8');

const marker = '/* NOOR 1.4.8 — keep the reader dock in the shell\'s flex flow on Android WebView. */';
const start = css.lastIndexOf(marker);
assert.ok(start >= 0, 'The final reader dock layout override must be present.');
const tail = css.slice(start);

for (const token of [
  '#quranReader .quran-shell{',
  'display:flex!important;',
  'flex-direction:column!important;',
  'height:100vh!important;',
  'max-height:100vh!important;',
  '#quranReader .quran-reading-area{',
  'order:2!important;',
  'flex:1 1 auto!important;',
  'min-height:0!important;',
  'overflow-y:auto!important;',
  '#quranReader .quran-bottom-bar{',
  'order:3!important;',
  'flex:0 0 auto!important;',
  'transform:none!important;'
]) assert.ok(tail.includes(token), 'Missing final flex-layout rule: ' + token);

const dock = tail.match(/#quranReader \.quran-bottom-bar\s*\{([^}]*)\}/s);
assert.ok(dock, 'A final bottom toolbar rule must exist.');
assert.match(dock[1], /position:\s*relative!important/, 'Toolbar must remain in normal flex flow.');
assert.doesNotMatch(dock[1], /position:\s*(?:fixed|absolute)/, 'Toolbar must not be viewport-fixed or absolutely positioned.');
assert.match(tail, /\.quran-settings:not\(\[open\]\)>summary\{display:none!important\}/,
  'Closed settings must not reserve a redundant toolbar row.');
const shell = tail.match(/#quranReader \.quran-shell\s*\{([^}]*)\}/s);
assert.ok(shell, 'Reader shell sizing rule must exist.');
assert.match(shell[1], /height:100vh!important/, 'Android 8 must have a supported viewport-height fallback.');
assert.match(shell[1], /max-height:100vh!important/, 'Android 8 must have a supported maximum-height fallback.');

const settings = tail.match(/#quranReader \.quran-settings\[open\]\s*\{([^}]*)\}/s);
assert.ok(settings, 'Expanded settings sizing rule must exist.');
assert.match(settings[1], /max-height:58vh!important/, 'Expanded settings must remain usable when CSS min()/dvh are unsupported.');
assert.match(settings[1], /max-height:min\(58dvh,680px\)!important/, 'Modern browsers may use the tighter dynamic viewport cap.');

console.log('Quran reader shell and bottom toolbar flex-layout tests passed.');
