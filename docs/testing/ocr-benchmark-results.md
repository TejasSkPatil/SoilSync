# OCR Accuracy & Latency Benchmark Results (Phase 12.3)

Benchmark executed on macOS `x86_64` (CPU) using `ocr-service/tests/benchmark.py` with `PaddleOcrEngine` (`ocr_version="PP-OCRv4"`, `FLAGS_enable_pir_api=0`) and `pdfplumber` + `pypdfium2`.

- **Warmup latency** (initial model load + 1 inference): `10344.64 ms`
- **Command**:
  ```bash
  PYTHONPATH=ocr-service OCR_MODEL_CACHE_DIR=ocr-service/models ocr-service/.venv/bin/python ocr-service/tests/benchmark.py
  ```

## Per-Fixture Measurements

| Fixture | Type | Pages | Method | Wall Latency (ms) | Text Blocks | Tables | Avg OCR Confidence | Expected Token Recall |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| `01-digital-soil-report.pdf` | `digital_pdf` | 1 | `native_pdf` | 16.34 | 7 | 1 | — | 1.00 (8/8) |
| `02-scanned-soil-report.pdf` | `scanned_pdf` | 1 | `ocr` | 27044.81 | 18 | 1 | 0.9906 | 1.00 (8/8) |
| `04-english-soil-report.png` | `image` | 1 | `ocr` | 8401.19 | 19 | 1 | 0.9928 | 1.00 (8/8) |
| `07-rotated-soil-report.png` | `image` | 1 | `ocr` | 11950.10 | 18 | 1 | 0.9798 | 1.00 (5/5) |
| `08-low-contrast-report.png` | `image` | 1 | `ocr` | 6966.43 | 19 | 1 | 0.9482 | 1.00 (5/5) |
| `09-multiple-samples.pdf` | `digital_pdf` | 1 | `native_pdf` | 86.34 | 6 | 1 | — | 1.00 (8/8) |
| `10-multiple-pages.pdf` | `digital_pdf` | 2 | `native_pdf` | 59.88 | 10 | 2 | — | 1.00 (5/5) |

## Observed Limitations & Character Confusions

1. **Chemical Formula `O` vs `0`**: On `04-english-soil-report.png`, `PP-OCRv4` recognized `Potassium (K2O)` as `Potassium (K20)` while still recognizing `Potassium` and numeric value `210` with `0.99+` confidence.
2. **CPU OCR Latency**: Native PDF extraction completes in `16–86 ms`, whereas CPU-based scanned PDF / image OCR takes `~7.0–27.0 s` per page depending on rendered DPI (`200 DPI`) and image resolution.
3. **Devanagari / Regional Languages**: Hindi/Marathi live PaddleOCR recognition models were not benchmarked in this run; only English `PP-OCRv4` and native PDF extraction were executed.
