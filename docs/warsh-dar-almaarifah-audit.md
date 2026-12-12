# Warsh (al-Azraq) / Dar Al-Ma'arifah Tajweed audit

Status: in progress. This document deliberately separates verified printed-mushaf observations from the QTE annotation pack shipped in NOOR.

## Scope

- Riwayah: Warsh 'an Nafi', tariq al-Azraq.
- Printed reference: Dar Al-Ma'arifah, 604-page colour Tajweed mushaf, edition 1436 H.
- The 8 QTE annotation classes are not the publisher's 28 Tajweed rules and must not be treated as a complete rule inventory or as a verified colour mapping.

## Directly observed in the Warsh printed reference

| Printed page | Observation | Audit status |
|---|---|---|
| 263 | Warsh page image/text identifies the printed mushaf and shows multiple Tajweed colours (green, blue, pink, orange, black, grey). | Visual category presence confirmed; exact per-letter mapping not fully transcribed. |
| 267 | Printed key names: madd 6 counts laziman; madd 4 or 5; madd 2; madd 2 counts laziman; ikhfa and ghunnah locations; iqlab; idgham with ghunnah; idgham without ghunnah; tafkhim; qalqalah. | Ten printed key labels transcribed; the complete 28-rule explanation remains to be recovered. |
| 591 | Printed key: red = madd 2 counts laziman; pink = madd 4 or 6; yellow = madd 2/4/6; blue = ikhfa/ghunnah locations; green = izhar; black = iqlab; light blue = qalqalah; light green = tafkhim. | Page-specific key transcribed; do not assume this collapses all other page variants or all 28 sub-rules. |

## Publisher-level description

Dar Al-Ma'arifah's general description says the system uses red shades for madd locations, green for ghunnah locations, blue for articulation/phonetic qualities, and grey for material not pronounced; it states that 28 rules are applied during recitation and explained at the end of the mushaf. The Warsh page keys above show more granular colours/categories. This apparent difference must be resolved against the exact Warsh edition's final explanatory pages before defining a universal palette.

## Current NOOR data — not publisher-verified

The bundled QTE pack contains these eight classes:

1. Letter differing from Hafs
2. Idgham
3. Taqlil
4. Madd al-badal
5. Light (muraqqaq) ra
6. Heavy (mughallaz) lam
7. Madd al-lin
8. Silat mim al-jam'

They are sourced from Qiraat Tajweed Engine and aligned against the KFGQPC Warsh text. That validation proves data/text alignment only; it does not prove that these annotations are the Dar Al-Ma'arifah 28 rules or that their current CSS colours match the printed mushaf.

## Safe implementation policy

- Keep the generic heuristic engine disabled for Warsh.
- Keep the QTE layer explicitly labelled as QTE and not Dar Al-Ma'arifah.
- Do not remap QTE classes to publisher colours by similarity of names.
- For each publisher rule, record: rule definition, Warsh al-Azraq condition, exact surah/ayah/word/letter/page, printed colour/shade, evidence image/PDF page, reviewer status.
- Only enable a publisher-matched colour after checking the original Warsh page and the publisher's end-of-mushaf explanation. Unresolved cases remain uncoloured.

## Sources

- Dar Al-Ma'arifah publisher description: https://www.dar-al-maarifah.com/arabic/intro_ar.html
- Warsh PDF page index and edition metadata (604 pages, al-Azraq, 1436 H): https://ar.assabile.com/telecharger-le-coran-pdf/tajwid-warsh
- Warsh printed page 263: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/sourates/015-al-hijr-tajwid-warsh.pdf#page=2
- Warsh printed page 267: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/sourates/015-al-hijr-tajwid-warsh.pdf#page=6
- Warsh printed page 591: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/sourates/087-al-ala-tajwid-warsh.pdf#page=1
- Publisher's Warsh description of the three principal colour families and 28 rules: https://www.youtube.com/watch?v=NM86fhhFoOI
- QTE source pack: https://github.com/TheAbubakrAbu/Quran-Tajweed-Engine

Last updated: 2026-12-12.
