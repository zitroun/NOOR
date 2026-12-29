#!/usr/bin/env node
"use strict";

// Validates the recovered madd-arid candidate set against the pinned Warsh text.
// This verifies text/page/verse anchors only; it does not certify letter colours.
const SOURCE = "https://raw.githubusercontent.com/thetruetruth/quran-data-kfgqpc/281dbbe8eed1370daa5a023b6cd81655cbfd6473/warsh/data/warshData_v10.json";

function normalizeArabic(value) {
  return String(value)
    .normalize("NFKD")
    .replace(/\u0670/g, "ا") // preserve alif khanjariyya as an alif for this search
    .replace(/[\u064B-\u065F\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[\s\u00a0ـ]/g, "");
}

async function main() {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error("Pinned Warsh text source HTTP " + response.status);
  const rows = await response.json();
  if (rows.length !== 6214) throw new Error("Expected 6,214 Warsh ayah rows; got " + rows.length);

  const hits = [];
  for (const verse of rows) {
    const words = String(verse.aya_text)
      .replace(/[\s\u00a0]+[٠-٩۰-۹0-9]+$/u, "")
      .trim()
      .split(/\s+/u);
    for (let wordIndex0 = 0; wordIndex0 < words.length; wordIndex0++) {
      if (!normalizeArabic(words[wordIndex0]).includes("العالمين")) continue;
      const printedPage = Number(String(verse.page).split("-")[0]);
      if (!Number.isInteger(printedPage) || printedPage < 1 || printedPage > 604) {
        throw new Error("Invalid printed page for " + verse.sura_no + ":" + verse.aya_no);
      }
      hits.push({
        surah: verse.sura_no,
        ayah: verse.aya_no,
        printedPage,
        pdfPage: printedPage + 2,
        lineStart: verse.line_start,
        lineEnd: verse.line_end,
        wordIndex0,
        isLastWord: wordIndex0 === words.length - 1
      });
    }
  }

  if (hits.length !== 61) throw new Error("Expected 61 العالمين candidates; got " + hits.length);
  if (!hits.every(hit => hit.isLastWord)) throw new Error("A candidate is not the final word of its ayah");
  console.log("Dar Al-Maarifah / Warsh madd-arid candidate validation PASS: 6,214 verses; 61 العالمين occurrences; all 61 end their ayah.");
  console.log("Note: only printed pages 1 and 7 have been visually sampled at the ending madd letter; the other 59 still require visual review.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
