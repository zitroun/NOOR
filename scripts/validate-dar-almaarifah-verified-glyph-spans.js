#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const p=path.join(__dirname,"..","docs","dar-almaarifah-warsh-verified-glyph-spans.json");
const d=JSON.parse(fs.readFileSync(p,"utf8"));
if(d.schema!=="dar-almaarifah-warsh-verified-glyph-spans-v1")throw Error("Invalid verified glyph-span schema");
if(d.status!=="partial-manual-glyph-verification")throw Error("This evidence file must remain partial until full approval");
if(d.verifiedGlyphSpanCount!==70||!Array.isArray(d.disputedCandidates)||d.disputedCandidates.length!==1)throw Error("Expected 70 verified spans plus one separately disputed r20 candidate");
if(d.disputedCandidates.some(x=>x.ruleId!=="r20"||x.status!=="disputed-not-verified"||x.letterSpanVerified!==false||x.publisherColorVerified!==false))throw Error("Disputed r20 candidates must never enter the verified layer");
const r20Iman=d.disputedCandidates.find(x=>x.surah===2&&x.ayah===92);
if(!r20Iman||r20Iman.possibleLetterIndex0!==null||r20Iman.chartColorFamily!=="orange"||r20Iman.observedColorFamily!=="orange")throw Error("Page 14 r20 glyph boundary and colour conflict must remain unresolved");
const r20Adam=d.locations.find(x=>x.ruleId==="r20"&&x.surah===2&&x.ayah===30&&x.printedPage===6);
if(!r20Adam||r20Adam.wordIndex0!==1||r20Adam.letterIndexStart0!==1||r20Adam.letterText!=="ا"||r20Adam.colorFamily!=="orange")throw Error("The visually checked printed-page-6 madd-badal example must be orange at the verified alif");
if(d.locations.some(x=>x.ruleId==="r20"&&x.colorFamily!=="orange"))throw Error("All verified madd-badal examples must use the printed orange example color");

const expected=[
["r13",6,144,147,2,9,0,"ا","deep_magenta","آٰلذَّكَرَيْنِ"],
["r01",6,144,147,2,9,1,"ل","gray","آٰلذَّكَرَيْنِ"],
["r13",6,145,147,4,7,0,"ا","deep_magenta","آٰلذَّكَرَيْنِ"],
["r01",6,145,147,4,7,1,"ل","gray","آٰلذَّكَرَيْنِ"],
["r24",2,32,6,8,15,4,"ر","dark_blue","وَالَارْضِ"],
["r27",2,32,6,8,15,5,"ض","dark_blue","وَالَارْضِ"],
["r27",2,120,19,4,4,1,"ق","dark_blue","حَقَّ"],
["r27",9,122,206,11,7,2,"ط","dark_blue","يَقْطَعُونَ"],
["r28",9,122,206,11,7,1,"ق","light_blue","يَقْطَعُونَ"],
["r21",33,13,419,10,1,3,"ت","light_gray","قَالَت"],
["r27",33,13,419,10,2,0,"ط","dark_blue","طَّآئِفَةٞ"],
["r22",21,4,322,7,0,1,"ل","light_gray","قُل"],
["r24",21,4,322,7,1,0,"ر","dark_blue","رَّبِّے"],
["r02",2,146,23,2,1,1,"ن","gray","مِن"],
["r24",2,146,23,3,2,0,"ر","dark_blue","رَّبِّكَۖ"],
["r14",2,89,14,5,17,2,"ا","pink","يَّشَآءُ"],
["r15",2,20,4,8,0,0,"ي","pink","يَٰٓأَيُّهَا"],
["r03",2,24,5,2,9,1,"ن","green","مِن"],
["r08",105,4,601,null,0,5,"م","green","تَرْمِيهِم"],
["r12",26,1,367,3,0,1,"سم","deep_magenta","طَسِٓمِّٓۖ"],
["r12",28,1,385,10,0,1,"سم","deep_magenta","طَسِٓمِّٓۖ"],
["r11",2,25,5,6,11,2,"م","green","فَأَمَّا"],
["r11",2,25,5,7,19,2,"م","green","وَأَمَّا"],
["r05",2,26,5,10,4,1,"نۢ","green","مِنۢ"],
["r07",2,28,5,14,4,0,"م","green","مَّا"],
["r16",2,25,5,9,37,1,"ه","pink","بِهِۦٓ"],
["r16",2,26,5,10,11,1,"ه","pink","بِهِۦٓ"],
["r19",2,24,5,3,25,1,"ه","yellow","بِهِۦ"],
["r19",2,25,5,8,30,1,"ه","yellow","بِهِۦ"],
["r19",2,25,5,8,33,1,"ه","yellow","بِهِۦ"],
["r19",2,26,5,10,6,4,"ه","yellow","مِيثَٰقِهِۦ"],
["r10",2,24,5,1,5,1,"ن","green","أَنَّ"],
["r10",2,24,5,1,7,1,"ن","green","جَنَّٰتٖ"],
["r10",2,25,5,5,1,1,"ن","green","إِنَّ"],
["r10",2,25,5,6,16,1,"ن","green","أَنَّهُ"],
["r10",2,28,5,15,12,5,"ن","green","فَسَوّ۪يٰهُنَّ"],
["r17",2,121,19,6,10,5,"ي","orange","اَ۬لْعَٰلَمِينَۖ"],
["r18",106,5,602,5,2,1,"و","orange","خَوْفٍۖ"],
["r04",4,170,105,5,40,0,"يّ","green","يَّكُونَ"],
["r26",2,25,5,5,2,2,"ل","dark_blue","اَ۬للَّهَ"],
["r06",2,78,12,4,8,1,"ن","black","مِنْ"],
["r09",1,7,1,8,2,4,"م","black","عَلَيْهِمْ"],
["r23",52,31,525,2,3,1,"ل","black","بَل"],
["r25",2,119,19,3,30,3,"ر","black","نَصِيرٍۖ"],
["r10",103,1,601,null,1,1,"ن","green","إِنَّ"],
["r01",103,2,601,null,1,1,"ل","gray","اَ۬لذِينَ"],
["r27",103,2,601,null,4,2,"ص","dark_blue","اُ۬لصَّٰلِحَٰتِ"],
["r27",103,2,601,null,6,4,"ق","dark_blue","بِالْحَقِّ"],
["r27",103,3,601,null,1,3,"ص","dark_blue","بِالصَّبْرِ"],
["r10",104,3,601,null,1,1,"ن","green","أَنَّ"],
["r16",104,3,601,null,2,3,"ه","pink","مَالَهُۥٓ"],
["r05",104,4,601,null,1,2,"نۢ","green","لَيُنۢبَذَنَّ"],
["r10",104,4,601,null,1,5,"ن","green","لَيُنۢبَذَنَّ"],
["r27",104,4,601,null,3,3,"ط","dark_blue","اِ۬لْحُطَمَةِۖ"],
["r26",104,6,601,null,1,2,"ل","dark_blue","اُ۬للَّهِ"],
["r10",104,8,601,null,0,1,"ن","green","إِنَّهَا"],
["r07",104,8,601,null,2,0,"م","green","مُّوصَدَةٞ"],
["r04",104,9,601,null,2,0,"م","green","مُّمَدَّدَةٍۖ"],
["r27",105,3,601,null,2,0,"ط","dark_blue","طَيْراً"],
["r03",105,4,601,null,2,1,"ن","green","مِّن"],
["r04",105,4,601,null,2,0,"م","green","مِّن"],
["r04",105,5,601,null,2,0,"م","green","مَّاكُولٖۖ"],
["r01",106,2,602,null,2,1,"ل","gray","اَ۬لشِّتَآءِ"],
["r01",106,2,602,null,3,2,"ل","gray","وَالصَّيْفِۖ"],
["r27",106,4,602,null,1,1,"ط","dark_blue","أَطْعَمَهُم"],
["r07",106,4,602,null,2,0,"م","green","مِّن"],
["r03",106,4,602,null,2,1,"ن","green","مِّن"],
["r07",106,5,602,null,1,0,"م","green","مِّنْ"],
["r06",106,5,602,null,1,1,"ن","black","مِّنْ"],
["r20",2,30,6,4,1,1,"ا","orange","ءَادَمَ"]
];
if(!Array.isArray(d.locations)||d.locations.length!==expected.length||d.verifiedGlyphSpanCount!==expected.length)throw Error("Expected "+expected.length+" manually verified glyph spans");
for(let i=0;i<expected.length;i++){
 const e=expected[i],m=d.locations[i];
 const got=[m.ruleId,m.surah,m.ayah,m.printedPage,m.lineNumber,m.wordIndex0,m.letterIndexStart0,m.letterText,m.colorFamily,m.wordText];
 if(JSON.stringify(got)!==JSON.stringify(e))throw Error("Glyph verification regression at record "+(i+1)+": "+JSON.stringify(got));
 if(Object.prototype.hasOwnProperty.call(m,"wordIndexEnd0")||!Number.isInteger(m.letterIndexEnd0))throw Error("Invalid letter-index fields at record "+(i+1));
 if(m.pdfPage!==m.printedPage+2||m.letterIndexEnd0<m.letterIndexStart0||m.letterSpanVerified!==true||m.publisherColorVerified!==true)throw Error("Invalid visual evidence metadata at record "+(i+1));
}
if(JSON.stringify(d.source.reviewedPrintedPages)!==JSON.stringify([1,4,5,6,12,14,19,23,105,147,206,322,367,385,419,525,601,602]))throw Error("Unexpected manually reviewed page set");
if(d.locations[18].candidateLineStart!==15||d.locations[18].lineNumber!==null)throw Error("Special-page row uncertainty must remain explicit");
if(new Set(d.locations.map(x=>x.ruleId)).size!==28)throw Error("Expected 27 represented rule IDs");
console.log("PASS: "+expected.length+" visually verified glyph spans across 18 printed pages and all 28 rule IDs.");
console.log("PASS: the page-14 r20 candidate remains excluded because its exact letter boundary is unresolved.");
console.log("PASS: evidence remains partial and cannot satisfy final 604-page approval.");
