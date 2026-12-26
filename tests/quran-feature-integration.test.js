'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const reader = fs.readFileSync('app/src/main/assets/js/quran-reader.js', 'utf8');
const css = fs.readFileSync('app/src/main/assets/app.css', 'utf8');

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
assert.ok(reader.includes("replace(/\\s+/g,' ')"),
  'Group names must normalize whitespace and avoid blank-only names.');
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
  'clearQuranMediaSession();toast(\'تم إيقاف التلاوة\')'
]) assert.ok(reader.includes(token), 'Missing media-session contract: ' + token);

console.log('Quran Android feature integration tests passed: grouped bookmarks, backup compatibility and guarded media controls.');
