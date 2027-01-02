# OCR Service (`ocr-service/`)

The `ocr-service/` is a standalone FastAPI microservice responsible for deterministic document validation, page classification, native PDF extraction, image preprocessing, OCR inference, and table grouping.

## Module Structure

- `app/main.py`: FastAPI lifecycle, `GET /health`, `GET /ready`, `POST /api/v1/documents/extract`, `asyncio.Semaphore` concurrency limiter, and `asyncio.wait_for` request timeout.
- `app/core/config.py`: Pydantic settings (`OCR_HOST`, `OCR_PORT`, `OCR_DEFAULT_LANGUAGE`, `OCR_MAX_FILE_SIZE_BYTES`, `OCR_MAX_PAGES`, `OCR_MAX_IMAGE_PIXELS`, `OCR_PDF_RENDER_DPI`, `OCR_REQUEST_TIMEOUT_SEC`, `OCR_MAX_CONCURRENCY`, `OCR_MODEL_CACHE_DIR`, `OCR_VERSION`).
- `app/core/exceptions.py`: Typed domain exceptions (`DocumentValidationError`, `EncryptedPdfError`, `PageLimitExceededError`, `UnsupportedDocumentError`, `OcrTimeoutError`, `OcrEngineError`).
- `app/utils/file_validation.py`: Magic-byte inspection (`%PDF-`, JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`), file size cap, PDF encryption & page-count validation via `pypdfium2`, image pixel-count cap via `Pillow`, and filename sanitization.
- `app/utils/coordinates.py`: `normalize_bbox()` and `polygon_to_bbox()` for converting native PDF and scaled OCR coordinates into top-left `[0, 1]` bounding boxes.
- `app/services/document_classifier.py`: Classifies PDF pages as `digital`, `scanned`, `mixed`, or `unreadable`.
- `app/services/pdf_extractor.py`: Extracts native words/tables via `pdfplumber` and renders pages via `pypdfium2`.
- `app/services/image_preprocessor.py`: Conditionally downscales images exceeding `1600px` on the longest side (recording `scale_x`, `scale_y`) and applies CLAHE contrast enhancement only when grayscale contrast is low.
- `app/services/table_extractor.py`: Groups OCR text blocks into row/column `ExtractedTable` structures with deterministic IDs (`page-{p}-table-{t}`).
- `app/engines/ocr_engine.py` & `app/engines/paddleocr_engine.py`: Abstract `OcrEngine` interface and `PaddleOcrEngine` implementation (`FLAGS_enable_pir_api=0`, `ocr_version="PP-OCRv4"`).
- `app/services/document_processor.py`: Orchestrates end-to-end PDF and image extraction into `OcrDocumentResponse`.

## Node.js Integration

The Node.js backend communicates with `ocr-service` through `backend/src/integrations/ocr/ocr.service.js` and validates responses against `backend/src/integrations/ocr/ocr.schema.js` (aligned with `contracts/schemas/ocr-document.schema.json`). Feature flag `OCR_ENABLED` defaults to `false`.
