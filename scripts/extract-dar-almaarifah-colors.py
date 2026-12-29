#!/usr/bin/env python3
"""Extract page-coordinate color spans from the scanned Dar Al-Ma'arifah Warsh mushaf.

This is a source-image indexing stage, not an ayah/word/letter transcription.
It preserves page coordinates and publisher legend classes for a later alignment
stage. It intentionally does not infer surah, ayah, word, or letter identities.
"""
from __future__ import annotations
import argparse
import json
from pathlib import Path
import fitz
import cv2
import numpy as np

# RGB samples measured from the publisher's printed legend on PDF page 606.
PALETTE = {
    "madd_6_lazim": (166, 11, 88),
    "madd_6_mushba": (222, 2, 117),
    "madd_2_4_6_jaiz": (230, 135, 19),
    "madd_2": (224, 174, 10),
    "ikhfa_ghunna": (10, 154, 57),
    "idgham_silent": (159, 159, 159),
    "tafkhim": (0, 105, 144),
    "qalqalah": (5, 170, 219),
}


def extract_page(page: fitz.Page, mushaf_page: int, dpi: int, tolerance: float = 58.0):
    scale = dpi / 72.0
    pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), colorspace=fitz.csRGB, alpha=False)
    rgb = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, 3)
    h, w = rgb.shape[:2]
    # Ignore the outer frame and printed footer/key; retain the page's text field.
    x0, x1 = int(w * .095), int(w * .905)
    y0, y1 = int(h * .13), int(h * .925)
    region = rgb[y0:y1, x0:x1].astype(np.float32)
    palette_names = list(PALETTE)
    palette = np.array([PALETTE[n] for n in palette_names], dtype=np.float32)
    distances = np.sqrt(((region[:, :, None, :] - palette[None, None, :, :]) ** 2).sum(axis=3))
    nearest = distances.argmin(axis=2)
    best = distances.min(axis=2)
    result = []
    for idx, name in enumerate(palette_names):
        # Gray is more easily confused with antialiasing on black text, so use a
        # stricter match for that swatch. The gray group remains provisional.
        limit = 28.0 if name == "idgham_silent" else tolerance
        mask = ((nearest == idx) & (best <= limit)).astype(np.uint8) * 255
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8))
        count, labels, stats, centroids = cv2.connectedComponentsWithStats(mask, 8)
        boxes = []
        for label in range(1, count):
            x, y, bw, bh, area = map(int, stats[label])
            if area < 4 or bw > w * .22 or bh > h * .10:
                continue
            boxes.append({
                "x": round((x + x0) / w, 5),
                "y": round((y + y0) / h, 5),
                "w": round(bw / w, 5),
                "h": round(bh / h, 5),
                "pixels": area,
            })
        if boxes:
            boxes.sort(key=lambda b: (b["y"], b["x"]))
            result.append({"rule_color": name, "rgb_legend": list(PALETTE[name]), "spans": boxes})
    return {
        "mushaf_page": mushaf_page,
        "pdf_page": mushaf_page + 2,
        "width": w,
        "height": h,
        "coordinate_space": "normalized_0_to_1",
        "color_groups": result,
        "colored_component_count": sum(len(g["spans"]) for g in result),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf", type=Path)
    ap.add_argument("--start", type=int, default=1, help="first printed mushaf page (1..604)")
    ap.add_argument("--end", type=int, default=604, help="last printed mushaf page (1..604)")
    ap.add_argument("--dpi", type=int, default=144)
    ap.add_argument("--output", type=Path, required=True)
    args = ap.parse_args()
    if not (1 <= args.start <= args.end <= 604):
        ap.error("page range must be within printed mushaf pages 1..604")
    doc = fitz.open(args.pdf)
    if doc.page_count != 606:
        raise SystemExit(
            f"Expected 606 PDF pages (2 preliminaries + 604 mushaf pages); found {doc.page_count}"
        )
    pages = [
        extract_page(doc.load_page(p + 1), p, args.dpi)
        for p in range(args.start, args.end + 1)
    ]
    payload = {
        "schema": "dar-almaarifah-warsh-page-colors-v1",
        "source": {
            "title": "مصحف التجويد برواية ورش عن نافع من طريق الأزرق",
            "publisher": "دار المعرفة",
            "pdf_pages": 606,
            "mushaf_pages": 604,
            "preliminary_pdf_pages": 2,
        },
        "legend_rgb_samples": PALETTE,
        "coverage": {
            "start_mushaf_page": args.start,
            "end_mushaf_page": args.end,
            "pages_processed": len(pages),
            "dpi": args.dpi,
        },
        "limitations": [
            "This output contains page-coordinate color components, not tajweed occurrences.",
            "It does not assert surah/ayah/word/letter alignment.",
            "Gray components are provisional because grayscale antialiasing can resemble the gray legend swatch.",
            "Connected components may split one printed letter into several fragments.",
        ],
        "pages": pages,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(json.dumps({
        "output": str(args.output),
        "pages": len(pages),
        "components": sum(p["colored_component_count"] for p in pages),
        "dpi": args.dpi,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
