'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const reader=fs.readFileSync('app/src/main/assets/js/quran-reader.js','utf8');
const css=fs.readFileSync('app/src/main/assets/app.css','utf8');
const native=fs.readFileSync('app/src/main/java/dz/alislah/app/MainActivity.kt','utf8');
for(const token of [
 "warshRecitersBox.className='quran-warsh-reciter-list'",
 "warshRecitersTitle.textContent='قراء المصحف المرتل برواية ورش عن نافع'",
 "['عبد الباسط عبد الصمد','https://www.assajda.com/ar/abdelbasset-abdessamad-2/collection/al-mus-haf-al-murattal-warsh-241']",
 "['محمود خليل الحصري','https://www.assajda.com/ar/mahmoud-khalil-al-hussary-27/collection/al-mus-haf-al-murattal-warsh-213']",
 "['ياسين الجزائري','https://www.assajda.com/ar/yassen-al-jazairi-37.html']",
 "['العيون الكوشي','https://www.assajda.com/ar/laayoun-el-kouchi-22.html']",
 "['مصطفى غربي','https://www.assajda.com/ar/mustapha-gharbi-101.html']",
 "['رشيد بلعالية','https://www.assajda.com/ar/rachid-belalia-219.html']",
 "link.target='_blank';link.rel='noopener noreferrer'",
 "function updateWarshReciterVisibility()",
 "if(quranAudioPanel)quranAudioPanel.hidden=isWarsh;",
 ]) assert.ok(reader.includes(token),'Missing Warsh reciter directory behavior: '+token);
const openStart=reader.indexOf('async function openEdition(e)'),openEnd=reader.indexOf('function normalizeSearch(',openStart),openBlock=reader.slice(openStart,openEnd);
assert.ok(openStart>=0&&openEnd>openStart,'Warsh visibility test must inspect the real edition-switch routine');
const switchAt=openBlock.indexOf('state.edition=e;'),visibilityAt=openBlock.indexOf('updateWarshReciterVisibility();'),loadAt=openBlock.indexOf('var savedEdition=await get(e)');
assert.ok(switchAt>=0&&visibilityAt>switchAt&&loadAt>visibilityAt,'Warsh reciter visibility must update after selecting the edition and before asynchronous edition loading');
assert.ok(reader.includes("if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.');return}"),'Warsh must not use the Hafs audio endpoint.');
assert.ok(reader.includes("window.AndroidUsage.openWarshReciter(item[1])"),'Android WebView links must use the native external-browser bridge.');
for(const token of ['@JavascriptInterface fun openWarshReciter(url: String): Boolean','uri.scheme != "https"','uri.host != "www.assajda.com"','Intent(Intent.ACTION_VIEW, uri)']) assert.ok(native.includes(token),'Missing safe external-link bridge: '+token);
for(const token of ['.quran-warsh-reciter-list[hidden]','.quran-warsh-reciter-links a:focus-visible','@media(max-width:480px)']) assert.ok(css.includes(token),'Missing Warsh reciter list style: '+token);
console.log('Warsh reciter directory: six external Warsh recordings listed; Hafs player remains blocked for Warsh.');
