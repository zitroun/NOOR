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
  'height:100dvh!important;',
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
assert.match(tail, /\.quran-settings\[open\][\s\S]*?max-height:min\(58dvh,680px\)!important/,
  'Expanded settings must remain reachable within the reader shell.');

console.log('Quran reader shell and bottom toolbar flex-layout tests passed.');
