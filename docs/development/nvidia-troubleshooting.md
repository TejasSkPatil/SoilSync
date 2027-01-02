# NVIDIA Extraction Troubleshooting

## 1. `NVIDIA_API_KEY_MISSING` / `NVIDIA_AUTHENTICATION_FAILED`
- Ensure `NVIDIA_API_KEY` is set in `.env` when `SOIL_EXTRACTION_PROVIDER=nvidia`.
- Authentication failures (`401`/`403`) fail fast without retrying to prevent lockouts or wasted calls.

## 2. `OCR_SERVICE_UNAVAILABLE`
- Ensure `OCR_ENABLED=true` and `ocr-service` is running on `OCR_SERVICE_URL` (`http://localhost:8001`).

## 3. `NVIDIA_MODEL_UNAVAILABLE`
- Verify `NVIDIA_MODEL` is accessible to your NVIDIA API account. Default: `nvidia/llama-3.1-nemotron-ultra-253b-v1` (compatible alternative: `nvidia/llama-3.3-nemotron-super-49b-v1`).

## 4. `INVALID_SOURCE_REFERENCE`
- Triggered when the model returns a `cellId` not present in the local `cellMap` (e.g., hallucination or prompt injection). The backend rejects the ungrounded reference cleanly.

## 5. `NVIDIA_RATE_LIMITED` / `NVIDIA_TIMEOUT`
- Transient `429` and `5xx` responses retry up to `NVIDIA_MAX_RETRIES` using exponential backoff with jitter and `Retry-After` support.
