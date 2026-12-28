'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const reader = fs.readFileSync('app/src/main/assets/js/quran-reader.js', 'utf8');
const css = fs.readFileSync('app/src/main/assets/app.css', 'utf8');
const buildScript = fs.readFileSync('scripts/build-warsh-letter-map.js', 'utf8');
const vendoredWarshRows = JSON.parse(fs.readFileSync('scripts/vendor/warshData_v10.json', 'utf8'));

// Grouped bookmarks are additive: legacy entries without a group remain in "عام".
for (const token of [
  "var BOOKMARK_GROUPS_KEY='noor_quran_bookmark_groups_v1'",
  'function bookmarkGroupData()',
  'function bookmarkGroups(edition)',
  "function activeBookmarkGroup(edition)",
  'function saveBookmarkGroups(edition,groups,active)',
  'function renderBookmarkGroups()',
  'function createBookmarkGroup()',
  "String(x.group||'عام')===active",
  "group:group",
  'id="quranBookmarkGroups"',
  'id="quranBookmarkGroup"',
  'id="quranBookmarkGroupName"',
  'id="quranBookmarkGroupAdd"',
  "localStorage.setItem('noor_quran_bookmarks_v1',JSON.stringify(all))",
  "['#quranBookmarkGroups','#quranBookmarksList'",
  "Number(x.savedAt||0)===Number(v.x.savedAt||0)"
]) assert.ok(reader.includes(token), 'Missing grouped bookmark contract: ' + token);

assert.ok(reader.includes("var QURAN_BACKUP_KEYS=['noor_quran_','noor-quran_']"),
  'Bookmark-group preferences must remain included in the existing Quran backup.');
assert.ok(css.includes('.quran-bookmark-groups'));
assert.ok(css.includes('.quran-bookmark-group-create'));

// Media Session is optional and guarded, so Android WebViews without support still play audio normally.
for (const token of [
  'function mediaSessionAvailable()',
  'function updateQuranMediaPlayback()',
  'function mediaSessionMove(delta)',
  'function setQuranMediaSession(row,reciter)',
  'function clearQuranMediaSession()',
  'navigator.mediaSession.setActionHandler(action,handlers[action])',
  "title:'سورة '+(row.surahName||row.surah)+' — الآية '+row.ayah",
  "audio.addEventListener('play',updateQuranMediaPlayback)",
  "audio.addEventListener('pause',updateQuranMediaPlayback)",
  'setQuranMediaSession(row,reciter)',
]) assert.ok(reader.includes(token), 'Missing media-session contract: ' + token);


assert.ok(buildScript.includes('const vendoredPath=path.join(root,"scripts/vendor/warshData_v10.json")'));
assert.ok(buildScript.includes('if(fs.existsSync(vendoredPath))'),
  'The Warsh index build must prefer the pinned local source and not depend on network availability.');
assert.equal(vendoredWarshRows.length, 6214,
  'The vendored KFGQPC Warsh source must retain all 6,214 ayahs.');
assert.equal(vendoredWarshRows[0].sura_no, 1);
assert.equal(vendoredWarshRows[0].aya_no, 1);

// Warsh provided-file palette must remain compact and responsive inside narrow reader/overlay widths.
for (const token of [
  '.quran-palette-given .quran-tajweed-legend-items',
  'grid-template-columns:repeat(auto-fit,minmax(132px,1fr))',
  'max-height:220px;\n  max-height:30vh;',
  '.quran-palette-given .qtj-grid',
  '.quran-palette-given .qtj-presets'
]) assert.ok(css.includes(token), 'Missing compact supplied Warsh palette layout: ' + token);
const nativeBubble = fs.readFileSync('app/src/main/java/dz/alislah/app/FloatingBubbleService.kt', 'utf8');
assert.ok(nativeBubble.includes("document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'quran'}))"),
  'Opening the Quran bubble must notify the reader to load its saved edition and page.');
console.log('Quran Android feature integration tests passed: bookmark groups, backup compatibility, guarded media controls and pinned Warsh data.');
