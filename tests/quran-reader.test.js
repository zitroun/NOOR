const fs=require('fs');const p='app/src/main/assets/js/quran-reader.js';const s=fs.readFileSync(p,'utf8');const html=fs.readFileSync('app/src/main/assets/index.html','utf8');for(const x of ['await openEdition(e)','quran-settings','quranPage','quranEditionLabel','hafsData_v18.json','warshData_v10.json','hafs.18.woff2','warsh.10.woff2','indexedDB','noor_quran_bookmarks_v1','quranPageSelect','quranSearch','speakDisplayedAyah','quran-bottom-bar','quranBarIndex','quranBarBookmark','quranBarSearch','quranBarSettings','quranPageTheme','applyPageTheme','noor_quran_page_theme_v1'])if(!s.includes(x))throw new Error('Missing Quran reader feature: '+x);if(!s.includes("state.edition==='hafs'&&window.NOOR_TAJWEED_ENGINE"))throw new Error('Unverified generic heuristic rules must not be painted over Warsh text');if(!s.includes("'علامات QTE — مصدر مستقل عن دار المعرفة'"))throw new Error('Warsh QTE layer must be labelled as an independent source');if(!s.includes('initialWarshQte=true')||!s.includes("noor_quran_warsh_qte_v1')!=='0'"))throw new Error('Warsh tajweed colors must be enabled by default and remain user-toggleable');if(!s.includes('darAlMaarifahKeyHtml()')||!s.includes('دليل دار المعرفة — تفريغ جدول ورش الموجود في مكتبة المستخدم'))throw new Error('Warsh printed publisher key reference is missing');for(const label of ['أحكام النون الساكنة والتنوين','أحكام الميم الساكنة','النون والميم المشددتان','المتجانسان، المتقاربان، المتماثلان','تفخيم الراء، ترقيق الراء','الأزرق الفاتح: القلقلة'])if(!s.includes(label))throw new Error('Missing Dar al-Maarifah chart rule group: '+label);if(!s.includes("state.edition==='hafs'?Object.keys(tajweedRuleNames)"))throw new Error('Hafs heuristic legend must not be shown as Warsh legend');const css=fs.readFileSync('app/src/main/assets/app.css','utf8');for(const [name,color] of [['--warsh-khilaf','#d94c9b'],['--warsh-idgham','#264b8f'],['--warsh-taqlil','#d83c3c'],['--warsh-badal','#22a9c7'],['--warsh-raa','#27945b'],['--warsh-lam','#2878bd'],['--warsh-leen','#9caf32'],['--warsh-meem','#e58a24']])if(!css.includes(name+':'+color))throw new Error('Missing QTE Warsh palette token: '+name);for(const feature of ['function bookmarkList(','function saveAyahNote(','function shareSelectedAyah(','quranBookmarksList','quranNoteText','quranShareAyah'])if(!s.includes(feature))throw new Error('Missing Quran productivity feature: '+feature);if(!html.includes('js/quran-reader.js')||!html.includes('id="quranReader"')||!html.includes('data-go="quran"'))throw new Error('Quran reader not mounted');for(const feature of ['function loadStudyEditions(','function loadAyahStudy(','function playSelectedAyah(','function toggleMemorize(','quranAudioRepeat','quranTafsirSelect','quranTranslationSelect','quranMemorizeToggle','لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش','quranLoadStudy'])if(!s.includes(feature))throw new Error('Missing Quran study/audio/memorization feature: '+feature);
const givenPaletteColors = [
 ['maddNatural','#e0a800'],['maddNaturalMiniature','#a07c00'],['maddSukoon','#d4500c'],['madd_leen','#f28c1c'],
 ['maddSeparated','#f0455f'],['maddConnected','#e5198a'],['silah_meem','#bf3fc4'],['maddNecessary','#8e0f4d'],
 ['idghamGhunnah','#0b9f55'],['generalGhunnah','#55b82a'],['ikhfaaLight','#12a69a'],['ikhfaaHeavy','#0b6b3f'],
 ['iqlaab','#b7c92a'],['tafkhim','#0b6aa2'],['lam_mughallazah','#3b4fc9'],['qalqalah','#19b0f0'],
 ['raa_muraqqaqah','#000000'],['izhar','#0d2a73'],['idghamMutamathilayn','#0b4a3a'],['maddIwad','#5a2a0a'],
 ['madd_badal','#3a0f5c'],['idghamBilaGhunnah','#7d8494'],['idgham','#7d8494'],['lamShamsiyyah','#a3a8b3'],
 ['lamShamsiyah','#a3a8b3'],['alifTafriq','#b8a99a'],['droppedLetter','#b8a99a'],['idghamMutajanisayn','#8fa3ad'],
 ['idghamMutaqaribayn','#b0a3c0'],['hamzatWasl','#c4c8d0'],['hamzatWaslSilent','#c4c8d0'],
 ['khilaf_harf','#8e3fc7'],['taqlil','#8a3f26']
];
for (const [rule,color] of givenPaletteColors) {
  const selector = '#quranReader.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-' + rule;
  if (!css.includes(selector + '{color:' + color + '!important')) throw new Error('Uploaded palette color not applied for ' + rule);
}
if (!s.includes('المعطى من الملف المرفوع')) throw new Error('The supplied palette must be identified as the uploaded file palette');


for (const [rule,light,dark] of givenPaletteColors) {
  const selector = '#quranReader.quran-dark.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-' + rule;
  if (!css.includes(selector + ',') && !css.includes(selector + '{color:')) throw new Error('Uploaded palette dark color missing for ' + rule);
}
console.log('Quran reader contracts passed');
if(!s.includes('<details class="quran-tajweed-legend" open>'))throw new Error('Tajweed color key must be expanded by default so color samples are visible in settings');
if(!s.includes("host.classList.add('quran-palette-'+state.tajweedPalette)"))throw new Error('Selected Tajweed palette must be applied to the reader root');

console.log('Mushaf Tajweed palette visibility regression guard passed');

if(!s.includes("noor_quran_tajweed_color_recovery_v1")||!s.includes("localStorage.setItem('noor_quran_warsh_qte_v1','1')"))throw new Error('One-time recovery must re-enable Tajweed coloring for existing installs after the broken-color update');

console.log('Tajweed recovery validation active');

// Trigger full Android validation after the final reader changes.

const extra=fs.readFileSync('app/src/main/assets/js/quran-tajweed-extra.js','utf8');
if(!s.includes("window.NOOR_TAJWEED_EXTRA.colorVar(runRule)")||!s.includes("givenColor+'!important;-webkit-text-fill-color:'+givenColor+'!important"))throw new Error('The given palette must apply all rule colors as important inline CSS variables, not a partial fixed map');
if(!extra.includes("colorVar:function(r){return C.some(function(c){return c[0]===r})?'var(--k-'+r+')':null}"))throw new Error('The full uploaded palette variable resolver is missing');
for(const [rule,light,dark] of [
 ['maddNatural','#e0a800','#ffd23f'],
 ['maddNaturalMiniature','#a07c00','#b5a642'],
 ['maddSukoon','#d4500c','#ff7a3d'],
 ['madd_leen','#f28c1c','#ffa24a'],
 ['maddSeparated','#f0455f','#ff7388'],
 ['maddConnected','#e5198a','#ff5cb3'],
 ['silah_meem','#bf3fc4','#e080ea'],
 ['maddNecessary','#8e0f4d','#d63a86'],
 ['idghamGhunnah','#0b9f55','#34d98a'],
 ['generalGhunnah','#55b82a','#8fe05a'],
 ['ikhfaaLight','#12a69a','#4fe0d0'],
 ['ikhfaaHeavy','#0b6b3f','#2fa86a'],
 ['iqlaab','#b7c92a','#dcec5e'],
 ['tafkhim','#0b6aa2','#4aa8e8'],
 ['lam_mughallazah','#3b4fc9','#8da0ff'],
 ['qalqalah','#19b0f0','#7fd8ff'],
 ['raa_muraqqaqah','#000000','#ffffff'],
 ['izhar','#0d2a73','#9ec5ff'],
 ['idghamMutamathilayn','#0b4a3a','#b8f0d8'],
 ['maddIwad','#5a2a0a','#ffd9b3'],
 ['madd_badal','#3a0f5c','#e3c7ff'],
 ['idghamBilaGhunnah','#7d8494','#6f778c'],
 ['idgham','#7d8494','#6f778c'],
 ['lamShamsiyyah','#a3a8b3','#8c93a6'],
 ['lamShamsiyah','#a3a8b3','#8c93a6'],
 ['alifTafriq','#b8a99a','#b3a592'],
 ['droppedLetter','#b8a99a','#b3a592'],
 ['idghamMutajanisayn','#8fa3ad','#7fa0ad'],
 ['idghamMutaqaribayn','#b0a3c0','#a79bc2'],
 ['hamzatWasl','#c4c8d0','#5f6680'],
 ['hamzatWaslSilent','#c4c8d0','#5f6680'],
 ['khilaf_harf','#8e3fc7','#c49cf5'],
 ['taqlil','#8a3f26','#d99a7a']
]){
 const variable="--k-"+rule;
 if(!extra.includes("L+='"+variable+":'+c[4]+';'")||!extra.includes("D+='"+variable+":'+c[5]+';'"))throw new Error('Missing light/dark palette variable generation for '+rule);
 if(!css.includes("#quranReader.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-"+rule+"{color:"+light+"!important"))throw new Error('Missing exact uploaded light color for '+rule);
 if(!css.includes("#quranReader.quran-dark.quran-palette-given .quran-page-text .quran-tajweed.quran-tajweed-"+rule))throw new Error('Missing uploaded dark color selector for '+rule);
}
console.log('Full 33-rule uploaded palette and dark-mode regression guard passed');
