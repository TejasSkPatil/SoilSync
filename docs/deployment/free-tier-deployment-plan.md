# Free-Tier Deployment Plan & Failure Handling (Phase 18.1)

## Free-Tier Resource Guardrails

1. **Render Free Backend (`512 MB` RAM, `750 hrs/mo`, `15 min` idle sleep):**
   - Keep `OCR_ENABLED=false` unless connected to an external private OCR service.
   - Keep `ENABLE_ML_ASSISTANCE=false` until Phase 15 produces a trained model.
   - Only run **1** free web service on Render so `750` free hours cover a full 31-day month (`744` hours).
2. **MongoDB Atlas M0 (`512 MB` storage, `500` connections):**
   - Retain `REPORT_RETENTION_DAYS=365` and `ANALYSIS_HANDLE_TTL_HOURS=24` to bound storage.
   - Connect once at backend startup via Mongoose (`serverSelectionTimeoutMS: 5000`).
3. **Gemini & NVIDIA Free Tiers:**
   - Prompts on Gemini's free tier may be used by Google to improve products — do not upload real private farmer PII during student demos; use synthetic reports.
   - Never call Gemini or NVIDIA inside `/api/health/live`, `/api/health/ready`, PDF downloads (`PDFKit`), static translations (`en`/`hi`/`mr`), or deterministic agronomy calculations.
4. **Hugging Face Spaces (Optional OCR):**
   - CPU Basic (`16 GB` RAM, `2` vCPU) handles PaddleOCR + OpenCV + `72 MB` models, but sleeps after `~48h` inactivity.
   - If OCR is unavailable or sleeping, SoilSync directs users cleanly to `/manual-entry`.

## Graceful Degradation Messages

- Backend waking from Render sleep (`20–60s`): frontend surfaces `"Starting the analysis service. This may take a moment."`
- OCR service unavailable/timed out: `"The document processing service is temporarily unavailable. You can enter measurements manually."`
- Gemini quota/rate-limit hit: `"AI explanations are temporarily unavailable."` while deterministic agronomy recommendations and `PDFKit` downloads continue working.
