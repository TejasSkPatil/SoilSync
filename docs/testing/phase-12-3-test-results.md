# Phase 12.3 Test Results

All test suites were executed after the final Phase 12.3 edits on branch `feature/phase-12-3-document-ocr-engine`.

## 1. Python OCR Service (`pytest`)

- **Command**:
  ```bash
  PYTHONPATH=ocr-service OCR_MODEL_CACHE_DIR=ocr-service/models ocr-service/.venv/bin/pytest ocr-service/tests -v
  ```
- **Result**: **7 passed, 2 warnings in 17.85s**
  - `ocr-service/tests/integration/test_real_ocr.py::test_real_paddleocr_extracts_english_soil_report_png` (live `PaddleOCR` `PP-OCRv4` CPU inference) — `PASSED`
  - `ocr-service/tests/unit/test_pipeline.py::test_coordinate_normalization_and_bounds` — `PASSED`
  - `ocr-service/tests/unit/test_pipeline.py::test_page_classifier` — `PASSED`
  - `ocr-service/tests/unit/test_pipeline.py::test_file_validation_rejects_corrupted_and_unsupported` — `PASSED`
  - `ocr-service/tests/unit/test_pipeline.py::test_digital_pdf_native_extraction_preserves_tables_and_coordinates` — `PASSED`
  - `ocr-service/tests/unit/test_pipeline.py::test_scanned_pdf_and_image_use_ocr_and_group_tables` — `PASSED`
  - `ocr-service/tests/unit/test_pipeline.py::test_fastapi_endpoints_and_error_responses` — `PASSED`

## 2. Node.js Backend (`vitest`)

- **Command**: `npm --prefix backend test`
- **Result**: **12 test files passed (12), 173 tests passed (173)** (Duration: `12.50s`), including `backend/tests/ocr-client.test.js` (3 mocked HTTP client tests for `extractDocument` and `checkOcrServiceHealth`) and all Phase 12.1/12.2 baseline tests (`tests/extraction-baseline.test.js`, `tests/unified-extraction.test.js`).

## 3. Angular Frontend (`ng test --watch=false`)

- **Command**: `npm --prefix frontend test -- --watch=false`
- **Result**: **12 test files passed (12), 27 tests passed (27)** (Duration: `4.67s`).
