'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const reader=fs.readFileSync('app/src/main/assets/js/quran-reader.js','utf8');
const css=fs.readFileSync('app/src/main/assets/app.css','utf8');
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
 "state.edition=e;updateWarshReciterVisibility();"
]) assert.ok(reader.includes(token),'Missing Warsh reciter directory behavior: '+token);
assert.ok(reader.includes("if(state.edition==='warsh'){toast('لا نشغّل تلاوة غير متحقق من مطابقتها لرواية ورش.');return}"),'Warsh must not use the Hafs audio endpoint.');
for(const token of ['.quran-warsh-reciter-list[hidden]','.quran-warsh-reciter-links a:focus-visible','@media(max-width:480px)']) assert.ok(css.includes(token),'Missing Warsh reciter list style: '+token);
console.log('Warsh reciter directory: six external Warsh recordings listed; Hafs player remains blocked for Warsh.');
