#!/usr/bin/env python3
"""Geometrically associate Dar Al-Ma'arifah color fragments with detected text-line bands.

This is a candidate index only. It does not infer surah/ayah/word/letter and must
not be used as a final tajweed coloring map without textual and visual review.
"""
import argparse, gzip, json
from pathlib import Path
import cv2, fitz, numpy as np

def detect_bands(page, mushaf_page, dpi=144):
    pix=page.get_pixmap(matrix=fitz.Matrix(dpi/72,dpi/72), colorspace=fitz.csGRAY, alpha=False)
    a=np.frombuffer(pix.samples,np.uint8).reshape(pix.height,pix.width)
    h,w=a.shape
    # Central text column avoids the vertical decorative frame; color spans retain full-page coordinates.
    x0,x1=int(w*.18),int(w*.82)
    y0,y1=int(h*.035),int(h*.935)
    crop=a[y0:y1,x0:x1]
    proj=(crop<150).sum(axis=1)
    smooth=np.convolve(proj,np.ones(5,dtype=np.float32),mode="same")/5
    threshold=max(8.0,(x1-x0)*.012)
    active=np.where(smooth>=threshold)[0]
    runs=[]
    if len(active):
        start=prev=int(active[0])
        for yy in active[1:]:
            yy=int(yy)
            if yy>prev+3:
                runs.append((start,prev)); start=yy
            prev=yy
        runs.append((start,prev))
    merged=[]
    for start,end in runs:
        if merged and start-merged[-1][1]<=7: merged[-1]=(merged[-1][0],end)
        else: merged.append((start,end))
    bands=[]
    for start,end in merged:
        mass=int(proj[start:end+1].sum())
        if end-start>=6 and mass>=threshold*4:
            bands.append({"y_min":round((y0+start)/h,6),"y_max":round((y0+end)/h,6),
                          "y_center":round((y0+(start+end)/2)/h,6),"ink_mass":mass})
    return bands

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--pdf",required=True,type=Path)
    ap.add_argument("--colors",required=True,type=Path)
    ap.add_argument("--output",required=True,type=Path)
    ap.add_argument("--dpi",type=int,default=144)
    args=ap.parse_args()
    src=json.loads(args.colors.read_text(encoding="utf-8"))
    doc=fitz.open(args.pdf)
    if doc.page_count!=606 or len(src.get("pages",[]))!=604:
        raise SystemExit("Expected 606 PDF pages and exactly 604 printed-page color records")
    summary={"pages":0,"line_bands":0,"components":0,"assigned":0,"unassigned":0,"pages_with_15_lines":0}
    for rec in src["pages"]:
        mp=int(rec["mushaf_page"])
        bands=detect_bands(doc.load_page(int(rec["pdf_page"])-1),mp,args.dpi)
        spans=[]
        for group in rec.get("color_groups",[]):
            for span in group.get("spans",[]):
                spans.append((group["rule_color"],span))
        assigned=[]; unassigned=[]
        for color,span in spans:
            cy=float(span["y"])+float(span["h"])/2
            if not bands:
                unassigned.append({"rule_color":color,**span}); continue
            idx=min(range(len(bands)),key=lambda i:abs(cy-bands[i]["y_center"]))
            dist=abs(cy-bands[idx]["y_center"])
            item={"rule_color":color,**span}
            if dist<=.014:
                item.update({"line_candidate":idx+1,"line_center_y":bands[idx]["y_center"],"distance":round(dist,6)})
                assigned.append(item)
            else: unassigned.append(item)
        rec["detected_line_bands"]=bands
        rec["line_color_candidates"]=assigned
        rec["unassigned_color_components"]=unassigned
        rec["line_status"]="geometric-candidate-only"
        summary["pages"]+=1;summary["line_bands"]+=len(bands);summary["components"]+=len(spans)
        summary["assigned"]+=len(assigned);summary["unassigned"]+=len(unassigned)
        if len(bands)==15:summary["pages_with_15_lines"]+=1
    result={"schema":"dar-almaarifah-warsh-line-candidates-v1","source":src["source"],
            "coverage":src["coverage"],"method":"144dpi grayscale ink projection; central text column; nearest line center within 1.4% page height",
            "warning":"Line candidates are geometric only, not publisher-certified line numbers. They do not identify surah, ayah, word, or letter and are not approved for final tajweed coloring.",
            "summary":summary,"pages":src["pages"]}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    with gzip.open(args.output,"wt",encoding="utf-8") as f:json.dump(result,f,ensure_ascii=False,separators=(",",":"))
    print(json.dumps(summary,ensure_ascii=False))
if __name__=="__main__": main()
