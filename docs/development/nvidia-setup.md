# NVIDIA Nemotron Extraction Setup

## Environment Variables

Configure these in root `.env` (never commit `.env` or API keys):

```env
SOIL_EXTRACTION_PROVIDER=nvidia
OCR_ENABLED=true
OCR_SERVICE_URL=http://localhost:8001
OCR_TIMEOUT_MS=60000

NVIDIA_API_KEY=<your-nvidia-api-key>
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=nvidia/llama-3.1-nemotron-ultra-253b-v1
NVIDIA_TIMEOUT_MS=60000
NVIDIA_MAX_RETRIES=2
NVIDIA_MAX_OUTPUT_TOKENS=4096
```

## Switching Providers & Rollback

- **Enable NVIDIA Extraction**: Set `SOIL_EXTRACTION_PROVIDER=nvidia` and `OCR_ENABLED=true`, start `ocr-service/` on port `8001`, and restart the Node.js backend.
- **Rollback to Gemini**: Set `SOIL_EXTRACTION_PROVIDER=gemini` (default) and restart the backend. No database migration or frontend rebuild is required.

## Opt-in Live API Test

Live NVIDIA calls are never run automatically in CI or `npm test`. To run the opt-in live test with a valid key:

```bash
RUN_LIVE_NVIDIA_TESTS=true NVIDIA_API_KEY=<key> npm --prefix backend test -- tests/integrations/nvidia-live.test.js
```
