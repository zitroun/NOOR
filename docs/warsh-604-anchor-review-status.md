# Warsh Dar Al-Ma'arifah — 604-page anchor review

Branch: `audit/warsh-dar-almaarifah-28`

## Scope completed
- Source PDF: Dar Al-Ma'arifah Warsh Mushaf, 606 PDF pages.
- Printed Mushaf pages: 604 (PDF pages 3–606).
- Color-coordinate extraction: 604/604 pages.
- Candidate connected components: 272,633.
- Geometric line-band candidates: 7,998.
- Components assigned to a nearest geometric line band: 157,923.
- Components without a line assignment: 114,710.

## Rule-example anchor review
The existing 28-rule source-table transcription was cross-indexed against its example phrase candidates. The review index contains 29 example rows (including multiple examples for rules r01 and r21). Two rule entries have no indexed example occurrence in the current candidate file (r16 and r19); r17's phrase candidate currently has zero matches.

Every example row remains explicitly **unverified** for publisher-colored glyph boundaries. The page scan only supplies color-region coordinates; the KFGQPC page/line/word candidates do not prove which exact letters the publisher colored. Nearest-line assignment is geometric and not a semantic line number.

## Artifacts generated in the working session
- `dar-almaarifah-warsh-604-line-candidates-v1.json.gz`: complete page-level color component and geometric line candidate index.
- `dar-almaarifah-warsh-604-page-summary.csv`: page-level counts.
- `dar-almaarifah-warsh-28-anchor-review.csv`: 28-rule example review index.
- `dar-almaarifah-warsh-28-anchor-visual-atlas.pdf`: visual atlas of 27 example page anchors with candidate color-region outlines.

## Production gate
Do not enable these candidate coordinates as final production coloring. The 28-rule taxonomy and broad color families are not equivalent to a verified page/ayah/word/letter map. Final approval requires visual confirmation of the precise glyph span and rule identity for each occurrence, plus regression checks on the full 604-page edition.
