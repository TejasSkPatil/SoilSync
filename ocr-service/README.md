# SoilSync Document & OCR Extraction Service

Standalone FastAPI service for hybrid native-PDF (`pdfplumber` + `pypdfium2`) and scanned-document OCR (`PaddleOCR` + `OpenCV`) extraction with normalized top-left `[0, 1]` bounding boxes and table structure preservation.

## Endpoints

- `GET /health` — liveness check (`status`, `service`, `version`)
- `GET /ready` — readiness check (verifies PaddleOCR engine initialization)
- `POST /api/v1/documents/extract` — multipart `file` upload (`PDF`, `JPEG`, `PNG`) with optional `language` query/form field (`en`, `hi`, `mr`, `ta`, `te`, `kn`, `gu`, `pa`, `bn`)

## Local Setup

```bash
cd ocr-service
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
FLAGS_enable_pir_api=0 OCR_MODEL_CACHE_DIR=./models uvicorn app.main:app --host 0.0.0.0 --port 8001
```

## Running Tests & Benchmark

```bash
PYTHONPATH=ocr-service OCR_MODEL_CACHE_DIR=ocr-service/models ocr-service/.venv/bin/pytest ocr-service/tests -v
PYTHONPATH=ocr-service OCR_MODEL_CACHE_DIR=ocr-service/models ocr-service/.venv/bin/python ocr-service/tests/benchmark.py
```

## Docker Build & Run

```bash
docker build -t soilsync-ocr-service ./ocr-service
docker run --rm -p 8001:8001 soilsync-ocr-service
```
