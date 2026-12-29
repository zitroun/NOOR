#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const p=path.join(__dirname,"..","docs","dar-almaarifah-example-location-candidates.json");
const d=JSON.parse(fs.readFileSync(p,"utf8"));
if(d.schemaVersion!==2||!Array.isArray(d.anchors)||!d.normalization||d.normalization.version!=="warsh-uthmani-token-normalization-v2")throw Error("Invalid normalized candidate index schema");
const ids=new Set(d.anchors.map(a=>a.ruleId));
for(let i=1;i<=28;i++){const id="r"+String(i).padStart(2,"0");if(!ids.has(id))throw Error("Missing rule anchor "+id);}
let n=0;
for(const a of d.anchors){
 if(!/^r(?:0[1-9]|1[0-9]|2[0-8])$/.test(a.ruleId))throw Error("Unknown rule "+a.ruleId);
 if(!Array.isArray(a.matches)||(!a.tableExample&&(!a.reason||a.matches.length!==0)))throw Error("Malformed anchor "+a.ruleId);
 if(a.matchCount!==a.matches.length)throw Error("Match count mismatch "+a.ruleId+"/"+a.tableExample);
 if(a.matches.length && a.candidateStatus!=="text-matches-pending-visual-verification")throw Error("Invalid candidate status "+a.ruleId);
 if(!a.matches.length && a.tableExample && a.candidateStatus!=="no-text-match")throw Error("Missing-match status mismatch "+a.ruleId);
 for(const m of a.matches){
  if(!Number.isInteger(m.printedPage)||m.printedPage<1||m.printedPage>604||m.pdfPage!==m.printedPage+2)throw Error("Page offset mismatch");
  if(!Number.isInteger(m.surah)||m.surah<1||m.surah>114||!Number.isInteger(m.ayah)||m.ayah<1||m.wordStart0<0||m.wordEnd0<m.wordStart0)throw Error("Invalid verse/word coordinate");
  if((m.lineStart==null)!==(m.lineEnd==null)||(m.lineStart!=null&&(!Number.isInteger(m.lineStart)||!Number.isInteger(m.lineEnd)||m.lineStart<1||m.lineStart>m.lineEnd)))throw Error("Invalid verse line range");
  if(!Number.isInteger(m.sourceVerseId)||m.letterSpanVerified!==false||m.publisherColorVerified!==false)throw Error("Publisher verification flags must remain false");
  if(m.candidateStatus!=="text-match-pending-rule-and-page-verification")throw Error("Unreviewed occurrence was accidentally promoted");
  n++;
 }
}
if(n!==d.coverage.totalPhraseMatches)throw Error("Coverage total mismatch");
const expected={"r05|من بعد":85,"r13|الذكرين":2,"r15|يا أيها":142,"r17|العالمين":61,"r21|يلهث ذلك":1,"r22|قل رب":3};
for(const [key,count] of Object.entries(expected)){const [id,example]=key.split("|");const a=d.anchors.find(x=>x.ruleId===id&&x.tableExample===example);if(!a||a.matchCount!==count)throw Error("Normalization regression "+key);}
console.log("PASS: 28 rule IDs represented; "+d.anchors.length+" transcription anchors and "+n+" normalized text phrase candidates.");
console.log("PASS: page/PDF offsets and source verse IDs validate; every letter span and publisher color remains explicitly unverified.");
console.log("PASS: regression anchors cover dagger-alif, joined يا أيها, ذلك, والذكرين, and expanded phrase matches.");
