const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function main() {
const root = path.resolve(__dirname, "..");
function readPack(relativePath, assignment) {
  const source = fs.readFileSync(path.join(root, relativePath), "utf8");
  const start = source.indexOf(assignment);
  const end = source.lastIndexOf(";");
  assert(start >= 0 && end > start, `Warsh tajweed data wrapper is invalid: ${relativePath}`);
  return JSON.parse(source.slice(start + assignment.length, end));
}
const pack = readPack("app/src/main/assets/js/warsh-tajweed-data.js", "window.NOOR_WARSH_TAJWEED=");
const givenPack = readPack("app/src/main/assets/js/given-warsh-tajweed-data.js", "window.NOOR_GIVEN_WARSH_TAJWEED=");
assert.deepEqual(givenPack, pack, "The isolated supplied-file snapshot must preserve the exact eight-rule map embedded in the supplied HTML reference.");

const sources = {
  kfgqpc: "https://raw.githubusercontent.com/thetruetruth/quran-data-kfgqpc/281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/data/warshData_v10.json",
  qte: "https://raw.githubusercontent.com/TheAbubakrAbu/Quran-Tajweed-Engine/edd7afc0551d4bbbb14416a661534f595c97bb67/data/qiraat/qiraah-warsh.json",
  qteAnnotations: "https://raw.githubusercontent.com/TheAbubakrAbu/Quran-Tajweed-Engine/edd7afc0551d4bbbb14416a661534f595c97bb67/data/tajweed-qiraat/warsh.json",
};
async function json(url) {
  const delays = [1000, 2000, 4000, 8000, 12000];
  let lastError;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "accept": "application/json", "cache-control": "no-cache" },
        signal: AbortSignal.timeout(30000),
      });
      if (response.ok) return await response.json();
      lastError = new Error(`HTTP ${response.status} ${response.statusText} from ${url}`);
      // Retry transient upstream failures; fail immediately for invalid URLs or missing pinned files.
      if (response.status !== 408 && response.status !== 429 && response.status < 500) break;
    } catch (error) {
      lastError = error;
    }
    if (attempt < delays.length) {
      console.warn(`Validation source temporarily unavailable (attempt ${attempt + 1}/${delays.length + 1}); retrying in ${delays[attempt]} ms: ${url}`);
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }
  }
  throw new Error(`Unable to fetch pinned validation source after retries: ${url}: ${lastError?.message || lastError}`);
}
const [appRows, qteSurahs, qteAnnotations] = await Promise.all([json(sources.kfgqpc), json(sources.qte), json(sources.qteAnnotations)]);
assert.deepEqual(pack, qteAnnotations, "The shipped Warsh annotations must exactly match the pinned upstream Warsh pack; no missing or invented ranges are allowed.");
const qteVerses = new Map();
for (const [surah, verses] of Object.entries(qteSurahs)) {
  for (const verse of verses) qteVerses.set(`${surah}:${verse.id}`, verse.text);
}
function words(text) {
  return String(text)
    .replace(/[\s\u00a0]+[٠-٩۰-۹0-9]+$/u, "")
    .trim()
    .split(/\s+/u)
    .filter(Boolean);
}
function letterCodepoints(word) {
  const chars = Array.from(word);
  const out = [];
  for (let i = 0; i < chars.length; i++) {
    const cp = chars[i].codePointAt(0);
    if ((cp >= 0x0621 && cp <= 0x063a) ||
        (cp >= 0x0641 && cp <= 0x064a) ||
        cp === 0x0671 || cp === 0x06d2 || cp === 0x06cc) {
      out.push(cp === 0x06d2 || cp === 0x06cc ? 0x064a : cp);
      continue;
    }
    // In this Warsh script, the hamza carried on tatweel is a separately indexed letter.
    if (cp === 0x0640 && (chars[i + 1] === "ٔ" || chars[i + 1] === "ٕ")) {
      out.push(0x0621);
      i++;
    }
  }
  return out;
}
assert.equal(pack.riwayah, "warsh", "The annotation pack must be Warsh only");
assert.equal(pack.version, 2, "Unexpected Warsh annotation pack version");
assert.equal(appRows.length, 6214, "KFGQPC Warsh verse count changed");
assert.equal(qteVerses.size, 6214, "QTE Warsh verse count changed");

let annotatedVerses = 0;
let annotatedWords = 0;
let annotationSpans = 0;
for (const row of appRows) {
  const key = `${row.sura_no}:${row.aya_no}`;
  const qteText = qteVerses.get(key);
  assert(qteText, `QTE source is missing verse ${key}`);
  const appWords = words(row.aya_text);
  const qteWords = words(qteText);
  assert.equal(appWords.length, qteWords.length, `Warsh word-token mismatch at ${key}`);

  const verseRules = pack.rules?.[String(row.sura_no)]?.[String(row.aya_no)] || {};
  if (Object.keys(verseRules).length) annotatedVerses++;
  for (const [wordKey, spans] of Object.entries(verseRules)) {
    const wordIndex = Number(wordKey); // Pack word slots are zero-based and include printed rub markers.
    assert(Number.isInteger(wordIndex) && wordIndex >= 0 && wordIndex < appWords.length,
      `Invalid word index at ${key}, slot ${wordKey}`);
    const appLetters = letterCodepoints(appWords[wordIndex]);
    const qteLetters = letterCodepoints(qteWords[wordIndex]);
    assert.deepEqual(appLetters, qteLetters, `Warsh letter alignment mismatch at ${key}, word slot ${wordKey}`);

    const occupied = new Set();
    for (const span of spans) {
      assert(Array.isArray(span) && span.length === 3, `Malformed annotation at ${key}, word slot ${wordKey}`);
      const [code, first, last] = span;
      assert(pack.legend.some(entry => entry.code === code), `Unknown Warsh color code ${code}`);
      assert(Number.isInteger(first) && Number.isInteger(last) && first >= 0 && last >= first && last < appLetters.length,
        `Annotation range is outside the matching Warsh word at ${key}, word slot ${wordKey}`);
      for (let i = first; i <= last; i++) {
        assert(!occupied.has(i), `Overlapping Warsh annotations at ${key}, word slot ${wordKey}, letter ${i}`);
        occupied.add(i);
      }
      annotationSpans++;
    }
    annotatedWords++;
  }
}
assert.equal(annotatedVerses, 4777, "Unexpected number of Warsh verses with annotations");
assert.equal(annotatedWords, 13366, "Unexpected number of Warsh words with annotations");
assert.equal(annotationSpans, 14139, "Unexpected number of Warsh annotation spans");
console.log(`Warsh Tajweed alignment PASS: ${appRows.length} verses, ${annotatedVerses} annotated verses, ${annotatedWords} words, ${annotationSpans} spans.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
