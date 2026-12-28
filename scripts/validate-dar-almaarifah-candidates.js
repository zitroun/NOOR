const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const file = path.join(root, "data/dar-almaarifah-warsh-28-anchor-review.csv");
const lines = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/);
const header = lines.shift().split(",");
const expected = [
  "rule_id", "table_example", "printed_page", "pdf_page", "surah_no",
  "surah_name", "ayah", "line_start_candidate", "line_end_candidate",
  "word_start0", "word_end0", "page_color_components", "line_band_count",
  "review_status", "notes"
];
assert.deepEqual(header, expected, "Dar audit CSV schema changed");

const rows = lines.map((line, index) => {
  const cells = line.split(",");
  assert.equal(cells.length, header.length, `Malformed CSV row ${index + 2}`);
  return Object.fromEntries(header.map((key, i) => [key, cells[i]]));
});
assert.equal(rows.length, 30, "Expected 30 candidate example rows");
const ids = new Set(rows.map(row => row.rule_id));
assert.equal(ids.size, 28, "Expected the 28 publisher rule identifiers r01-r28");
for (let i = 1; i <= 28; i++) {
  assert(ids.has(`r${String(i).padStart(2, "0")}`), `Missing audit identifier r${i}`);
}

let positioned = 0;
for (const row of rows) {
  assert.notEqual(row.review_status, "متحقق بصرياً",
    `Unreviewed source data must not be promoted as visually verified: ${row.rule_id}`);
  if (!row.printed_page) {
    assert(["r16", "r17", "r19"].includes(row.rule_id),
      `Unexpected unindexed example ${row.rule_id}`);
    continue;
  }
  const page = Number(row.printed_page);
  const pdfPage = Number(row.pdf_page);
  const lineStart = Number(row.line_start_candidate);
  const lineEnd = Number(row.line_end_candidate);
  const wordStart = Number(row.word_start0);
  const wordEnd = Number(row.word_end0);
  assert(Number.isInteger(page) && page >= 1 && page <= 604, `Invalid printed page: ${row.rule_id}`);
  assert.equal(pdfPage, page + 2, `PDF/printed page offset mismatch: ${row.rule_id}`);
  assert(Number.isInteger(lineStart) && lineStart >= 1 && lineStart <= 15, `Invalid candidate line start: ${row.rule_id}`);
  assert(Number.isInteger(lineEnd) && lineEnd >= lineStart && lineEnd <= 15, `Invalid candidate line end: ${row.rule_id}`);
  assert(Number.isInteger(wordStart) && wordStart >= 0 && Number.isInteger(wordEnd) && wordEnd >= wordStart,
    `Invalid candidate word range: ${row.rule_id}`);
  positioned++;
}
assert.equal(positioned, 27, "Expected 27 candidate positions and 3 unindexed examples");

// This audit file is evidence-tracking only. It must never be mistaken for a
// production letter-span dataset or used to colour Quran text automatically.
const productionMap = path.join(root, "app/src/main/assets/js/dar-almaarifah-warsh-data.js");
assert(!fs.existsSync(productionMap),
  "Do not add publisher colouring data until every span is visually reviewed against the Warsh print source");

console.log(`Dar al-Ma'arifah audit PASS: 28 rule IDs, ${positioned} candidate positions, 3 unindexed examples; zero promoted to production colouring.`);
