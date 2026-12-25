'use strict';
const fs=require('fs');
const reader=fs.readFileSync('app/src/main/assets/js/quran-reader.js','utf8');
const css=fs.readFileSync('app/src/main/assets/app.css','utf8');
for(const token of [
 "quranSettingsNav.querySelectorAll('[data-quran-settings-target]')",
 "button.addEventListener('click',function(){switchQuranSettingsTab",
 "button.addEventListener('keydown'",
 "readingEmpty=document.createElement('div')",
 "اختاري رواية من تبويب",
 "quranSettingsReadTools.hidden=isDownload;",
 "button.disabled=false;",
 "if(readingEmpty)readingEmpty.hidden=!!state.rows.length"
]) if(!reader.includes(token)) throw new Error('Missing functional settings behavior: '+token);
if(reader.includes("if(!isDownload&&!state.rows.length){if(notify)toast('حمّلي رواية حفص أو ورش أولاً لتفعيل هذه الإعدادات')"))
 throw new Error('Settings tabs must not force users back to Downloads before they can explore settings.');
if(!css.includes('.quran-settings-empty-state[hidden]{display:none!important}'))
 throw new Error('Pre-download settings hint must hide after edition download.');
console.log('Quran settings tabs: enabled before download, keyboard accessible, and state-aware.');
