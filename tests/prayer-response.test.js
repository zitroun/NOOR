"use strict";
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../app/src/main/assets/js/prayer.js'), 'utf8');
let stored = '{}';
const localStorage = { getItem: key => key === 'noor_v1' ? stored : null, setItem: (key, value) => { if (key === 'noor_v1') stored = String(value); } };
const window = { __toast: () => {}, ALI_PRAYER: { METHODS: { algeria: {} }, WILAYAS: [], compute: () => null } };
const document = { readyState: 'complete', querySelector: () => null };
vm.runInNewContext(source, { window, document, localStorage, Date, JSON, Math, Object, Array, Number, String, isFinite, setInterval: () => 0, clearInterval: () => {} });
const mark = window.ALI_PRAYER_RECORD_NATIVE;
assert.equal(typeof mark, 'function');
const when = new Date(2026, 10, 13, 13, 20).getTime();
assert.equal(mark('الفجر', true, when), true);
let state = JSON.parse(stored);
assert.equal(state.prayerLog.length, 1);
assert.equal(state.prayerLog[0].name, 'الفجر');
assert.equal(state.prayerLog[0].day, '2026-11-13');
mark('الفجر', true, when);
state = JSON.parse(stored);
assert.equal(state.prayerLog.length, 1, 'repeated affirmative notification action must be idempotent');
mark('الفجر', false, when);
state = JSON.parse(stored);
assert.equal(state.prayerLog.length, 1, 'a negative answer must not erase an already recorded prayer');
mark('الظهر', false, when);
state = JSON.parse(stored);
assert.equal(state.prayerLog.length, 1, 'a negative answer must not create a completed prayer record');
assert.equal(state.prayerResponses.length, 2, 'both negative and positive answers must be retained as explicit responses');
assert.equal(state.prayerResponses.at(-1).done, false, 'negative answer must be stored separately from prayer completion');
console.log('Prayer response tests passed.');


// Regression: when prayer times become unavailable, remove any stale next-prayer highlight.
const sourceText = source;
function extractFunction(text, signature) {
  const start = text.indexOf(signature);
  assert(start >= 0, 'function signature exists: ' + signature);
  const open = text.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return text.slice(start, i + 1);
  }
  throw new Error('unterminated function: ' + signature);
}
const updateNextSource = extractFunction(sourceText, 'function updateNext()');
function runUpdateNext(next) {
  const values = { prayerNextName: { textContent: '' }, prayerNextIn: { textContent: '' } };
  const rows = ['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(key => {
    const classes = new Set(['next']);
    return { dataset: { key }, classList: { toggle(name,on){on?classes.add(name):classes.delete(name)}, remove(name){classes.delete(name)}, contains(name){return classes.has(name)} } };
  });
  const documentStub = {
    querySelectorAll: () => rows,
    dispatchEvent: () => {}
  };
  const context = {
    nextPrayer: () => next,
    $: selector => selector === '#prayerNextName' ? values.prayerNextName : values.prayerNextIn,
    document: documentStub,
    Date,
    Math,
    hhmm: date => date.toTimeString().slice(0,5),
    CustomEvent: function(type){this.type=type}
  };
  require('node:vm').runInNewContext(updateNextSource + String.fromCharCode(10) + 'this.__updateNext=updateNext;', context);
  context.__updateNext();
  return { values, rows };
}
const cleared = runUpdateNext(null);
assert.equal(cleared.values.prayerNextName.textContent, '—');
assert.equal(cleared.values.prayerNextIn.textContent, '—');
assert.equal(cleared.rows.some(row => row.classList.contains('next')), false,
  'no prayer availability must clear the previous highlighted row');
const nextAt = new Date(Date.now() + 60 * 60 * 1000);
const active = runUpdateNext({ key: 'Asr', name: 'العصر', at: nextAt, tomorrow: false });
assert.equal(active.rows.filter(row => row.classList.contains('next')).length, 1);
assert.equal(active.rows.find(row => row.dataset.key === 'Asr').classList.contains('next'), true);
console.log('Next-prayer highlight recovery tests passed.');

// WebView must retain its origin-level geolocation grant after Android runtime permission is granted.
const activitySource = fs.readFileSync(require.resolve('../app/src/main/java/dz/alislah/app/MainActivity.kt'), 'utf8');
assert.match(activitySource, /callback\.invoke\(origin, granted, granted\)/,
  'runtime permission result must be retained by WebView when granted');
assert.match(activitySource, /callback\?\.invoke\(safeOrigin, true, true\)/,
  'WebView geolocation permission must be retained to prevent repeated prompts');
assert.match(activitySource, /\.put\("locationPermission",[\s\S]*?ACCESS_FINE_LOCATION/,
  'native status must expose whether location permission is already granted');
assert.match(sourceText, /function hasExplicitLocationChoice\(\)[\s\S]*?saved\.wilaya!==undefined/,
  'automatic detection must not overwrite a previously selected non-default wilaya');
assert.match(sourceText, /nativeStatus\.locationPermission&&\!cfg\(\)\.locationAutoResolved/,
  'prayer screen must auto-resolve location when permission is already granted and no location has been saved');


// The render fallback must also clear the next-prayer card when the calculation itself fails.
assert.match(sourceText, /if\(!t\)\{[^}]*updateNext\(\);return\}/,
  'failed prayer-time calculation must refresh and clear next-prayer state');
