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
  'grid-template-columns:repeat(3,minmax(0,1fr))!important',
  'max-height:66px!important',
  '.quran-palette-given .qtj-grid',
  '.quran-palette-given .qtj-presets'
]) assert.ok(css.includes(token), 'Missing compact supplied Warsh palette layout: ' + token);
assert.ok(reader.includes("window.NOOR_TAJWEED_EXTRA.legendHtml('qte')") && reader.includes("state.tajweedPalette==='qte')&&window.NOOR_TAJWEED_EXTRA"),
  'Warsh QTE must expose independent rule switches and apply them to every annotation source.');
const extraTajweed = fs.readFileSync('app/src/main/assets/js/quran-tajweed-extra.js', 'utf8');
assert.ok(extraTajweed.includes("if(ed==='qte')") && extraTajweed.includes("WARSH_ONLY.indexOf(rule[0])>=0"),
  'QTE controls must list only the eight Warsh-specific rules, not unrelated supplied-file heuristics.');
assert.ok(reader.includes("typeof window.NOOR_TAJWEED_EXTRA.isOn==='function'") && reader.includes('active=active.filter(function(rule){return window.NOOR_TAJWEED_EXTRA.isOn(rule)})'),
  'Provided-file per-rule switches must filter all marks, including spans from the imported Tajweed engine and Warsh annotation map.');
assert.ok(reader.includes("if(state.edition==='warsh'&&state.tajweedPalette==='dar')return renderDarAlMaarifahText(sourceText,text,surah,ayah);"),
  'Dar palette must use the visually verified publisher glyph layer and not the QTE annotation ranges.');
assert.ok(reader.includes('function darLegendHtml(catalog)') && reader.includes('data-dar-toggle=') && reader.includes('isDarRuleOn(String(loc[6]))'),
  'Dar al-Maarifah must provide persistent independent switches for each of its 28 printed rules and apply them to verified glyph spans.');
assert.ok(reader.includes("HAFS_RULE_SWITCH_KEY='noor_quran_hafs_rule_switches_v1'") && reader.includes('data-hafs-toggle=') && reader.includes('active=active.filter(isHafsRuleOn)'),
  'Hafs must expose independent persistent rule switches and apply them to every engine mark.');
assert.ok(reader.includes("data-hafs-preset=\"all\"") && reader.includes("data-hafs-preset=\"none\""),
  'Hafs rule controls must provide all/none presets.');
assert.ok(reader.includes("DAR_RULE_SWITCH_KEY='noor_quran_dar_rule_switches_v1'") && reader.includes("data-dar-preset=\"all\"") && reader.includes("data-dar-preset=\"none\""),
  'Dar rule visibility preferences must persist independently and provide all/none presets.');
assert.ok(reader.includes('darLegendHtml(darCatalog)') && reader.includes('catalog.rules.map') && reader.includes('NOOR_DAR_ALMAARIFAH_WARSH_CATALOG'),
  'Dar palette legend must expose the publisher 28-rule catalogue.');
const darCatalogSource = fs.readFileSync('app/src/main/assets/js/dar-almaarifah-warsh-catalog.js', 'utf8');
assert.ok(darCatalogSource.includes('verifiedLetterSpans:70') && darCatalogSource.includes('wheel28'),
  'Dar reference catalogue must disclose the 70 verified glyph spans separately from its 28-rule legend.');
assert.ok(reader.includes("loc[8]===sourcePart") && reader.includes('darPublisherMap.verifiedGlyphSpanCount'),
  'Dar palette must match exact original Quran words and disclose the verified evidence count.');
assert.ok(reader.includes("base.indexOf('شيئا')>=0") && reader.includes("base.replace(/شيئا/g,'شئا')"),
  'Quran search must match the KFGQPC spelling variant شيئا/شئا.');
const nativeBubble = fs.readFileSync('app/src/main/java/dz/alislah/app/FloatingBubbleService.kt', 'utf8');
assert.ok(nativeBubble.includes("document.dispatchEvent(new CustomEvent('alislah:tab',{detail:'quran'}))"),
  'Opening the Quran bubble must notify the reader to load its saved edition and page.');
console.log('Quran Android feature integration tests passed: bookmark groups, backup compatibility, guarded media controls and pinned Warsh data.');
