#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const p=path.join(__dirname,"..","docs","dar-almaarifah-example-location-candidates.json");
const d=JSON.parse(fs.readFileSync(p,"utf8"));
if(d.schemaVersion!==1||!Array.isArray(d.anchors))throw Error("Invalid candidate index schema");
let n=0;
for(const a of d.anchors){
 if(!/^r(?:0[1-9]|1[0-9]|2[0-8])$/.test(a.ruleId))throw Error("Unknown rule "+a.ruleId);
 if((!a.tableExample&&(!a.reason||a.matches.length!==0))||!Array.isArray(a.matches))throw Error("Malformed anchor "+a.ruleId);
 if(a.matchCount!==a.matches.length)throw Error("Match count mismatch "+a.ruleId+"/"+a.tableExample);
 for(const m of a.matches){
  if(m.printedPage<1||m.printedPage>604||m.pdfPage!==m.printedPage+2)throw Error("Page offset mismatch");
  if(m.surah<1||m.surah>114||m.ayah<1||m.wordStart0<0||m.wordEnd0<m.wordStart0)throw Error("Invalid verse/word coordinate");
  if((m.lineStart==null)!==(m.lineEnd==null)||(m.lineStart!=null&&m.lineStart>m.lineEnd))throw Error("Invalid verse line range");
  if(m.letterSpanVerified!==false||m.publisherColorVerified!==false)throw Error("Unverified letter/color flags must remain false");
  n++;
 }
}
console.log("PASS: "+d.anchors.length+" example anchors, "+n+" verse/word candidates across 604 printed pages.");
console.log("PASS: every record retains PDF-page offset and explicitly unverified letter/color status.");
