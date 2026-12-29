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
| 531 | The footer key is visible in the Warsh scan and gives the same eight practical display groups as page 3: four madd durations, ikhfa/ghunnah, idgham/non-pronounced letters, tafkhim, and qalqalah. | Direct visual confirmation from Warsh page image. |

## Publisher-level description

Dar Al-Ma'arifah's general description says the system uses red shades for madd locations, green for ghunnah locations, blue for articulation/phonetic qualities, and grey for material not pronounced; it states that 28 rules are applied during recitation and explained at the end of the mushaf. The Warsh page keys above show more granular colours/categories. This apparent difference must be resolved against the exact Warsh edition's final explanatory pages before defining a universal palette.

## Publisher's rule taxonomy and time-colour key

The publisher's Al-Muneer site exposes the Dar Al-Ma'arifah colour-wheel diagram and its time-colour key. Direct inspection of the wheel image reproduced in the University of Ouargla study shows 28 sectors, consistent with the publisher's stated count. The earlier 29-label text list is a secondary transcription that cannot be reconciled one-to-one with the sectors and must not be treated as the canonical inventory. The official high-resolution 28-sector wheel was directly inspected on 2026-12-28; its canonical sector labels are transcribed in `docs/dar-almaarifah-28-rule-catalog-2026-12-28.md` and `data/dar-almaarifah-28-rule-catalog.json`. The online example sheets headed as Hafs examples are not used as proof of Warsh-specific word/letter positions.

- Official colour wheel: https://almuneerquran.com/wp-content/uploads/2024/12/TheColorCircule.jpg
- Official time-colour key: https://almuneerquran.com/wp-content/uploads/2024/12/%D9%85%D8%B1%D8%A8%D8%B9-%D8%A7%D9%84%D8%AA%D8%B1%D9%85%D9%8A%D8%B2-%D8%A7%D9%84%D8%B2%D9%85%D9%86%D9%8A-.jpg
- Official examples (Hafs, not Warsh): https://almuneerquran.com/wp-content/uploads/2024/12/امثلة-حفص1-scaled.jpg and https://almuneerquran.com/wp-content/uploads/2024/12/امثلة-حفص2--scaled.jpg

The Warsh page-3 and page-531 footer key is more specific than a simple three-family summary. It distinguishes four duration groups: (1) madd lazim, 6 counts; (2) permissive madd, 2/4/6 counts; (3) wajib madd, 4 or 5 counts; (4) madd, 2 counts. It then identifies green for ikhfa and ghunnah locations (2 counts), grey for idgham and material not pronounced, dark blue for tafkhim of ra, and light blue for qalqalah. The printed dots are directly visible in the two page images cited below. Screen swatch hex values are approximations only; they are not sampled print specifications.

## Canonical 28-rule taxonomy — directly transcribed from the official wheel

The official Al-Muneer / Dar Al-Ma'arifah wheel shows exactly 28 sectors. The previous secondary transcription with 29 labels is superseded; it must not be used as the canonical list. The wheel's family colours are: red shades for madd, grey for idgham/non-pronounced material, green for ghunnah/ikhfa, light blue for qalqalah, dark blue for tafkhim, and black/default ink for tarqiq al-ra and izhar.

1. مد اللين
2. مد العارض للسكون
3. مد الصلة الكبرى
4. المد الواجب المنفصل (اختيار الشاطبي)
5. المد الواجب المتصل
6. مد الفرق
7. المد اللازم الحرفي
8. المد اللازم الكلمي المثقل
9. مد الصلة الصغرى
10. الألف الخنجرية
11. اللام الشمسية
12. ألف التفريق (الجماعة)
13. همزة الوصل
14. اللام القمرية
15. الإدغام الكامل (بلا غنة)
16. الإدغام المتجانس
17. الإدغام المتقارب
18. الإقلاب
19. غنة الإخفاء
20. النون المشددة
21. الميم المشددة
22. الإدغام بغنة
23. الإدغام المتماثل
24. القلقلة
25. التفخيم
26. ترقيق الراء
27. الإظهار
28. مد البدل

The catalogue is a verified taxonomy transcription, not a completed occurrence map. Canonical wheel IDs are separate from historical r01-r28 anchor IDs. Exact Warsh word/letter spans still require page-level alignment and visual confirmation. Do not infer occurrences from rule names or use Hafs examples as Warsh evidence.

## Recovered text anchors and 604-page colour extraction — 2026-12-28

The supplied reference files were located in the project Library and reused; the audit was continued from the existing work rather than restarted.

- The 27 anchor rows in the historical CSV that already contain a surah/ayah were checked against the embedded Warsh text. All 27 word spans resolve after accounting for Warsh orthography (connected `يا أيها`, alif-khanjariyya in `الذكرين`, and dagger-alif in `ذلك`).
- The former `r17` example `العالمين` was recovered by searching the pinned KFGQPC Warsh text: 61 occurrences were found, and all 61 are the final word of their ayah. These are candidates for the madd-arid rule; the final word's madd mark was visually confirmed on printed pages 1 and 7. The remaining 59 occurrences have not yet been individually checked at letter level.
- Historical anchor IDs `r01`–`r28` remain opaque identifiers. They must not be equated with canonical wheel IDs `wheel01`–`wheel28` by matching numbers.
- `r16` and `r19` still have no example row or verse anchor in the historical review CSV.

### Updated 604-page image-analysis inventory

The latest retained datasets are `dar-almaarifah-warsh-604-page-colors-v4.json.gz`, `dar-almaarifah-warsh-604-line-aligned-v2.json.gz`, and `dar-almaarifah-warsh-604-page-row-candidates-v4.json.gz`:

| Measure | Current result |
|---|---:|
| Printed pages processed | 604 |
| Colour components extracted | 272,633 |
| Detected text-line bands | 8,866 |
| Components assigned to geometric line candidates | 179,104 |
| Components not assigned to text-line candidates | 93,529 |
| Pages with 15 detected line bands | 477 |
| Pages with a different line-band count | 126 |
| Colour-row candidates | 6,026 |

These are page/line geometry and colour-component results only. They do not certify word or letter boundaries. Do not use them directly as a final per-letter Tajweed map.

### Recovered madd-arid candidate set

The 61 candidate occurrences for `العالمين`, including printed page, PDF page, verse, word index, and line range from the pinned KFGQPC Warsh source, are stored in `data/dar-almaarifah-warsh-madd-arid-alameen-61-candidates.csv`. This is a candidate index, not a claim that all 61 have been individually visually approved.

## Warsh-specific reading features — tracked separately

The publisher's official Warsh-khatmah description explicitly mentions:
- التقليل بين الفتح والإمالة.
- نقل حركة الهمزة إلى الساكن قبلها.
- التسهيل عند اجتماع الهمزتين.
- إبدال الهمزة إلى واو أو ياء مع بقاء الحركة.
- مد البدل بين القصر والتوسط والإشباع.

These are tracked as Warsh riwayah features separately from the general Dar Al-Ma'arifah tajweed wheel. They are not silently substituted for any of the wheel labels.

## Verified Warsh page-footer key

| Printed colour group | Label as printed | What is established |
|---|---|---|
| Dark pink/red | مد 6 حركات لازماً | Duration label visible on page 3 and page 531 |
| Orange | مد 2 أو 4 أو 6 جوازاً | Duration label visible on page 3 and page 531 |
| Pink | مد واجب 4 أو 5 حركات | Duration label visible on page 3 and page 531 |
| Yellow/brown | مد حركتان | Duration label visible on page 3 and page 531 |
| Green | إخفاء ومواقع الغنة (حركتان) | Category and duration visible |
| Grey | إدغام، وما لا يلفظ | Category visible |
| Dark blue | تفخيم | Category visible |
| Light blue | قلقلة | Category visible |

The labels above describe the page-footer legend, not a claim that every one of the 28 wheel labels has a separate colour. The same family colour can cover multiple named rules.

## Current NOOR data — not publisher-verified

The bundled QTE pack contains these eight classes (not the 28-rule wheel):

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
- Keep the QTE layer explicitly labelled as QTE and not Dar Al-Ma'arifah; in the current app it is enabled by default with a saved user opt-out preference. It must never be presented as the publisher's complete 28-rule colouring.
- Show the printed Dar Al-Ma'arifah key as a reference only; do not apply its colours to verse spans until exact word/letter mappings have been checked.
- Do not remap QTE classes to publisher colours by similarity of names.
- For each publisher rule, record: rule definition, Warsh al-Azraq condition, exact surah/ayah/word/letter/page, printed colour/shade, evidence image/PDF page, reviewer status.
- Only enable a publisher-matched colour after checking the original Warsh page and the publisher's end-of-mushaf explanation. Unresolved cases remain uncoloured.

## Sources

- Dar Al-Ma'arifah publisher description: https://www.dar-al-maarifah.com/arabic/intro_ar.html
- Warsh PDF page index and edition metadata (604 pages, al-Azraq, 1436 H): https://ar.assabile.com/telecharger-le-coran-pdf/tajwid-warsh
- Warsh printed page 263: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/sourates/015-al-hijr-tajwid-warsh.pdf#page=2
- Warsh printed page 267: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/sourates/015-al-hijr-tajwid-warsh.pdf#page=6
- Warsh printed page 531 preview: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/apercu/532-680.webp
- Warsh printed page 604 preview: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/apercu/605-680.webp
- Warsh page-3 preview: https://ar.assabile.com/media/pdf-mushaf/tajwid-warsh/apercu/003-680.webp
- Publisher's official colour-wheel and time-code diagrams: https://almuneerquran.com/ (images linked above).
- Reproduced 28-sector wheel, University of Ouargla study, PDF page 55 / printed page 46: https://dspace.univ-ouargla.dz/jspui/bitstream/123456789/4987/3/%D8%B3%D9%85%D8%A7%D8%AD%D9%8A%20%D9%8A%D8%A7%D8%B3%D9%8A%D9%86.pdf#page=55 (wheel image directly inspected; confirms 28 visible sectors).
- Publisher's Warsh description of the three principal colour families and 28 rules: https://www.youtube.com/watch?v=NM86fhhFoOI
- QTE source pack: https://github.com/TheAbubakrAbu/Quran-Tajweed-Engine


## User-supplied publisher chart — direct source transcription (2026-12-14)

A user-provided image of a Dar Al-Ma'arifah Instagram post (account shown as `daralmaarifah...`) contains a two-page chart headed **أحكام التجويد مع أمثلة من مصحف التجويد**. The chart states that the scheme uses three principal colour families — red shades for madd locations, green for ghunnah locations, and blue for tafkhim/qalqalah — with grey for written material that is not pronounced, and says 28 rules are applied during recitation. This is direct evidence from the supplied image; it is not yet a high-resolution scan of the actual end-of-mushaf appendix and does not establish all Warsh-specific positions.

### Legible category headings and labels in the supplied chart

- **General written/non-pronounced material:** اللام الشمسية وما لا تلفظ.
- **نون ساكنة وتنوين:** الإدغام الكامل (بلا غنة)، الإخفاء، الإدغام بغنة، الإقلاب، الإظهار.
- **ميم ساكنة:** الإدغام الشفوي، الإخفاء الشفوي، الإظهار الشفوي.
- **نون وميم مشددتان:** النون المشددة، الميم المشددة.
- **Other letter idgham:** الإدغام المتجانسين، الإدغام المتقاربين، الإدغام المتماثلين.
- **أحكام النون الساكنة والتنوين:** الإدغام الكامل (بلا غنة)، الإخفاء، الإدغام بغنة، الإقلاب، الإظهار.
- **أحكام الميم الساكنة:** الإدغام الشفوي، الإخفاء الشفوي، الإظهار الشفوي.
- **أحكام النون والميم المشددتين:** النون المشددة، الميم المشددة.
- **أحكام المدود:** the right panel visibly shows لازم كلمي مثقل and لازم كلمي مخفف (each marked 6 counts). The left panel visibly includes لازم حرفي مثقل/مخفف, واجب متصل, جائز منفصل (اختيار الشاطبي), صلة كبرى, عارض للسكون, لين, صلة صغرى مع الألف الخنجرية, and بدل. The exact durations next to some left-panel rows are too small in this compressed screenshot for safe transcription; notably, do not add مد طبيعي or مد عوض based on this image unless another source confirms them.
- **التفخيم والترقيق:** تفخيم الراء، ترقيق الراء، تفخيم لام لفظ الجلالة، تفخيم حروف الاستعلاء (the examples line shows خص ضغط قظ).
- **القلقلة:** قلقلة (the chart line shows the five letters قطب جد).

### Evidence limits and implementation consequences

1. The chart is suitable to establish the publisher's broad rule families, visible rule names, example-based teaching format, and colour-family intent.
2. The two-page chart image is available in the Library at 1418×2048 pixels (files chart-1(8).png and images.jpeg; the latter is a near-identical copy). The main rule names and most duration labels are legible. Some tiny example words and the exact colour distinction for individual examples still need zoomed visual confirmation; no uncertain label is silently normalized.
3. The supplied post chart is not by itself the final appendix pages of the Warsh al-Azraq edition. Do not claim it is the missing original appendix.
4. It does not give a complete surah/ayah/word/letter index for the Warsh text. Therefore it cannot populate `NOOR_WARSH_TAJWEED.rules` by itself.
5. The existing NOOR behaviour remains correct: the Dar Al-Ma'arifah legend is reference-only and Warsh text remains uncoloured unless an independently verified letter-span dataset is present. The QTE layer remains separately labelled and opt-in.
6. Next evidence required for implementation: high-resolution original end pages of the exact Warsh edition, plus a verified Warsh text/page alignment. Each applied span must retain source page and review status.

### Colour groups confirmed by the supplied chart

- Red/magenta and its shades: madd rules (individual durations/shades must be transcribed from a sharper source).
- Green: ghunnah-related rules and locations.
- Blue: articulation qualities, with distinct dark/light blue in the publisher's other supplied post slides for tafkhim and qalqalah.
- Grey: written letters/marks not pronounced, and the chart's examples of complete idgham without ghunnah and letter-idgham.
- Black: visible swatches accompany the izhar rows and ترقيق الراء example; preserve this as an observed example marking until the publisher's exact black-vs-grey legend is obtained.

This transcription is deliberately descriptive, not a machine-ready mapping. Do not map all idgham or all non-pronounced marks to one blanket span: use the exact printed examples and page evidence when available.


## Exact Assabile source located for full Warsh PDF (2026-12-14)

Primary source page: https://ar.assabile.com/telecharger-le-coran-pdf/tajwid-warsh

The page identifies the edition as Dar Al-Ma'arifah, Warsh from Nafi' via al-Azraq, 1436H; 604 numbered Qur'an pages, 15 lines per page; downloadable PDF is listed as 606 PDF pages / 162 MB. The page also exposes per-surah PDF links and previews of selected numbered Qur'an pages. This distinction matters: 604 is the printed Qur'an page count; 606 is the PDF file page count. The two additional PDF pages must be opened and inspected before deciding whether they contain the publisher's rule appendix.

The page's direct PDF endpoint is https://ar.assabile.com/telecharger-le-coran-pdf/tajwid-warsh/download. The web retrieval interface returned this endpoint as inaccessible during this audit, and the runtime could not resolve the host for a direct download. Thus the PDF bytes and its final two pages have NOT yet been inspected. Do not claim that the appendix was found in those pages. The exact source is now identified; the next retrieval path is the publisher's PDF endpoint or the individually linked final surah PDFs / a verified mirror, with visual inspection of the PDF's final pages.


## Final-page visual check and alternate last-volume mirror (2026-12-14)

- Reopened the exact Assabile Warsh page and its linked final-page preview (printed mushaf page 604). The preview visibly shows Surah al-Nas as the final Qur'an page and a footer legend with the following practical groups: مد 6 حركات لازماً، مد 6 حركات متقطعاً، مد 2 أو 4 أو 6 جوازاً، مد حركتان، إخفاء ومواقع الغنة (حركتان)، إدغام وما لا يلفظ، تفخيم، قلقلة. This is an image observation of page 604, not an inspection of PDF pages 605–606.
- Assabile identifies the complete PDF as 606 pages / 162 MB while the numbered Qur'an portion is 604 pages. Its individual-surah list ends at Surah al-Nas/page 604. The linked page-604 preview does not contain the full rule-explanation appendix.
- An independently indexed mirror lists the final volume as **Q026**, 104 PDF pages, 16.97 MB, described as pages 501–604 of the same Dar Al-Ma'arifah Warsh colour mushaf. Listing: https://arabicpdfs.com/مصحف-التجويد-الملون-برواية-ورش-عن-نافع-19/ . The online retrieval tool could expose its metadata but not the PDF bytes/download target. An older forum mirror points to http://www.ahlalhdeeth.net/twealib/Q026.pdf and reports the same split-volume set; its links were not retrievable from this runtime.
- Therefore the final printed page and its footer key are now visually checked, but the last two PDF pages and any rule-explanation appendix are still not verified. The chart supplied by the user remains the primary evidence for the 28-rule overview; do not treat page 604's footer as the complete 28-rule index.

### Implementation guardrail

Keep Warsh letter colouring disabled unless a span is backed by a reviewed source mapping. The 604 footer provides only a compact display key, not the location index needed to paint every verse. Do not apply global heuristics or assume that all occurrences of a rule name receive the same printed colour.

Last updated: 2026-12-14.


## Internet Archive mirror inspection (2026-12-14)

The user supplied this alternate copy of the exact title:
https://archive.org/details/20231115_20231115_2341

The Internet Archive item page identifies the title as **مصحف التجويد الملون برواية ورش عن نافع**, credits **دار المعرفة**, labels the language Arabic, and lists an item size of 701.6 MB. It exposes both a regular PDF and a PDF-with-text, plus FULL TEXT/OCR download options. The full-text OCR stream was opened successfully:
https://archive.org/stream/20231115_20231115_2341/مصحف-التجويد-الملون-برواية-ورش-عن-نافع_djvu.txt

The OCR stream has 25,472 lines and contains the body of the Warsh mushaf; its text includes recurring footer labels such as madd duration groups, ikhfa/ghunnah locations, idgham/non-pronounced material, tafkhim and qalqalah. It also shows the printed Qur'an page number 604 near the end of the main text. This is useful for text search and navigation, but the OCR is noisy and does not preserve printed colour, letter spans, or the visual layout reliably.

The archive item also exposes a **PDF WITH TEXT** download link, but the web retrieval interface could not open the binary PDF directly. The full-text OCR page is therefore currently the accessible representation; it is not a substitute for high-resolution visual inspection of the appendix.

**Current result:** this mirror provides a second route to the source and a searchable OCR transcript, but I have not yet verified that its final PDF pages contain the publisher's 28-rule explanatory appendix. Do not infer that the last OCR lines are the appendix: page sequence and OCR order must be confirmed against the original page images. The exact end-page images remain the next required evidence before a canonical 28-rule table or full letter-level colour data can be safely authored.

Archive metadata and download options: https://archive.org/details/20231115_20231115_2341
OCR text stream: https://archive.org/stream/20231115_20231115_2341/مصحف-التجويد-الملون-برواية-ورش-عن-نافع_djvu.txt

Last updated: 2026-12-14.


## Two-page publisher rule table recovered from the Library (2026-12-14)

The user clarified that the two final table pages are already present in the Library. Located and visually inspected:
- `chart-1(8).png` (Library file ID `file_0000000083bc8210bb795093c66aebd3`, 1418×2048).
- `images.jpeg` (Library file ID `file_00000000abf881f48584b04c4ae15485`, 1418×2048), a near-identical copy.
The image is a two-page spread headed **أحكام التجويد مع أمثلة من مصحف التجويد**. It explicitly says the 28 rules are applied during recitation. This is the chart the audit was missing; it is now available locally and does not require the user to download or re-upload the mushaf.

### Transcription of the two-page table

**Page on the right — written/non-pronounced material, nūn/mīm rules, and madd:**
- اللام الشمسية وما لا تلفظ.
- أحكام النون الساكنة والتنوين: الإدغام الكامل (بلا غنة)، الإخفاء، الإدغام بغنة، الإقلاب، الإظهار.
- أحكام الميم الساكنة: الإدغام الشفوي، الإخفاء الشفوي، الإظهار الشفوي.
- أحكام النون والميم المشددتين: النون المشددة، الميم المشددة.
- أحكام المدود (visible rows): المد اللازم الكلمي المثقل — 6 حركات؛ المد اللازم الكلمي المخفف — 6 حركات؛ المد اللازم الحرفي المثقل — 6 حركات. The table examples are printed beside each label.

**Page on the left — remaining madd rules, letter idgham, tafkhim/tarqiq, and qalqalah:**
- مد لازم حرفي مخفف — 6 حركات.
- مد واجب متصل — 4 أو 5 حركات.
- مد جائز منفصل (اختيار الشاطبي) — 4 أو 5 حركات.
- مد صلة كبرى — 4 أو 5 حركات.
- مد عارض للسكون — 2 أو 4 أو 6 حركات.
- مد لين — 2 أو 4 أو 6 حركات.
- مد صلة صغرى والألف الخنجرية — 2 حركة.
- مد بدل — 2 حركة.
- الإدغام المتجانسين، الإدغام المتقاربين، الإدغام المتماثلين.
- التفخيم والترقيق: تفخيم الراء، ترقيق الراء، تفخيم لام لفظ الجلالة، تفخيم حروف الاستعلاء.
- القلقلة.

### Colour evidence from the chart

- Shades of magenta/red: madd rows, with separate shades for the displayed duration classes.
- Orange: madd al-lin and madd al-‘arid rows in the chart.
- Yellow: silah sughra / alif khanjariyyah row.
- Black: madd al-badal and examples of izhar / ra tarqiq / idgham mutamathilayn.
- Green: ikhfa, ghunnah, iqlab and shafawi/mushaddad rules as indicated in their rows.
- Grey: complete idgham without ghunnah, and the non-pronounced written material / selected letter idgham examples.
- Blue shades: tafkhim and qalqalah, with separate shades shown for the displayed categories.

This table provides the publisher's named rule groups, practical examples, and printed colour swatches. It does not by itself provide a machine-readable index of every affected letter across all 604 Warsh pages. The next implementation phase must turn the table into a rule schema, then locate and review every occurrence in the exact Warsh al-Azraq text against printed page images. Do not treat the chart's examples as exhaustive occurrence lists.

### Count reconciliation

The recovered two-page table is the publisher's direct practical taxonomy and should now supersede the earlier uncertain secondary transcription of 29 wheel labels as the primary category source. The wheel is still useful for the 28-sector overview; this two-page table is the more useful operational source for rule names, examples and colours. Count each distinct row/rule according to the table's grouping, not the OCR's earlier segmentation. If the wheel and table differ in granularity, preserve both source labels and record the relationship rather than silently deleting a category.

### Implementation status after recovery

- Publisher table evidence: recovered and visually inspected.
- Rule names and broad colour mapping: transcribed into this audit.
- Exact letter-span locations over the whole Warsh mushaf: not yet completed.
- Full page-by-page visual comparison: not yet completed.
- Dar Al-Ma'arifah matching colouring in the app: not yet enabled; QTE remains a separate annotation layer.
- No APK build was triggered by this documentation-only update.

Last updated: 2026-12-14.


## High-resolution user-library chart inspected and wired into reader (2026-12-14)

The two-page chart was located in the user's Library as `chart-1(8).png` and visually inspected at full image resolution. It is the exact spread headed **أحكام التجويد مع أمثلة من مصحف التجويد**. The companion wheel image `chart-1(7).png` was also inspected. This resolves the earlier mistaken assumption that the appendix images were unavailable.

The chart's visible groups have now been transcribed into the Warsh reader's Dar Al-Ma'arifah reference panel:
- Nūn sākinah/tanwīn: الإدغام الكامل بلا غنة، الإخفاء، الإدغام بغنة، الإقلاب، الإظهار.
- Mīm sākinah: الإدغام الشفوي، الإخفاء الشفوي، الإظهار الشفوي.
- Nūn/mīm shaddah: النون المشددة، الميم المشددة.
- Madd: اللازم الحرفي المثقل/المخفف، اللازم الكلمي المثقل/المخفف، الواجب المتصل، الجائز المنفصل (اختيار الشاطبي)، الصلة الكبرى والصغرى، العارض للسكون، اللين، الألف الخنجرية، البدل.
- Other idgham: المتجانسان، المتقاربان، المتماثلان.
- Tafkhim/tarqiq: تفخيم الراء، ترقيق الراء، تفخيم لام لفظ الجلالة، تفخيم حروف الاستعلاء.
- Qalqalah and non-pronounced writing: القلقلة، اللام الشمسية وما لا يلفظ.

The chart visually supports the principal colour families: red/pink/orange/yellow shades for madd; green for ghunnah-related locations; dark blue for tafkhim; light blue for qalqalah; grey for non-pronounced material and selected idgham examples. Black swatches are visible beside izhar and some tarqiq examples. Exact RGB/hex values are not claimed from the compressed print reproduction.

**Code change:** the Warsh reader's reference panel now shows the full chart group transcription and a more detailed colour-family key. CSS styles and a contract test were added. This panel remains explanatory/reference-only: it does not paint unverified locations on Quran text.

**Important unresolved work:** the chart defines rule families and examples, not a complete per-ayah/per-word/per-letter location file. The existing QTE data remains an independent annotation source, not Dar Al-Ma'arifah. Full publisher matching still requires producing and validating the exact span map against the 604-page Warsh print edition, then checking every printed page and rule occurrence. No claim of completed full colouring is made.

Implementation commits:
- Reader reference panel: `c680640a6bf3b53096b3150baba73782fb6977f2`
- Reference styles: `ab015b8d2a79b55ef33704cdc984adfdc9b60d0a`
- Reader contract tests: `931220afae0599edab4b5420c83a38da6e74deca`

Last updated: 2026-12-14.


## 2026-12-15 execution log — source recovery and implementation boundary

### Primary Warsh edition located

A current public catalogue page identifies the exact reference edition as Dar Al-Ma'arifah, Warsh 'an Nafi' via al-Azraq, 1436 H, 604 printed pages / 15 lines per page, distributed as a 606-page PDF (162 MB). It also exposes individual surah PDF downloads, which is a practical route for staged page-image acquisition when the monolithic PDF endpoint is unavailable.

- Catalogue / page previews / per-surah downloads: https://ar.assabile.com/telecharger-le-coran-pdf/tajwid-warsh
- Online reading view: https://ar.assabile.com/telecharger-le-coran-pdf/tajwid-warsh/read
- The page explicitly identifies publisher, riwayah, edition, page count, and the separate-surah PDFs.
- The PDF download endpoint linked by the catalogue is /telecharger-le-coran-pdf/tajwid-warsh/download. Automated retrieval from that endpoint was not successful in this execution; this is a retrieval limitation, not evidence that the PDF is unavailable to a human browser.

### Publisher's own description recovered

The publisher's official introduction states that the 28 rules are applied during recitation and explained in the final pages of the mushaf. It describes the main visual families as red shades for madd, green for ghunnah, blue for articulation/phonetic qualities, and grey for written material that is not pronounced. The publisher's Warsh-specific video description further clarifies: red for madd, green for ghunnah, dark blue for tafkhim, light blue for qalqalah, and grey for unpronounced material.

- Official publisher introduction: https://www.dar-al-maarifah.com/arabic/intro_ar.html
- Publisher's Warsh explanation/video: https://www.youtube.com/watch?v=NM86fhhFoOI
- This general palette is a family-level key only. It does NOT supply exact RGB values or the full 28-rule per-letter positions.

### Current implementation truth

- The existing `warsh-tajweed-data.js` annotation pack contains 8 independent QTE classes and must remain explicitly separate.
- The generated `warsh-letter-map.js` indexes 14,139 independent annotations against a 604-page Warsh text source. It is not a Dar Al-Ma'arifah map.
- `darAlMaarifah28RuleMapStatus` remains `not-yet-verified`; `darAlMaarifahLocations` remains empty.
- Do not enable these QTE annotations as publisher-matched colouring. Do not substitute the broad colour-family legend for rule-level mapping.
- No publisher-matched page/line/word/letter dataset has been created in this execution. No 604-page QA has passed.

### Required machine-readable target for publisher-matched annotations

Each verified occurrence must carry at minimum:
`editionId, printedPage, printedLine, surah, ayah, wordIndex0, graphemeStart0, graphemeEnd0, ruleId, sourceColorId, evidencePageImage, verificationStatus`.

A rule definition must separately carry:
`ruleId, canonicalArabicName, publisherDefinition, WarshAlAzraqCondition, colorFamily, sampledColor, sourceExplanationPage, reviewerStatus`.

Rules:
1. No guessed RGB/hex values. Sample from a scan/photo of the actual Warsh edition after colour calibration; store both raw sample and normalized display value.
2. No Hafs examples as evidence for Warsh occurrences.
3. Every occurrence must be tied to the printed page and line and checked against the publisher's actual Warsh page image.
4. Automated rule detection may propose candidates; it cannot mark a candidate verified without page-image evidence.
5. QA must report per-rule counts, unreviewed candidates, false positives, missed occurrences, and page coverage for all 604 printed pages.
6. Build and UI must keep publisher-matched colouring disabled until the verified dataset passes the release gate.

### Work completed in this execution

- Created branch `audit/warsh-dar-almaarifah-28` from `main`.
- Added this evidence/retrieval log to the audit document.
- No app code or colour behaviour was changed; no build was triggered because the verified publisher occurrence dataset is still absent.


### Additional taxonomy evidence recovered (University of Ouargla thesis reproduction)

A University of Ouargla master's thesis reproduces the Dar Al-Ma'arifah 28-rule wheel and its legend in its PDF pages 55–56 (PDF file pages around 46–47). The thesis explicitly labels the wheel as 28 rules and describes its sectors. This is useful corroborating evidence for the taxonomy, but it is a reproduction in an academic thesis, not the original publisher's final appendix and not a substitute for the original Warsh appendix.

Source: https://dspace.univ-ouargla.dz/jspui/bitstream/123456789/4987/3/%D8%B3%D9%85%D8%A7%D8%AD%D9%8A%20%D9%8A%D8%A7%D8%B3%D9%8A%D9%86.pdf#page=55

Transcribed visible labels from the reproduced wheel (28 sectors are stated; the thesis OCR groups the upper-left labels and does not fully resolve every sector label):
- اللام الشمسية
- ترقيق الراء
- الألف الخنجرية
- قلب النون
- القلقلة الكبرى
- مد الصلة الكبرى
- المد الواجب المتصل
- المد الواجب المنفصل
- مد الفرق
- المد اللازم الكلمي
- المد اللازم الحرفي المثقل
- مد العوض
- الإظهار
- الإدغام بغنة
- الإدغام بغير غنة
- الإقلاب
- الإخفاء الحقيقي
- النون المشددة
- الميم المشددة
- الإظهار الشفوي
- الإدغام الشفوي
- الإخفاء الشفوي
- إدغام المتماثلين
- إدغام المتجانسين
- إدغام المتقاربين
- المد الطبيعي
- two or more upper-left wheel labels remain unreadable/unresolved in the thesis OCR and must be checked against the original wheel/appendix before freezing the 28-item inventory.

The reproduced legend describes:
- red family: madd categories, with a dark red marker for six-count madd lazim and red for wajib/two-count madd;
- green: nūn/mīm ghunnah rules;
- grey: nūn/mīm rules without ghunnah;
- dark blue: tafkhim of rāʾ;
- light blue: qalqalah.
This is a useful coarse colour-family key. It does not establish exact sampled colour values, nor does it fully resolve how each of the 28 sectors maps to each printed letter in the Warsh edition.

The same thesis reproduces a sample Qur'an page (its page 56) with side legends connected to the coloured positions by horizontal guide lines. This reinforces that the publisher's visual method includes explicit per-page guide markers, not merely generic text colour. The implementation should preserve/represent those markers if the original scan confirms them.


## 2026-12-15 continuation — acquisition route and page coverage plan

The source catalogue was opened and its link structure inspected. It exposes:
- the complete Warsh PDF (606 PDF pages / 162 MB) as link 33;
- an online Warsh reading edition as link 34;
- separate PDF downloads for each of the 114 surahs, including the exact page ranges and file sizes.

The complete-PDF download endpoint currently returns an access error to the automated page-fetch service. This does not invalidate the source; the catalogue itself remains readable and the per-surah PDF links are explicitly listed. The separate files provide a lower-risk staged acquisition route, especially for the final explanatory appendix and the surahs needed for page-by-page QA.

Source catalogue: https://www.assabile.com/telecharger-le-coran-pdf/tajwid-warsh
Online Warsh reader: https://www.assabile.com/quran/mushaf/warsh

### Verified source facts from the opened catalogue
- Publisher: Dar al-Ma'rifah, Damascus.
- Riwayah: Warsh from Nafi', via al-Azraq.
- Edition: 1436 H.
- Printed body: 604 pages, 15 lines per page.
- Complete file: 606 PDF pages, 162 MB.
- Each of the 114 surahs is separately downloadable as a PDF; the catalogue lists the printed page span and approximate file size for each.

### Important distinction for subsequent extraction
The online Warsh reader is a generic Warsh reading layout; it is not identified as the colour-coded Dar Al-Ma'arifah page image. It can validate verse text and page navigation but must not be used as evidence for publisher colours. The catalogue page previews and the colour-coded PDF/per-surah PDFs are the visual evidence source.

### Next extraction batch
Priority order:
1. Obtain the final explanatory appendix from the full PDF or final-surah/appendix PDF pages.
2. Resolve the complete canonical 28-sector inventory from the original appendix against the publisher's wheel.
3. Sample colours from actual colour-coded Warsh page images, retaining source image and pixel coordinates.
4. Build an occurrence dataset for the first reviewed page batch, recording exact printed page, line, surah, ayah, word and grapheme span.
5. Expand page coverage in batches and publish a per-page QA ledger. The 604-page gate remains closed until every page is reviewed and the mismatch report is empty or explicitly adjudicated.

### Status after this continuation
Source discovery and route verification: complete.
Original appendix extraction: pending.
Canonical 28-rule transcription: provisional, not release-ready.
Exact colour sampling: pending.
Publisher-matched occurrence mapping: not started.
604-page visual QA: not started.
No app colouring change or APK build is authorized by this audit state.


## 2026-12-15 — direct visual verification of the printed page-3 legend

Opened the actual colour-coded Warsh page-3 preview from the Assabile edition catalogue (image URL: https://www.assabile.com/media/pdf-mushaf/tajwid-warsh/apercu/004-680.webp). The image is a complete printed page with the footer legend visible at full preview resolution. It confirms the operational footer legend, including the exact Arabic wording below:

- مد 6 حركات لازماً
- مد 2 أو 4 أو 6 جوازاً
- مد واجب 4 أو 5 حركات
- مد حركتان
- إخفاء ومواقع الغنة (حركتان)
- إدغام، وما لا يلفظ
- تفخيم
- قلقلة

The footer visually associates the four madd-duration groups with four distinct warm-colour swatches; the ghunnah/ikhfa group with green; idgham/non-pronounced material with grey; tafkhim with dark blue; and qalqalah with light blue. This is direct page-image evidence for the legend, not a sampled print colour specification and not a per-letter occurrence index.

The final numbered page 604 preview was also opened (https://www.assabile.com/media/pdf-mushaf/tajwid-warsh/apercu/605-680.webp). It visibly confirms that the same compact legend is repeated at the bottom of the printed page. It does not expose the 28-rule explanatory appendix.

### Concrete next data operation

Use the footer as the stable colour-group vocabulary, while keeping the detailed publisher rule taxonomy from the two-page user-library chart as a separate layer. Do not force a one-to-one mapping between 28 named rules and the eight footer swatches. Each rule-to-swatch relation must be backed by the chart row/example and each occurrence must still be located on the Warsh page image.

### Evidence status update

- Printed page-3 footer legend: directly inspected in source image.
- Printed page-604 footer legend: directly inspected in source image.
- Exact RGB/CMYK sampling: not done.
- Rule-to-footer-swatch crosswalk for every named rule: partial only; must be completed from chart examples.
- Per-letter occurrence mapping and 604-page review: not done.


## 2026-12-15 — independent Warsh colour implementation located for cross-check

Located and inspected MyCoran's public Warsh al-Azraq tajweed reader:
https://mycoran.com/en/tajweed/

Its visible control legend exposes these independent annotation groups:
- obligatory madd (6 counts);
- badal and leen madd (Warsh);
- ghunnah on doubled nūn/mīm;
- ikhfa;
- idgham with ghunnah;
- iqlab to mīm;
- qalqalah;
- heavy lām (Warsh);
- taqlil and imala;
- easing of hamza (tas-hil);
- not pronounced.

The page explicitly describes this as automatically applied Warsh al-Azraq colouring. It also explicitly says rāʾ rules are not coloured. This is useful as a second, independent Warsh implementation for candidate discovery and differential testing. It is NOT identified as the Dar Al-Ma'arifah print edition and its colour values/coverage cannot be assumed to match the publisher's 28-rule scheme.

Quran Holder separately lists a Dar Al-Ma'arifah Warsh mushaf with 604 pages, 15 lines per page, page previews, word selection and precise verse highlighting:
https://wursha.com/en/mushafs/tjwidwarsh/
This corroborates that a digital publisher-attributed edition exists and offers a potential visual comparison target; its catalogue description alone does not establish the underlying per-letter data or exact colours.

### Crosswalk rule for implementation

Keep three layers distinct:
1. Dar Al-Ma'arifah printed chart taxonomy and footer swatches (publisher target).
2. MyCoran Warsh al-Azraq automatic annotation groups (independent candidate source).
3. NOOR's existing QTE annotations (independent candidate source).

A candidate is eligible for publisher review only after matching the same Warsh text span to the actual Dar Al-Ma'arifah printed page. Differences are expected: MyCoran includes Warsh-specific taqlil/imala, tas-hil and heavy-lām controls, while the printed chart's taxonomy includes additional named recitation/tajweed categories. Do not force a one-to-one mapping between these taxonomies.

### Status

- Independent Warsh implementation located and inspected: complete.
- Candidate rule-group comparison: transcribed above.
- Exact MyCoran colour values and full occurrence export: not retrieved.
- Publisher-specific crosswalk: not yet verified.
- No production colouring changes and no APK build from this comparison.


## 2026-12-15 — MyCoran source provenance and differential-test contract

Opened the MyCoran Warsh al-Azraq reader and its public Sources page. The reader's own source statement identifies its Quran text/font as the **King Fahd Complex electronic Warsh mushaf, version 10**, and says the text is not altered. This is materially useful because NOOR's independent QTE letter-map generator also aligns to the KFGQPC Warsh v10 text. It establishes a plausible common text base for a later comparison, but does not establish that the two annotation engines use the same tokenization, offsets, rule definitions, or print layout.

The MyCoran reader exposes 11 independently switchable groups: obligatory madd (6 counts); badal/leen madd; doubled-nun/mim ghunnah; ikhfa; idgham with ghunnah; iqlab to mim; qalqalah; heavy lam (Warsh); taqlil/imala; hamza easing (tas-hil); and unpronounced material. It explicitly excludes rules of ra from its colouring. These controls are evidence of the site's own UI grouping, not a verified list of Dar Al-Ma'arifah's 28 named rules.

### Required differential-test record

For any future candidate span from MyCoran or QTE, retain these fields independently:
- exact KFGQPC v10 text identity and text digest;
- surah and ayah identifiers;
- word index and grapheme/character start/end offsets;
- candidate engine and candidate rule identifier;
- candidate UI colour/group (if actually observable);
- corresponding Dar Al-Ma'arifah chart rule, if a defensible relationship exists;
- exact printed edition page and line;
- image/PDF evidence reference and pixel crop;
- review state: candidate, visually-confirmed, disputed, or rejected.

No candidate may become a publisher annotation merely because the rule names are similar. It must match the exact printed Warsh page and the publisher's chart/example. If the printed page uses a different span, shade, or grouping, preserve the publisher evidence and record the candidate mismatch.

### Release gate

A publisher-matched release requires all of the following:
1. Canonical rule catalogue reconciled to the publisher's two-page chart and the 28-sector wheel without silently merging or dropping labels.
2. Verified page/line/text alignment for the exact 604-page Dar Al-Ma'arifah edition.
3. Every production span has a reviewed source and exact grapheme offsets.
4. Automated checks reject invalid surah/ayah/word/letter ranges, overlaps that have no documented precedence, missing page/line coordinates, and unreviewed candidate records.
5. Page-by-page comparison report covers pages 1–604 and records zero unresolved mismatches (or explicitly lists exceptions that remain uncoloured).
6. UI labels the active scheme as Dar Al-Ma'arifah only after the above gate passes; QTE/MyCoran-derived candidates remain separate otherwise.

**Current state remains unchanged:** this provenance check improves candidate traceability only. It does not create any new publisher-matched locations, does not turn on the publisher colouring, and does not constitute a 604-page audit or APK build.

Source: MyCoran Sources page, https://mycoran.com/en/about/ (text/font provenance); Warsh reader, https://mycoran.com/en/tajweed/ (11 UI groups and explicit exclusion of ra rules).

Last updated: 2026-12-15.


## 2026-12-15 — direct inspection of the uploaded complete PDF's final pages

The user's Library file `tajwid-warsh.pdf` was materialized and inspected as a PDF, rather than relying on the earlier web preview. PDF metadata confirms:
- Title: مصحف التجويد — برواية ورش عن نافع من طريق الأزرق.
- Author: دار المعرفة، دمشق.
- Total PDF pages: 606.
- File size: 170,337,614 bytes.
- Printed Qur'an body: pages 1–604, with PDF pages 605–606 corresponding to printed pages 603–604.

Both final PDF pages were rendered directly from the uploaded file at 120 dpi and visually inspected:
- PDF page 605 is printed Mushaf page 603 and contains the closing surahs before al-Ikhlas, al-Falaq and al-Nas.
- PDF page 606 is printed Mushaf page 604 and contains Surah al-Nas, the final Qur'an page.
- Both pages repeat the compact footer key: four madd-duration colour groups, green for ikhfa/ghunnah, grey for idgham/non-pronounced material, dark blue for tafkhim, and light blue for qalqalah.
- No additional publisher explanation appendix follows the 604 numbered Qur'an pages in this 606-page PDF. The final two PDF pages are the last two numbered Qur'an pages, not a separate rule appendix.

This resolves the previous retrieval uncertainty: the uploaded PDF itself is now verified as the complete 606-page file, and its final two pages have been inspected. It does NOT provide the missing long-form 28-rule appendix at its end. The user's two-page rule tables and colour wheel therefore remain the rule-taxonomy source, while the PDF provides the actual 604-page printed occurrence evidence.

### Evidence boundary after final-page inspection

- Complete uploaded PDF and 606-page count: verified from file metadata.
- PDF-to-printed-page offset for the final pages: verified (605→603; 606→604).
- Final printed page and repeated footer legend: directly visually inspected.
- Rule appendix after page 604: not present in this PDF.
- Exact sampled RGB/CMYK values: not yet measured under a calibrated workflow.
- The 1,107 word-level/example candidates in `docs/dar-almaarifah-example-location-candidates.json` remain candidates only; all retain `letterSpanVerified=false` and `publisherColorVerified=false`.
- No candidate is promoted to verified publisher colouring by this inspection alone.

Next valid operation: use the full PDF's page images to visually review candidate locations in bounded page batches, first confirming the exact printed words and coloured grapheme spans; store the source page/crop and reviewer state for every accepted occurrence. The 604-page release gate remains closed until the full page ledger and mismatch report are complete.


## 2026-12-15 — first printed-page review batch (pages 603–604)

Created `docs/dar-almaarifah-page-review-ledger.json` and visually reviewed the two final numbered pages directly from the uploaded PDF:
- Printed page 603 / PDF page 605: a pink/red marking is visible in the phrase `يا أيها` on line 3. The existing candidate index links this phrase to rule r15 (المد المنفصل الجائز), but the exact coloured grapheme range is still unresolved.
- Printed page 604 / PDF page 606: green markings are visible in repeated `الناس` and `من شر / من الجنة` examples; light-blue markings are visible on qalqalah-bearing words including `الفلق` and `العقد`. These are recorded as visual candidates only; no exact character spans or individual rule IDs have been promoted to verified.

The ledger explicitly records 2 pages visually inspected, 0 pages with a complete publisher letter map, and 0 verified publisher spans. This is intentional: colour visibility on a page is not sufficient to claim exact character-level alignment.



## 2026-12-15 — second printed-page review batch (pages 601–602)

Extended `docs/dar-almaarifah-page-review-ledger.json` with direct 120-dpi visual reviews of PDF pages 603–604:
- Printed page 601 / PDF page 603: Surah al-Fil 105:4 contains the phrase `ترميهم بحجارة`, which is a candidate for the chart's ikhfa shafawi rule (r08). The exact meem/bāʾ grapheme span and printed colour boundary remain unverified.
- Printed page 602 / PDF page 604: the word `خوف` in Surah Quraysh is a candidate for madd al-līn (r18). A numbering discrepancy was detected: the candidate index records ayah 5, while the printed verse marker appears to be ayah 4. The ledger preserves both values and blocks acceptance until this is reconciled.

The page ledger now covers four visually inspected printed pages (601–604). None has a complete verified publisher letter map yet; the exact grapheme-span release gate remains closed. This batch also demonstrates why candidate verse/page indices must be checked against printed verse markers instead of being accepted automatically.



## Full 604-page color-pixel scan (2026-12-16)

The exact uploaded source PDF `tajwid-warsh.pdf` was materialized and checked: it contains 606 PDF pages, of which PDF pages 3–606 correspond to the 604 numbered Qur'an pages. All 604 numbered page images (1000×1531 source images) were processed using HSV color segmentation and connected-component analysis in the central Quran text area.

Candidate colored pixel components detected by broad color family:
- red/pink: 1,911
- orange: 32,197
- yellow: 23,081
- green: 44,090
- cyan: 136,877
- blue: 179,604

The scan is recorded in `docs/warsh-604-page-color-scan.json`. It is a full-page candidate-region scan only. The component counts are not counts of rules or verified letters: components can be diacritics, fragments, or scan artifacts. No OCR-to-word/ayah/letter alignment or 28-rule assignment has been completed. This scan must not be enabled as live coloring.

The previous four-page visual ledger remains the only manually reviewed page sample; its totals must not be changed to claim 604 pages visually verified. Next stage is OCR box alignment and page-by-page verification of each colored grapheme against the printed source and publisher chart.


## Measured 604-page candidate scan v2 (2026-12-16)

A fresh reproducible raster pass was run locally against the supplied 170,337,614-byte PDF:
- PDF pages 3–606 were rasterized at 100 DPI (604 numbered Qur'an pages; printed page = PDF page - 2).
- A central text-area crop was scanned with OpenCV HSV masks for six broad color families; ornament and footer areas were excluded.
- 72,887 connected color fragments were indexed as candidate regions: blue 705, cyan 34,063, green 19,445, orange 6,468, red/pink 6,982, yellow 5,224.
- The page-level counts are in `warsh_604_color_candidates.csv`; summary and limitations are in `docs/warsh-604-color-scan-v2.json`.

This v2 scan supersedes the earlier unsubstantiated aggregate counts in `warsh-604-page-color-scan.json`; use v2 as the measured raster index. These are connected image fragments, not verified tajweed rules or letter spans. Thresholds are approximate, and no printed colour has yet been assigned to any of the 28 rule labels.

The PDF has no usable embedded text layer (`pdftotext` returns blank pages). Arabic Tesseract OCR was tested at 100 and 300 DPI on sample pages and did not reliably recover the Quranic text, so OCR output cannot be used to assert word/ayah/letter mapping. The next stage requires a trusted Warsh text with page/line alignment and visual checking of the corresponding printed glyphs. Production colouring remains disabled pending that verification.


## 2026-12-18 — new page-5 glyph verification batch

The supplied 606-page PDF was rendered directly at 300 DPI for printed page 5 (PDF page 7). The new page crops were compared with the KFGQPC Warsh v10 verse text and its word-token indices. Eleven additional exact spans were accepted in this batch:

- r16 madd silah kubra: hāʾ in بِهِۦٓ at 2:25 and 2:26 (pink).
- r19 madd silah sughra: hāʾ in بِهِۦ at 2:24 and twice at 2:25, plus hāʾ in مِيثَٰقِهِۦ at 2:26 (yellow).
- r10 doubled nūn: nūn in أَنَّ and جَنَّٰتٖ at 2:24, إِنَّ and أَنَّهُ at 2:25, and فَسَوّ۪يٰهُنَّ at 2:28 (green).

The existing page-5 evidence in this branch also includes r03, r05, r07, and r11 examples. Each accepted record keeps surah, ayah, printed page, exact line, zero-based word index, base-letter index, and publisher colour family. The manual glyph ledger now contains 36 records across 13 printed pages and represents 19 of the 28 catalogue rules.

### Current limits — unchanged release gate

This is a stronger set of sampled evidence, not a complete occurrence map. Page 5 itself is still only partially transcribed; 13 of 604 pages have any direct manual glyph review, and no page has a complete all-rule letter map. The full 604-page comparison, the remaining nine catalogue rules, and all repeated occurrences still require systematic review. Production colouring stays disabled; QTE annotations remain an independent layer. No final approval is asserted.

Updated supporting files:
- `docs/dar-almaarifah-warsh-verified-glyph-spans.json`
- `docs/dar-almaarifah-warsh-manual-glyph-review-v2-ar.md`
- `docs/dar-almaarifah-page-review-ledger.json`
- `scripts/validate-dar-almaarifah-verified-glyph-spans.js`

Last updated: 2026-12-18.


## 2026-12-18 — expanded manual glyph evidence, rules 4–9 and 17–28

The verified glyph ledger now contains **44 exact glyph or attached-mark spans** across **18 printed pages**. Twenty-seven of the 28 publisher catalogue rules are represented by one or more reviewed examples. Newly reviewed pages include 1, 12, 105, 525; page 19 and page 602 also gained further verified samples.

Additional accepted samples:
- r04 — idgham with ghunnah: the green shadda attached to yā' in أَنْ يَّكُونَ (4:170, printed p105). The yā' body is a different blue shade; only the green shadda is tagged.
- r06 — izhar: nūn in مِنْ before ʿayn in عِندِ (2:78, p12), printed black.
- r09 — shafawi izhar: final mīm of عَلَيْهِمْ before وَلَا (1:7, p1), printed black.
- r23 — identical-letter idgham: final lām of بَل before لَّا (52:31, p525), printed black.
- r25 — light rā': final rā' in نَصِيرٍ (2:119, p19), printed black.
- r26 — tafkhim of the pronounced second lām in اَ۬للَّهَ after إِنَّ (2:25, p5), dark blue.
- r17 — madd arid: yā' in اَ۬لْعَٰلَمِينَ at stop (2:121, p19), orange.
- r18 — madd al-līn: wāw in خَوْفٍ (106:5, p602), orange; the printed Quraysh verse marker is five, not four.

### Black-family rules and unresolved r20

The publisher's two-page key assigns black to izhar, shafawi izhar, madd badal, idgham mutamathilayn, and tarqiq ar-ra. Four of these now have exact black-letter examples (r06, r09, r23, r25). These are recorded as black/no-recolour evidence, not as high-contrast highlights. The fifth, r20 madd badal, remains unresolved at letter level: the candidate أُوتُوا on p15 has adjacent orange marking, and I have not isolated the intended black madd letter without risking a false assignment.

### Scope and release gate

Despite the larger sample, this is **not** a complete 604-page map. Only 18 of 604 printed pages have direct manual glyph review; no page yet has a complete all-rule letter map. r20 lacks a verified letter span, and many occurrences of every represented rule remain unenumerated. Production colouring must remain disabled. The QTE layer stays independent from publisher annotations. A release claiming full Dar Al-Ma'arifah colouring is not approved.

Supporting ledgers:
- `docs/dar-almaarifah-warsh-verified-glyph-spans.json` — sampled glyph/mark evidence.
- `docs/dar-almaarifah-page-review-ledger.json` — partially reviewed page ledger.
- `docs/dar-almaarifah-warsh-manual-glyph-review-v2-ar.md` — Arabic audit summary.
- `scripts/validate-dar-almaarifah-verified-glyph-spans.js` — regression checks.

Last updated: 2026-12-18.


## 2026-12-18 — r20 madd-badal conflict retained outside the verified map

Two additional 300-DPI page crops were reviewed:
- Printed page 6, 2:30, token 1 `ءَادَمَ`: an orange vertical mark appears at the madd-bearing alif.
- Printed page 14, 2:92, token 23 `إِيمَٰنُكُمُۥٓ`: an orange mark appears at or adjacent to the madd-bearing yāʾ.

Both observations conflict with the publisher's two-page rule table, which assigns **black** to r20 madd badal. Neither has been promoted to a verified glyph span. They are stored separately in `disputedCandidates` in the evidence JSON and in the page ledger, with `letterSpanVerified=false` and `publisherColorVerified=false`. This keeps the conflict traceable without falsely colouring either letter.

The regression script now explicitly requires two disputed r20 records to remain outside the 44 verified spans. The 604-page production approval gate remains closed until this colour mismatch and the full occurrence map are resolved.

Last updated: 2026-12-18.


## تدقيق جديد وحالة البيانات — 2026-12-28

### ما أُنجز
- فُحص ملف دار المعرفة الأصلي ذي 606 صفحات PDF بصرياً عند نهايته: آخر صفحتين هما صفحتا المصحف المطبوعتان 603 و604، وليستا ملحق شرح القواعد.
- فُرغت عجلة الناشر بصرياً إلى 28 قطاعاً، وفُصل تفريغها عن جدول الأمثلة ذي الصفحتين. أُنشئ جدول crosswalk حتى لا تُدمج المسميات المختلفة آلياً.
- فُحصت 30 سجلاً مرشحاً من ملف anchor review مقابل نص ورش المطبوع: 27 سجلاً لها سورة وآية وصفحة؛ تطابقت مراجع الصفحة والآية الـ27 كلها مع بيانات نص ورش، وظهرت أمثلة السجلات الـ27 بعد تطبيع الرسم العثماني، كما تقع فهارس الكلمات الـ27 ضمن حدود الآيات. ثلاثة سجلات لا تملك موضع آية/صفحة مفهرساً بعد.
- فُحصت مخرجات استخراج ألوان الصفحات: 604/604 صفحة عولجت، مع 272,633 مكوّناً لونياً مصنفاً إلى ثماني مجموعات تقنية.
- مخرجات محاذاة السطور: 8,866 نطاقاً هندسياً؛ 179,104 مكوّنات مسندة إلى نطاق سطر (65.7%) و93,529 غير مسندة (34.3%). هذه هندسة صفحات فقط، وليست ربطاً بالكلمة أو الحرف.
- تجميع الصفوف المرشح: 6,026 مجموعة رأسية في 604 صفحة؛ لا يعني ذلك اعتماد الأسطر أو تعيين القاعدة.

### بيانات العجلة الـ28
تم إنشاء الملف `docs/dar-almaarifah-28-wheel-taxonomy.csv` لقطاعات العجلة الـ28، مع فئة اللون ودليل القراءة. كما أنشئ `docs/dar-almaarifah-poster-wheel-crosswalk.csv` لمقارنة أسماء جدول الأمثلة بعجلة الناشر. تبقى بعض علاقات الربط غير محسومة: من أمثلتها الإخفاء الشفوي والإظهار الشفوي والإدغام المتماثل واللازم الكلمي المخفف في الجدول التفصيلي مقابل عدم ظهورها كقطاعات مستقلة واضحة بالعجلة، وفي المقابل مد العوض ومد الفرق والروم والإشمام وهمزة الوصل واللام القمرية في العجلة.

### النسبة
لا توجد نسبة مطابقة حرفية نهائية موثوقة حتى هذا التاريخ. نسبة معالجة الصور 100% لا تعني مطابقة ألوان، ونسبة إسناد السطور 65.7% لا تعني مطابقة الأحكام. لا توجد حتى الآن قاعدة بيانات حرفية مراجعة تثبت لكل موضع: السورة، الآية، الكلمة، الحرف، القاعدة، لون دار المعرفة، وصورة الدليل. لذلك عدد المواضع الحرفية المعتمدة في سجل المطابقة النهائي ما زال صفراً، ولا يجوز تحويل أعداد البقع أو السطور إلى نسبة مطابقة.

### ملفات التدقيق
- `docs/dar-almaarifah-28-wheel-taxonomy.csv`
- `docs/dar-almaarifah-poster-wheel-crosswalk.csv`
- `docs/dar-almaarifah-warsh-progress-metrics.json`
- `docs/dar-almaarifah-warsh-anchor-text-validation.csv`

لم يُفعّل تلوين غير متحقق في `main`. تبقى QTE طبقة مستقلة عن دار المعرفة، ولا يجوز إعادة تسميتها على أنها مطابقة الناشر.


### Clarification of identifiers and extraction gap (2026-12-28)

The wheel taxonomy uses `W01`–`W28`; the review-anchor register uses its own `r01`–`r28` identifiers. These namespaces are not mapped one-to-one. The eight extracted pixel-color classes do not include an independent `black_special` class, although black-labelled wheel examples include madd al-badal, izhar and tarqiq al-ra'. This is another unresolved coverage gap, so page extraction must not be reported as complete publisher-colour matching.


## Word boxes and glyph-cluster candidate map (2026-12-28)

A new candidate map is available as `dar-almaarifah-warsh-letter-map-candidates-2026-12-28.zip` (local deliverable). It uses exact KFGQPC verse line-start/end data, page image line bands, font-aware RTL word segmentation, and HarfBuzz shaping with the exact KFGQPC Warsh font.

- 587/604 printed pages processed automatically (97.19%).
- 75,843 candidate word boxes.
- 260,789 of 263,962 color components on the included pages associated with candidate word boxes (98.80% association coverage).
- 194,134 components have a candidate shaped glyph cluster overlap; 66,646 remain word-box-only due to low-confidence word segmentation.
- 17 pages remain for manual reconstruction: 1,2,85,317,354,355,594–604.

The association coverage is not a publisher-match rate. HarfBuzz clusters can contain a letter plus diacritics or connected letters; they are candidate glyph clusters, not adjudicated individual letters. The eight extracted pixel color families are not equivalent to the publisher's 28 rules. Zero letter spans and zero rule/color assignments have been approved as final publisher matches at this point. The candidate map is not loaded by NOOR and no app build has been made.


### Rollover repair and updated coverage (2026-12-28)

Three pages (85, 317, 354) were recovered by treating an ayah whose line_end wraps to 1/2 as continuing to the last line (15) of the current printed page. The candidate map now covers 590/604 pages (97.68%), with 76,294 word boxes and 262,066/265,241 color components associated with candidate word boxes (98.80%). HarfBuzz returns 195,110 glyph-cluster candidates (74.45% of word-associated components).

Printed page 355 remains excluded because its top two lines continue the prior page's ayah, while the page-local KFGQPC verse table begins at line 3. Pages 1–2 and 594–604 also remain manual. These are candidate geometry statistics, not rule/color approval; zero final publisher letter spans/rule assignments have been approved.


### Final-page candidate extension (2026-12-28)

Pages 594 and 596 have been included as candidate maps because their unique source line IDs match their detected image line bands. They contain many low-confidence/fallback word boxes due to basmalas and surah-heading layout and must be reviewed. The updated candidate map now covers 592/604 pages (98.01%), with 76,493 word boxes and 263,093/266,289 color components associated with candidate word boxes (98.80%). HarfBuzz reports 195,596 glyph-cluster candidates (74.34% of word-associated components).

Remaining manual pages: 1, 2, 355, 595, 597–604. Page 355's first two visible text lines continue the previous page's ayah but have no page-local row. Pages 595 and 597–604 have surah banners/basmalas that cause line-band count mismatches. No publisher rule/letter/color mapping is approved by these geometric candidate statistics.


### Publisher legend correction (2026-12-28)

The original printed page 137 legend (PDF page 139) was reread directly. It defines seven semantic color groups: pink = madd 6 obligatory; yellow = saturated madd 6; orange = madd 2/4/6 permissible; green = ikhfa and ghunnah locations (2 counts); grey = idgham and unpronounced letters; dark blue = tafkhim; cyan = qalqalah. The exact Arabic legend was transcribed into `docs/dar-almaarifah-publisher-color-legend.csv`.

Earlier taxonomy/crosswalk assignments that put permissive madd in pink are not verified and must be reviewed; the legend explicitly marks permissible 2/4/6 madd in orange and obligatory 6-count madd in pink. The eight technical image-extraction classes are not the same as these seven publisher legend groups. No per-letter assignments are promoted to verified by this correction.


### Page 601 600-DPI visual verification extension (2026-12-28)

The manual verified glyph-span ledger increased from 44 to 62 entries after reviewing printed page 601 (PDF page 603) at 600 DPI and matching 18 additional colored letter/mark spans to KFGQPC Warsh verse tokens. The reviewed page includes Surahs al-Asr, al-Humazah, and al-Fil. The special multi-surah layout means exact printed row numbers remain null; page, surah, ayah, word and letter coordinates are recorded. The ledger still covers only 18 reviewed pages and 27/28 rules; r20 remains unresolved. No full occurrence census or 604-page final approval is claimed.
