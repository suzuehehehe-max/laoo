#!/usr/bin/env python3
"""
High-resolution PDF-to-PNG renderer and intelligent slicer for dense medical quiz PDFs.

Features:
- Uses PyMuPDF (`pymupdf` / `fitz`) to render pages at high DPI (default: 280 DPI; recommended 250-300 DPI).
- Uses clip-based rendering so ultra-tall pages (e.g., scrolling web exports > 14,000 pt tall)
  are sliced cleanly without exhausting memory.
- Supports vertical slicing for tall pages and optional horizontal grid slicing for wide
  multi-column pages, with configurable overlap so no medical text or numbers are cut off.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

try:
    import pymupdf as fitz
except ImportError:
    import fitz  # type: ignore


def slugify_filename(name: str) -> str:
    """Create a clean filesystem-safe folder name from a PDF stem."""
    normalized = unicodedata.normalize("NFKD", name)
    ascii_only = "".join(ch for ch in normalized if not unicodedata.combining(ch))
    ascii_only = ascii_only.replace("đ", "d").replace("Đ", "D")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_only).strip("-").lower()
    return slug or "pdf-output"


def compute_segments(total_pt: float, max_slice_pt: float, overlap_pt: float) -> list[tuple[float, float]]:
    """
    Split a 1D range [0, total_pt] into overlapping intervals [start, end]
    where each slice is at most `max_slice_pt` long and consecutive slices
    overlap by `overlap_pt`.
    """
    if total_pt <= max_slice_pt:
        return [(0.0, total_pt)]

    step = max(max_slice_pt - overlap_pt, max_slice_pt * 0.5)
    segments: list[tuple[float, float]] = []
    start = 0.0
    while start < total_pt:
        end = min(start + max_slice_pt, total_pt)
        segments.append((start, end))
        if end >= total_pt:
            break
        start += step
    return segments


def render_pdf(
    pdf_path: Path,
    output_root: Path,
    dpi: int = 280,
    max_slice_height_px: int = 2600,
    max_slice_width_px: int = 3800,
    overlap_px: int = 180,
    cols: int | None = None,
) -> dict:
    """Render a single PDF into high-DPI sliced PNGs and return metadata manifest."""
    scale = dpi / 72.0
    max_slice_h_pt = max_slice_height_px / scale
    max_slice_w_pt = max_slice_width_px / scale
    overlap_pt = overlap_px / scale

    out_dir = output_root / slugify_filename(pdf_path.stem)
    out_dir.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(pdf_path)
    manifest = {
        "source_pdf": str(pdf_path),
        "dpi": dpi,
        "page_count": len(doc),
        "slices": [],
    }

    mat = fitz.Matrix(scale, scale)

    for page_idx, page in enumerate(doc, start=1):
        rect = page.rect
        page_w_pt = rect.width
        page_h_pt = rect.height

        # Determine horizontal slices (grid mode if page is very wide or --cols specified)
        if cols is not None and cols > 1:
            col_w_pt = (page_w_pt + overlap_pt * (cols - 1)) / cols
            x_segments = compute_segments(page_w_pt, col_w_pt, overlap_pt)
        elif page_w_pt > max_slice_w_pt:
            x_segments = compute_segments(page_w_pt, max_slice_w_pt, overlap_pt)
        else:
            x_segments = [(0.0, page_w_pt)]

        # Determine vertical slices for tall/dense pages
        y_segments = compute_segments(page_h_pt, max_slice_h_pt, overlap_pt)

        multi_y = len(y_segments) > 1
        multi_x = len(x_segments) > 1

        for row_idx, (y0, y1) in enumerate(y_segments, start=1):
            for col_idx, (x0, x1) in enumerate(x_segments, start=1):
                clip = fitz.Rect(rect.x0 + x0, rect.y0 + y0, rect.x0 + x1, rect.y0 + y1)
                pix = page.get_pixmap(matrix=mat, clip=clip, alpha=False)

                if multi_x and multi_y:
                    fname = f"page_{page_idx:03d}_r{row_idx:02d}_c{col_idx:02d}.png"
                elif multi_y:
                    fname = f"page_{page_idx:03d}_part_{row_idx:02d}.png"
                elif multi_x:
                    fname = f"page_{page_idx:03d}_col_{col_idx:02d}.png"
                else:
                    fname = f"page_{page_idx:03d}.png"

                out_file = out_dir / fname
                pix.save(str(out_file))
                manifest["slices"].append(
                    {
                        "file": str(out_file),
                        "page": page_idx,
                        "row": row_idx,
                        "col": col_idx,
                        "clip_pt": [round(clip.x0, 2), round(clip.y0, 2), round(clip.x1, 2), round(clip.y1, 2)],
                        "width_px": pix.width,
                        "height_px": pix.height,
                    }
                )

    doc.close()

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Export medical quiz PDFs in raw_pdfs/ to high-DPI sliced PNG images."
    )
    parser.add_argument(
        "--input",
        type=Path,
        default=Path("raw_pdfs"),
        help="Input PDF file or directory containing PDFs (default: raw_pdfs).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("rendered_pdfs"),
        help="Output directory for rendered PNG images (default: rendered_pdfs).",
    )
    parser.add_argument(
        "--dpi",
        type=int,
        default=280,
        help="Render resolution in DPI (recommended 250-300, default: 280).",
    )
    parser.add_argument(
        "--max-height-px",
        type=int,
        default=2600,
        help="Maximum slice height in pixels before vertical slicing (default: 2600).",
    )
    parser.add_argument(
        "--max-width-px",
        type=int,
        default=3800,
        help="Maximum slice width in pixels before horizontal slicing (default: 3800).",
    )
    parser.add_argument(
        "--overlap-px",
        type=int,
        default=180,
        help="Overlap between adjacent slices in pixels (default: 180).",
    )
    parser.add_argument(
        "--cols",
        type=int,
        default=None,
        help="Optional fixed number of horizontal columns to slice into (e.g. 2 for 2-column scans).",
    )

    args = parser.parse_args()

    if args.dpi < 250:
        print(
            f"[Warning] DPI={args.dpi} is below the recommended 250-300 DPI minimum for medical documents.",
            file=sys.stderr,
        )

    if args.input.is_file():
        pdf_files = [args.input]
    elif args.input.is_dir():
        pdf_files = sorted(args.input.glob("*.pdf"))
    else:
        print(f"Error: Input path not found: {args.input}", file=sys.stderr)
        return 1

    if not pdf_files:
        print(f"No PDF files found in: {args.input}", file=sys.stderr)
        return 1

    for pdf_file in pdf_files:
        print(f"Rendering: {pdf_file.name} at {args.dpi} DPI...")
        manifest = render_pdf(
            pdf_path=pdf_file,
            output_root=args.output,
            dpi=args.dpi,
            max_slice_height_px=args.max_height_px,
            max_slice_width_px=args.max_width_px,
            overlap_px=args.overlap_px,
            cols=args.cols,
        )
        print(
            f"  -> Exported {len(manifest['slices'])} PNG slices across {manifest['page_count']} pages "
            f"into {args.output / slugify_filename(pdf_file.stem)}/"
        )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
