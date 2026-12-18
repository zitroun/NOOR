const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("app/src/main/assets/index.html","utf8");
const reader=fs.readFileSync("app/src/main/assets/js/quran-reader.js","utf8");
const generator=fs.readFileSync("scripts/build-warsh-letter-map.js","utf8");
const mapPath="app/src/main/assets/js/warsh-letter-map.js";
assert(html.includes('src="js/warsh-letter-map.js"'),"Generated Warsh map must be loaded by the reader");
assert(generator.includes("not Dar Al-Ma'arifah"),"Generator must preserve source provenance");
assert(generator.includes("locations.push(["),"Generator must emit word/letter locations");
if(!fs.existsSync(mapPath))throw Error("Generated Warsh letter map is missing; run scripts/build-warsh-letter-map.js first");
const source=fs.readFileSync(mapPath,"utf8"),marker="window.NOOR_WARSH_LETTER_MAP=",start=source.indexOf(marker),end=source.lastIndexOf(";");
assert(start>=0&&end>start,"Generated map wrapper is invalid");
const map=JSON.parse(source.slice(start+marker.length,end));
assert.equal(map.schema,"noor.warsh-letter-map.v1");
assert.equal(map.verseCount,6214);
assert.equal(map.printedPageCount,604);
assert.equal(map.locationCount,14139);
assert.equal(map.locations.length,14139);
assert.equal(map.darAlMaarifah28RuleMapStatus,"not-yet-verified");
const pages=new Set(),codes=new Set();
function extractLetters(word){const chars=Array.from(String(word)),out=[];for(let i=0;i<chars.length;i++){const n=chars[i].codePointAt(0);if((n>=0x0621&&n<=0x063a)||(n>=0x0641&&n<=0x064a)||n===0x0671||n===0x06d2||n===0x06cc){out.push(chars[i]);continue}if(n===0x0640&&(chars[i+1]==="ٔ"||chars[i+1]==="ٕ"))out.push(chars[i]+chars[++i])}return out}
for(const row of map.locations){
 assert.equal(row.length,12);
 const [pageStart,pageEnd,lineStart,lineEnd,surah,ayah,wordIndex,first,last,code,word,letters]=row;
 assert(Number.isInteger(pageStart)&&pageStart>=1&&pageStart<=604&&Number.isInteger(pageEnd)&&pageEnd>=pageStart&&pageEnd<=604,"Page range outside 604-page edition: "+JSON.stringify({pageStart,pageEnd,lineStart,lineEnd,surah,ayah,wordIndex,code}));
 assert(surah>=1&&surah<=114&&ayah>=1,"Invalid surah/ayah");
 assert(wordIndex>=0&&first>=0&&last>=first,"Invalid word/letter offsets");
 const extracted=extractLetters(word);assert(word&&letters&&last<extracted.length,"Mapped letter offsets exceed the extracted word");assert.equal(letters,extracted.slice(first,last+1).join(""),"Mapped letter text does not match the indexed letter offsets");
 assert(map.legend[code],"Missing rule legend entry");
 for(let p=pageStart;p<=pageEnd;p++)pages.add(p);codes.add(code);
}
assert.equal(codes.size,8,"Expected eight independent QTE annotation families");
assert.equal(pages.size,603,"Expected Warsh annotations on 603 of 604 printed Quran pages");
assert(!pages.has(1),"Page 1 is expected to contain no indexed Warsh annotation spans");
for(let page=2;page<=604;page++)assert(pages.has(page),"Warsh annotation page coverage gap: "+page);
assert(reader.includes("window.NOOR_WARSH_TAJWEED"),"Reader's current independent annotation source is missing");
console.log("Warsh letter-map contract PASS: "+map.locationCount+" spans across "+pages.size+" printed pages; 8 QTE families; Dar Al-Ma'arifah remains explicitly unverified.");
