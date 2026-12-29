#!/usr/bin/env python3
"""Extract geometric text-row centers from the 604-page Dar Al-Ma'arifah Warsh scan.

This creates page-layout candidates only. It does not assign Quran words or
letters to coordinates and must not be treated as publisher-approved tajweed
coloring. Printed Mushaf page 1 is PDF page 3.
"""
import argparse
import gzip
import json
from pathlib import Path

import fitz
import numpy as np
from scipy.signal import find_peaks


def detect_rows(page, dpi=144):
    pix = page.get_pixmap(
        matrix=fitz.Matrix(dpi / 72, dpi / 72),
        colorspace=fitz.csGRAY,
        alpha=False,
    )
    image = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)
    height, width = image.shape
    x0, x1 = int(width * 0.08), int(width * 0.92)
    y0, y1 = int(height * 0.05), int(height * 0.93)
    crop = image[y0:y1, x0:x1]
    projection = (crop < 150).sum(axis=1).astype(np.float32)
    smooth = np.convolve(projection, np.ones(9, dtype=np.float32) / 9, mode="same")
    peaks, props = find_peaks(
        smooth,
        distance=max(15, int(height * 0.035)),
        prominence=max(4.0, float(smooth.max()) * 0.025),
    )
    rows = []
    for index, peak in enumerate(peaks, 1):
        y = int(peak + y0)
        rows.append({
            "line_candidate": index,
            "center_y": round(y / height, 6),
            "center_px": y,
            "prominence": round(float(props["prominences"][index - 1]), 2),
        })
    return {"width": width, "height": height, "rows": rows}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--dpi", type=int, default=144)
    args = parser.parse_args()

    document = fitz.open(args.pdf)
    if document.page_count != 606:
        raise SystemExit(f"Expected 606 PDF pages; received {document.page_count}.")

    pages = []
    distribution = {}
    for mushaf_page in range(1, 605):
        # Printed page 1 maps to PDF page 3 (zero-based page index 2).
        detected = detect_rows(document.load_page(mushaf_page + 1), args.dpi)
        count = len(detected["rows"])
        distribution[count] = distribution.get(count, 0) + 1
        if mushaf_page <= 2 or mushaf_page >= 601:
            status = "special-layout"
        elif count == 15:
            status = "standard-15-row-candidate"
        else:
            status = "row-count-review"
        pages.append({
            "mushaf_page": mushaf_page,
            "pdf_page": mushaf_page + 2,
            "layout_status": status,
            "row_count": count,
            "rows": detected["rows"],
        })

    summary = {
        "printed_pages": 604,
        "row_count_distribution": distribution,
        "standard_15_row_candidates": sum(
            page["layout_status"] == "standard-15-row-candidate" for page in pages
        ),
        "special_layout_pages": sum(
            page["layout_status"] == "special-layout" for page in pages
        ),
        "review_pages": sum(
            page["layout_status"] == "row-count-review" for page in pages
        ),
    }
    result = {
        "schema": "dar-almaarifah-warsh-visual-row-centers-v1",
        "source_pdf": "tajwid-warsh.pdf supplied by user; PDF pages 3-606 map to printed pages 1-604",
        "dpi": args.dpi,
        "method": "grayscale projection over central 84% width; 9px smoothing; peak spacing >=3.5% page height; dark threshold 150",
        "warning": "Geometric row centers only. They do not prove exact word/letter coordinates or rule identity. Non-15-row pages require manual review.",
        "summary": summary,
        "pages": pages,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with gzip.open(args.out, "wt", encoding="utf-8") as target:
        json.dump(result, target, ensure_ascii=False, separators=(",", ":"))
    print(json.dumps(summary, ensure_ascii=False))


if __name__ == "__main__":
    main()
