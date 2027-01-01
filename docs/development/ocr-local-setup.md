# OCR Service Local Setup

## Prerequisites

- Python 3.11 (recommended for `paddlepaddle==3.0.0` and `paddleocr==3.8.0` wheels on macOS/Linux)
- Node.js 20+ (for backend integration tests)

## Virtual Environment & Dependencies

```bash
cd ocr-service
python3.11 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

## Running the Service

```bash
cd ocr-service
FLAGS_enable_pir_api=0 OCR_MODEL_CACHE_DIR=./models \
  .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8001


Verify health & readiness:

```bash
curl http://localhost:8001/health
curl http://localhost:8001/ready
```

## Backend Configuration

In root `.env`:

```env
OCR_ENABLED=true
OCR_SERVICE_URL=http://localhost:8001
OCR_TIMEOUT_MS=60000
```

Keep `OCR_ENABLED=false` when running without the OCR service.
