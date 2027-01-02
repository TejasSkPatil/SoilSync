import io
from dataclasses import dataclass
from typing import List
import numpy as np
import pdfplumber
import pypdfium2 as pdfium
from app.schemas.document import ExtractedTable, TableCell, TextBlock
from app.services.document_classifier import PageCategory, classify_pdf_page
from app.utils.coordinates import normalize_bbox


@dataclass
class NativePdfPageData:
    page_number: int
    width: float
    height: float
    rotation: float
    category: PageCategory
    text_blocks: List[TextBlock]
    tables: List[ExtractedTable]


def extract_native_pdf_pages(pdf_bytes: bytes) -> List[NativePdfPageData]:
    pages_out: List[NativePdfPageData] = []

    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for idx, page in enumerate(pdf.pages, start=1):
            width = float(page.width or 1.0)
            height = float(page.height or 1.0)
            rotation = float(page.rotation or 0) % 360.0

            raw_text = page.extract_text() or ""
            stripped = raw_text.strip()
            printable_count = sum(1 for ch in stripped if ch.isprintable() and not ch.isspace())
            non_space_count = sum(1 for ch in stripped if not ch.isspace())
            printable_ratio = (
                printable_count / float(non_space_count) if non_space_count > 0 else 0.0
            )
            image_count = len(page.images or [])
            category = classify_pdf_page(non_space_count, printable_ratio, image_count)

            text_blocks: List[TextBlock] = []
            tables: List[ExtractedTable] = []

            if category in ("digital", "mixed"):
                # Group words into reading-order lines with exact bounding boxes
                words = page.extract_words(keep_blank_chars=False, use_text_flow=True) or []
                lines: List[List[dict]] = []
                for w in words:
                    if not lines:
                        lines.append([w])
                        continue
                    prev_top = lines[-1][0]["top"]
                    if abs(float(w["top"]) - float(prev_top)) <= 4.0:
                        lines[-1].append(w)
                    else:
                        lines.append([w])

                for b_idx, line_words in enumerate(lines, start=1):
                    line_words_sorted = sorted(line_words, key=lambda item: float(item["x0"]))
                    line_text = " ".join(str(item["text"]) for item in line_words_sorted).strip()
                    if not line_text:
                        continue
                    x0 = min(float(item["x0"]) for item in line_words_sorted)
                    y0 = min(float(item["top"]) for item in line_words_sorted)
                    x1 = max(float(item["x1"]) for item in line_words_sorted)
                    y1 = max(float(item["bottom"]) for item in line_words_sorted)
                    bbox = normalize_bbox(x0, y0, x1, y1, width, height)
                    text_blocks.append(
                        TextBlock(
                            id=f"page-{idx}-block-{b_idx:03d}",
                            text=line_text,
                            confidence=None,
                            boundingBox=bbox,
                            sourceMethod="native_pdf",
                        )
                    )

                found_tables = page.find_tables() or []
                for t_idx, tbl in enumerate(found_tables, start=1):
                    table_id = f"page-{idx}-table-{t_idx:03d}"
                    extracted_rows = tbl.extract() or []
                    cells: List[TableCell] = []
                    max_cols = 0
                    for r_idx, row_vals in enumerate(extracted_rows, start=1):
                        max_cols = max(max_cols, len(row_vals))
                        row_obj = tbl.rows[r_idx - 1] if r_idx - 1 < len(tbl.rows) else None
                        for c_idx, cell_text in enumerate(row_vals, start=1):
                            if cell_text is None:
                                continue
                            clean_cell = str(cell_text).strip()
                            if not clean_cell:
                                continue
                            cell_bbox = None
                            if row_obj and c_idx - 1 < len(row_obj.cells) and row_obj.cells[c_idx - 1]:
                                cx0, cy0, cx1, cy1 = row_obj.cells[c_idx - 1]
                                cell_bbox = normalize_bbox(
                                    float(cx0), float(cy0), float(cx1), float(cy1), width, height
                                )
                            cells.append(
                                TableCell(
                                    id=f"{table_id}-row-{r_idx:03d}-cell-{c_idx:03d}",
                                    rowIndex=r_idx,
                                    columnIndex=c_idx,
                                    text=clean_cell,
                                    confidence=None,
                                    boundingBox=cell_bbox,
                                )
                            )
                    if cells:
                        headers = [
                            str(h).strip()
                            for h in (extracted_rows[0] if extracted_rows else [])
                            if h is not None and str(h).strip()
                        ]
                        tables.append(
                            ExtractedTable(
                                id=table_id,
                                rowCount=len(extracted_rows),
                                columnCount=max_cols,
                                headers=headers,
                                cells=cells,
                                confidence=None,
                            )
                        )

            pages_out.append(
                NativePdfPageData(
                    page_number=idx,
                    width=width,
                    height=height,
                    rotation=rotation,
                    category=category,
                    text_blocks=text_blocks,
                    tables=tables,
                )
            )

    return pages_out


def render_pdf_page_to_bgr(pdf_bytes: bytes, page_index_zero_based: int, dpi: int = 200) -> np.ndarray:
    pdf = pdfium.PdfDocument(pdf_bytes)
    try:
        page = pdf[page_index_zero_based]
        scale = dpi / 72.0
        bitmap = page.render(scale=scale)
        pil_img = bitmap.to_pil().convert("RGB")
        rgb = np.array(pil_img)
        return rgb[:, :, ::-1].copy()
    finally:
        pdf.close()
