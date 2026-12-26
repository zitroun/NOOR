#!/usr/bin/env node
"use strict";
// Generates a page/line/surah/ayah/word/letter index for independent Warsh QTE annotations.
// This is NOT the Dar Al-Ma'arifah publisher's 28-rule map.
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const packPath=path.join(root,"app/src/main/assets/js/warsh-tajweed-data.js");
const outPath=path.join(root,"app/src/main/assets/js/warsh-letter-map.js");
const vendoredPath=path.join(root,"scripts/vendor/warshData_v10.json");
const source="https://raw.githubusercontent.com/thetruetruth/quran-data-kfgqpc/281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/data/warshData_v10.json";
const meta={m:["khilaf_harf","الحرف المخالف لحفص","--warsh-khilaf"],b:["idgham","الإدغام","--warsh-idgham"],r:["taqlil","التقليل","--warsh-taqlil"],c:["madd_badal","مد البدل","--warsh-badal"],g:["raa_muraqqaqah","الراء المرققة","--warsh-raa"],l:["lam_mughallazah","اللامات المغلظة","--warsh-lam"],y:["madd_leen","مد اللين","--warsh-leen"],o:["silah_meem","صلة ميم الجمع","--warsh-meem"]};
function words(t){return String(t).replace(/[\s\u00a0]+[٠-٩۰-۹0-9]+$/u,"").trim().split(/\s+/u).filter(Boolean)}
function letters(w){const c=Array.from(w),a=[];for(let i=0;i<c.length;i++){const n=c[i].codePointAt(0);if((n>=0x0621&&n<=0x063a)||(n>=0x0641&&n<=0x064a)||n===0x0671||n===0x06d2||n===0x06cc){a.push(c[i]);continue}if(n===0x0640&&(c[i+1]==="ٔ"||c[i+1]==="ٕ"))a.push(c[i]+c[++i])}return a}
async function main(){
 const raw=fs.readFileSync(packPath,"utf8"),mark="window.NOOR_WARSH_TAJWEED=",i=raw.indexOf(mark),j=raw.lastIndexOf(";");
 if(i<0||j<=i)throw Error("Invalid Warsh annotation pack");
 const pack=JSON.parse(raw.slice(i+mark.length,j)),res=await fetch(source);
 if(!res.ok)throw Error("KFGQPC source HTTP "+res.status);
 let rows;if(fs.existsSync(vendoredPath)){rows=JSON.parse(fs.readFileSync(vendoredPath,"utf8"));}else{const res=await fetch(source);if(!res.ok)throw Error("KFGQPC source HTTP "+res.status);rows=await res.json();}if(rows.length!==6214||pack.riwayah!=="warsh")throw Error("Unexpected Warsh source");
 const locations=[],counts={};
 for(const row of rows){const rules=pack.rules?.[String(row.sura_no)]?.[String(row.aya_no)]||{},ws=words(row.aya_text);
  for(const [wk,spans] of Object.entries(rules)){const wi=Number(wk),word=ws[wi];if(!Number.isInteger(wi)||!word)throw Error("Word alignment "+row.sura_no+":"+row.aya_no+":"+wk);const ls=letters(word);
   for(const span of spans){const [code,first,last]=span,m=meta[code];if(!m||!ls[first]||!ls[last]||last<first)throw Error("Letter span "+row.sura_no+":"+row.aya_no);const pageParts=String(row.page||"").split("-").map(Number);const pageStart=pageParts[0],pageEnd=pageParts[1]||pageStart;if(!Number.isInteger(pageStart)||!Number.isInteger(pageEnd)||pageStart<1||pageEnd>604||pageEnd<pageStart)throw Error("Invalid printed page range "+row.page+" at "+row.sura_no+":"+row.aya_no);locations.push([pageStart,pageEnd,+row.line_start||0,+row.line_end||0,+row.sura_no,+row.aya_no,wi,first,last,code,word,ls.slice(first,last+1).join("")]);counts[m[0]]=(counts[m[0]]||0)+1}
  }
 }
 if(locations.length!==14139)throw Error("Expected 14139 spans; got "+locations.length);
 const payload={schema:"noor.warsh-letter-map.v1",edition:"Warsh KFGQPC warshData_v10",editionSource:source,annotationSource:"Quran Tajweed Engine — independent source, not Dar Al-Ma'arifah",annotationVersion:pack.version,verseCount:rows.length,printedPageCount:604,locationCount:locations.length,locationColumns:["pageStart","pageEnd","lineStart","lineEnd","surah","ayah","wordIndex0","letterStart0","letterEnd0","ruleCode","wordText","letterText"],legend:Object.fromEntries(pack.legend.map(x=>[x.code,{rule:x.rule,arabic:x.arabic,colorToken:meta[x.code][2]}])),countsByRule:counts,darAlMaarifah28RuleMapStatus:"not-yet-verified",darAlMaarifahLocations:[],locations};
 fs.writeFileSync(outPath,"/* Generated during build. QTE locations are not publisher-matched. */\nwindow.NOOR_WARSH_LETTER_MAP="+JSON.stringify(payload)+";\n");
 console.log("Warsh letter index PASS: "+rows.length+" verses; "+locations.length+" spans; 604-page edition.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
