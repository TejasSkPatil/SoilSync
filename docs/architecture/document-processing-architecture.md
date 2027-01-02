# Document Processing Architecture (Phase 12.3)

SoilSync's Phase 12.3 document processing layer introduces a dedicated Python FastAPI microservice (`ocr-service/`) that converts uploaded soil report PDFs and images into structured text blocks, tables, and normalized top-left `[0, 1]` bounding boxes without coupling OCR dependencies into the Node.js backend.

## End-to-End Processing Flow

```mermaid
flowchart TD
    Upload["Uploaded File (PDF / JPEG / PNG)"] --> Validate["validate_upload_bytes()<br/>Magic bytes, size, pixel cap, encryption, page limit"]
    Validate -->|PDF| Inspect["Per-page inspection via pdfplumber"]
    Validate -->|JPEG / PNG| Exif["EXIF transpose & RGB->BGR"]
    Inspect --> Classify{"classify_pdf_page()"}
    Classify -->|digital| Native["extract_native_pdf_pages()<br/>pdfplumber words & tables"]
    Classify -->|scanned / mixed| Render["render_pdf_page_to_bgr()<br/>pypdfium2 at 200 DPI"]
    Exif --> Preprocess
    Render --> Preprocess["preprocess_image_conditionally()<br/>Resize >1600px + CLAHE if low contrast"]
    Preprocess --> Paddle["PaddleOcrEngine.recognize()<br/>PP-OCRv4 CPU inference (FLAGS_enable_pir_api=0)"]
    Paddle --> Coords["polygon_to_bbox()<br/>Top-left [0, 1] normalization"]
    Native --> Coords
    Coords --> Tables["group_blocks_into_tables()<br/>Deterministic row/col clustering"]
    Tables --> Contract["OcrDocumentResponse<br/>(contracts/schemas/ocr-document.schema.json)"]
```

## Design Boundaries

- **Hybrid Extraction**: Digital-born PDFs use `pdfplumber` directly (`native_pdf`), avoiding unnecessary rasterization and preserving exact vector coordinates. Scanned PDFs and camera images fall back to `pypdfium2` + `OpenCV` + `PaddleOCR` (`ocr`).
- **Isolated Runtime**: PaddlePaddle/PaddleOCR and native image libraries run inside `ocr-service/` on port `8001` behind `OCR_ENABLED` (default `false` in Node.js), so existing Gemini extraction and backend workflows remain unaffected until Phase 12.4+.
- **Bounded Execution**: `DocumentProcessor` enforces `OCR_MAX_FILE_SIZE_BYTES` (10 MB), `OCR_MAX_PAGES` (10 pages), `OCR_MAX_IMAGE_PIXELS` (25M pixels), `OCR_MAX_CONCURRENCY` (2), and `OCR_REQUEST_TIMEOUT_SEC` (60s).
