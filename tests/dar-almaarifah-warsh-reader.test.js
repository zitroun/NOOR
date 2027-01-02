const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("app/src/main/assets/index.html","utf8");
const reader=fs.readFileSync("app/src/main/assets/js/quran-reader.js","utf8");
const asset=fs.readFileSync("app/src/main/assets/js/dar-almaarifah-warsh-map.js","utf8");
assert(html.includes('src="js/dar-almaarifah-warsh-map.js"'),"Dar map asset must load before quran-reader.js");
const marker="window.NOOR_DAR_ALMAARIFAH_WARSH_MAP=",start=asset.indexOf(marker)+marker.length,end=asset.lastIndexOf(";");
assert(start>marker.length-1&&end>start,"Dar map asset is malformed");
const map=JSON.parse(asset.slice(start,end));
assert.equal(map.status,"partial-verified-evidence");
assert.equal(map.complete,false);
assert.equal(map.verifiedGlyphSpanCount,70);
assert.equal(map.locations.length,70);
const badal=map.locations.find(x=>x[6]==="r20"&&x[0]===2&&x[1]===31);
assert(badal,"Printed page-6 madd-badal example must be indexed");
assert.deepEqual(badal.slice(2,6),[1,1,1,"orange"]);
assert.equal(badal[8],"ءَادَمَ");
assert(reader.includes("state.tajweedPalette==='dar'"),"Dar palette must route through its independent renderer");
assert(reader.includes("renderDarAlMaarifahText(sourceText,text,surah,ayah)"),"Dar palette must use verified publisher glyph spans");
assert(reader.includes("loc[8]===sourcePart"),"Exact original Quran word text must match before coloring");
assert(reader.includes("split(/(\\s+)/u)") && reader.includes("/^\\s+$/u"),"Dar renderer must split on real whitespace; literal backslash-s prevents all word matches.");
assert(reader.includes("state.tajweedPalette==='qte'")&&reader.includes("state.tajweedPalette==='given'"),"QTE and supplied palettes must remain selectable independently");
const darRoute=reader.indexOf("if(state.edition==='warsh'&&state.tajweedPalette==='dar')return renderDarAlMaarifahText(sourceText,text,surah,ayah);"); const qteApply=reader.indexOf("applyWarshAnnotationMap(text,surah,ayah,marks);",reader.indexOf("function renderTajweedText")); assert(darRoute>=0&&qteApply>darRoute,"Dar renderer must short-circuit before independent QTE/given mappings");

assert(reader.includes("if(sourceClusters.filter(function(x){return x.letter}).length!==displayClusters.filter(function(x){return x.letter}).length)return esc(shownPart)"),"A changed display word with a different letter-cluster count must remain uncolored");
assert(reader.includes("var rule=loc?String(loc[6]):inference&&inference.rule"),"Verified publisher spans must override inferred locations");
assert(reader.includes("cluster.text.charAt(0)!==String(loc[9]).charAt(0)"),"A verified glyph span must match the expected base letter before coloring");
assert(reader.includes("data-dar-source=\"'+(loc?'verified':'inferred')+'\""),"Dar renderer must distinguish verified and inferred spans");
assert(reader.includes("categoryRules")&&reader.includes("window.NOOR_TAJWEED_ENGINE.tajweedSpans(sourceText")&&reader.includes("warshVerse[String(token.wordIndex)]"),"Full-edition inferred layer must combine the shared rule detector and Warsh annotation map");
assert(reader.includes("isDarRuleOn(rule)"),"Independent Dar al-Ma'arifah rule switches must be applied before rendering");
for(const loc of map.locations){
  assert.equal(loc.length,12,"Every verified glyph record must retain the 12-field production schema");
  assert(Number.isInteger(loc[0])&&loc[0]>=1&&loc[0]<=114,"Verified record must identify a valid surah");
  assert(Number.isInteger(loc[1])&&loc[1]>=1,"Verified record must identify a valid ayah");
  assert(Number.isInteger(loc[2])&&loc[2]>=0,"Verified record must identify a non-negative word index");
  assert(Number.isInteger(loc[3])&&loc[3]>=0&&Number.isInteger(loc[4])&&loc[4]>=loc[3],"Verified record must identify an ordered letter span");
  assert.equal(typeof loc[8],"string","Verified record must include the exact source word");
  assert.equal(typeof loc[9],"string","Verified record must include the expected letter text");
  assert.equal(typeof loc[7],"string","Verified record must include a human-readable rule label");
  assert(loc[11]===null||(Number.isInteger(loc[11])&&loc[11]>=1),"Optional printed line number must be null or a positive integer");
}

console.log("Dar al-Ma'arifah reader integration PASS: 70 verified glyph spans; exact-word and glyph guards; QTE and supplied palettes separate.");
