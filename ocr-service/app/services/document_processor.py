import io
import time
from typing import List
import numpy as np
from PIL import Image, ImageOps
from app.core.config import settings
from app.engines.ocr_engine import OcrEngine
from app.schemas.document import (
    OcrDocumentResponse,
    OcrPageResult,
    ProcessingMetadata,
    TextBlock,
)
from app.services.image_preprocessor import preprocess_image_conditionally
from app.services.pdf_extractor import extract_native_pdf_pages, render_pdf_page_to_bgr
from app.services.table_extractor import group_blocks_into_tables
from app.utils.coordinates import polygon_to_bbox
from app.utils.file_validation import validate_upload_bytes


class DocumentProcessor:
    def __init__(self, ocr_engine: OcrEngine) -> None:
        self.ocr_engine = ocr_engine

    def process_document(
        self,
        data: bytes,
        language: str | None = None,
    ) -> OcrDocumentResponse:
        started = time.perf_counter()
        target_lang = language or settings.default_language
        fmt, _page_count = validate_upload_bytes(data)

        if fmt in ("jpeg", "png"):
            return self._process_image_document(data, target_lang, started)
        return self._process_pdf_document(data, target_lang, started)

    def _process_image_document(
        self,
        data: bytes,
        language: str,
        started: float,
    ) -> OcrDocumentResponse:
        with Image.open(io.BytesIO(data)) as raw_img:
            oriented = ImageOps.exif_transpose(raw_img).convert("RGB")
            rgb = np.array(oriented)
            bgr = rgb[:, :, ::-1].copy()

        prep = preprocess_image_conditionally(bgr)
        ocr_res = self.ocr_engine.recognize(prep.image, language=language)

        blocks: List[TextBlock] = []
        for idx, line in enumerate(ocr_res.lines, start=1):
            bbox = polygon_to_bbox(
                line.polygon,
                page_width=prep.original_width,
                page_height=prep.original_height,
                scale_x=prep.scale_x,
                scale_y=prep.scale_y,
            )
            blocks.append(
                TextBlock(
                    id=f"page-1-block-{idx:03d}",
                    text=line.text,
                    confidence=line.confidence,
                    boundingBox=bbox,
                    sourceMethod="ocr",
                )
            )

        tables = group_blocks_into_tables(blocks, page_number=1)
        warnings = list(ocr_res.warnings)
        if not blocks:
            warnings.append("No text detected in uploaded image.")

        duration_ms = int((time.perf_counter() - started) * 1000)
        return OcrDocumentResponse(
            documentType="image",
            pageCount=1,
            status="success" if blocks else "unreadable",
            pages=[
                OcrPageResult(
                    pageNumber=1,
                    processingMethod="ocr" if blocks else "unreadable",
                    width=float(prep.original_width),
                    height=float(prep.original_height),
                    rotation=0,
                    textBlocks=blocks,
                    tables=tables,
                    warnings=warnings,
                )
            ],
            warnings=warnings,
            processingMetadata=ProcessingMetadata(
                durationMs=duration_ms,
                ocrPages=1 if blocks else 0,
                nativePages=0,
                unreadablePages=0 if blocks else 1,
                engine=ocr_res.engine_name,
                language=language,
            ),
        )

    def _process_pdf_document(
        self,
        data: bytes,
        language: str,
        started: float,
    ) -> OcrDocumentResponse:
        native_pages = extract_native_pdf_pages(data)
        pages_out: List[OcrPageResult] = []
        doc_warnings: List[str] = []

        native_count = 0
        ocr_count = 0
        mixed_count = 0
        unreadable_count = 0
        engine_used = "pdfplumber"

        for npage in native_pages:
            if npage.category == "digital":
                native_count += 1
                pages_out.append(
                    OcrPageResult(
                        pageNumber=npage.page_number,
                        processingMethod="native_pdf",
                        width=npage.width,
                        height=npage.height,
                        rotation=npage.rotation,
                        textBlocks=npage.text_blocks,
                        tables=npage.tables,
                        warnings=[],
                    )
                )
                continue

            if npage.category == "unreadable":
                unreadable_count += 1
                warn = f"Page {npage.page_number} contains no extractable text or images."
                doc_warnings.append(warn)
                pages_out.append(
                    OcrPageResult(
                        pageNumber=npage.page_number,
                        processingMethod="unreadable",
                        width=npage.width,
                        height=npage.height,
                        rotation=npage.rotation,
                        textBlocks=[],
                        tables=[],
                        warnings=[warn],
                    )
                )
                continue

            # scanned or mixed: render and run OCR on image regions
            if npage.category == "mixed" and npage.text_blocks:
                mixed_count += 1
                pages_out.append(
                    OcrPageResult(
                        pageNumber=npage.page_number,
                        processingMethod="mixed",
                        width=npage.width,
                        height=npage.height,
                        rotation=npage.rotation,
                        textBlocks=npage.text_blocks,
                        tables=npage.tables,
                        warnings=["Page contains embedded images alongside native PDF text."],
                    )
                )
                continue

            # Full scanned page OCR
            bgr = render_pdf_page_to_bgr(data, npage.page_number - 1, dpi=settings.render_dpi)
            prep = preprocess_image_conditionally(bgr)
            ocr_res = self.ocr_engine.recognize(prep.image, language=language)
            engine_used = ocr_res.engine_name

            blocks: List[TextBlock] = []
            for idx, line in enumerate(ocr_res.lines, start=1):
                bbox = polygon_to_bbox(
                    line.polygon,
                    page_width=prep.original_width,
                    page_height=prep.original_height,
                    scale_x=prep.scale_x,
                    scale_y=prep.scale_y,
                )
                blocks.append(
                    TextBlock(
                        id=f"page-{npage.page_number}-block-{idx:03d}",
                        text=line.text,
                        confidence=line.confidence,
                        boundingBox=bbox,
                        sourceMethod="ocr",
                    )
                )

            tables = group_blocks_into_tables(blocks, page_number=npage.page_number)
            if blocks:
                ocr_count += 1
                method = "ocr"
                page_warnings: List[str] = []
            else:
                unreadable_count += 1
                method = "unreadable"
                page_warnings = [f"OCR could not detect readable text on page {npage.page_number}."]
                doc_warnings.extend(page_warnings)

            pages_out.append(
                OcrPageResult(
                    pageNumber=npage.page_number,
                    processingMethod=method,
                    width=npage.width,
                    height=npage.height,
                    rotation=npage.rotation,
                    textBlocks=blocks,
                    tables=tables,
                    warnings=page_warnings,
                )
            )

        if unreadable_count == len(pages_out):
            status = "unreadable"
            doc_type = "unreadable"
        elif unreadable_count > 0:
            status = "partial"
            doc_type = "mixed_pdf"
        elif ocr_count > 0 and native_count == 0 and mixed_count == 0:
            status = "success"
            doc_type = "scanned_pdf"
        elif native_count > 0 and ocr_count == 0 and mixed_count == 0:
            status = "success"
            doc_type = "digital_pdf"
        else:
            status = "success"
            doc_type = "mixed_pdf"

        duration_ms = int((time.perf_counter() - started) * 1000)
        return OcrDocumentResponse(
            documentType=doc_type,
            pageCount=len(pages_out),
            status=status,
            pages=pages_out,
            warnings=doc_warnings,
            processingMetadata=ProcessingMetadata(
                durationMs=duration_ms,
                ocrPages=ocr_count,
                nativePages=native_count,
                mixedPages=mixed_count,
                unreadablePages=unreadable_count,
                engine=engine_used,
                language=language,
            ),
        )
