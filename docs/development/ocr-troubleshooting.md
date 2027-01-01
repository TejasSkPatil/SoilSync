# OCR Service Troubleshooting

## 1. PaddlePaddle PIR `strides` Error on CPU

**Symptom**: `InvalidArgumentError: ... strides` during `PP-OCR` inference with `paddlepaddle==3.0.0` + `paddleocr==3.8.0` on CPU.

**Cause**: PaddlePaddle 3.0's PIR executor can fail on certain CPU convolution kernels.

**Resolution**: `PaddleOcrEngine` sets `os.environ.setdefault("FLAGS_enable_pir_api", "0")` and defaults to `ocr_version="PP-OCRv4"`. When running scripts directly, ensure `FLAGS_enable_pir_api=0` is set in the environment.

## 2. Model Weights Download & Git Safety

`PaddleOCR` downloads model files into `OCR_MODEL_CACHE_DIR` (`ocr-service/models/` by default) on first inference. `ocr-service/models/` is listed in `.gitignore` and `.dockerignore` and must never be committed to Git.

## 3. Character Confusions (`O` vs `0`)

Lightweight `PP-OCRv4` mobile recognition models can occasionally confuse visually similar characters in chemical formulas (e.g., `K2O` -> `K20`). Downstream Phase 12.4 semantic parsing and farmer verification should normalize unit/parameter aliases while preserving raw `TextBlock` text and bounding boxes.

## 4. Request Timeouts

If multi-page scanned PDFs exceed `OCR_REQUEST_TIMEOUT_SEC` (default `60s`), increase both `OCR_REQUEST_TIMEOUT_SEC` in `ocr-service/.env` and `OCR_TIMEOUT_MS` in the Node.js backend `.env`.
