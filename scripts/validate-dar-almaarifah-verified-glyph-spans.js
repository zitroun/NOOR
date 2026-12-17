#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const p=path.join(__dirname,"..","docs","dar-almaarifah-warsh-verified-glyph-spans.json");
const d=JSON.parse(fs.readFileSync(p,"utf8"));
if(d.schema!=="dar-almaarifah-warsh-verified-glyph-spans-v1")throw Error("Invalid verified glyph-span schema");
if(d.status!=="partial-manual-glyph-verification")throw Error("This evidence file must remain partial until full approval");
if(!Array.isArray(d.locations)||d.locations.length!==4||d.verifiedGlyphSpanCount!==4)throw Error("Expected exactly four manually verified glyph spans");
const expected=[
 ["r13",144,2,9,0,"ا","deep_magenta"],
 ["r01",144,2,9,1,"ل","gray"],
 ["r13",145,4,7,0,"ا","deep_magenta"],
 ["r01",145,4,7,1,"ل","gray"]
];
for(let i=0;i<expected.length;i++){
 const e=expected[i],m=d.locations[i];
 const got=[m.ruleId,m.ayah,m.lineNumber,m.wordIndex0,m.letterIndexStart0,m.letterText,m.colorFamily];
 if(JSON.stringify(got)!==JSON.stringify(e))throw Error("Glyph verification regression at record "+(i+1)+": "+JSON.stringify(got));
 if(m.printedPage!==147||m.pdfPage!==149||m.surah!==6||m.letterIndexEnd0!==m.letterIndexStart0||m.letterSpanVerified!==true||m.publisherColorVerified!==true)throw Error("Invalid visual evidence metadata at record "+(i+1));
 if(m.wordText!=="آٰلذَّكَرَيْنِ")throw Error("Unexpected source word at record "+(i+1));
}
console.log("PASS: 4 visually verified glyph spans across two instances on printed page 147.");
console.log("PASS: the evidence remains explicitly partial and cannot satisfy final 604-page approval.");
