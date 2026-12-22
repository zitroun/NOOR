# NOOR Quran Tajweed Source Data Contract

The reader supports three deliberately isolated color sources:

- `qte`: the existing QTE engine/Warsh annotation package.
- `dar`: Dar Al-Ma'arifah Warsh annotations, only when a verified page/ayah/UTF-16 span map is shipped.
- `file`: annotations extracted from the user-supplied Quran package, only when an explicit color map is present.

## Browser globals

A Dar Al-Ma'arifah data bundle may define `window.NOOR_DAR_ALMAARIFAH_TAJWEED`.
A supplied-file color bundle may define `window.NOOR_FILE_TAJWEED`.

Both use this shape:

```js
{
  version: 1,
  source: "dar-almaarifah-warsh" /* or "supplied-file" */,
  riwayah: "warsh",
  coordinateSystem: "ayah-utf16",
  legend: [{ rule: "rule-id", label: "Arabic rule name", color: "#RRGGBB" }],
  rules: {
    "surah-number": {
      "ayah-number": [
        { start: 0, end: 3, rule: "rule-id" }
      ]
    }
  }
}
```

Offsets are zero-based UTF-16 code-unit ranges against the exact ayah text delivered by the selected Quran edition, with `end` exclusive. A mapping must be generated and validated against the exact text/font edition before it is enabled. Each legend entry must provide an exact six-digit hexadecimal `color`; the reader validates the bundle version, coordinate system, riwayah, and legend before enabling it. The reader must not infer publisher positions from QTE tags, generic tajweed heuristics, word alignment, or approximate image components.

## Current data status

- QTE is the only source currently wired to a real annotation dataset.
- The Dar Al-Ma'arifah audit contains a printed legend and image-component/line-band extraction, but not a verified complete ayah/letter map. The 28-rule inventory still needs confirmation against the publisher's original explanatory pages.
- The supplied `quran-android-3-6-5.apk` contains `word_alignment.db` with `sura`, `ayah`, `audio_word_number`, and `glyph_word_numbers`. This is word/audio alignment, not a tajweed color annotation table.

The UI therefore keeps Dar and supplied-file sources visible but unavailable until their real annotation bundles pass validation. It must never silently substitute QTE colors.
