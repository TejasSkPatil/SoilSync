# Gemini AI Integration & Extraction Evaluation

## Configuration
- **SDK:** `@google/genai`
- **Default Model:** `gemini-2.5-flash` (configurable via `GEMINI_MODEL`)
- **Credentials:** Supports `GEMINI_API_KEY` (preferred) and `Gemini_APi_KEY` (backward-compatible)
- **Resilience:** Configurable timeout (`GEMINI_TIMEOUT_MS=45000`), bounded retries (`GEMINI_MAX_RETRIES=2`) with exponential backoff and jitter, and low-variance temperature (`0.1`).
- **Prompt & Schema:** Versioned in `backend/src/integrations/gemini/prompts/soil-extraction.prompt.js` (`v1.0`) and `schemas/soil-extraction.schema.js` (`v1.0`).

## Extraction Evaluation Status
- **Mocked Automated Evaluation:** Verified via `backend/tests/soil-report.test.js` (17 tests covering valid PDF/PNG, multi-sample separation, alias resolution, unit normalization, inequality qualifiers, unsupported documents, malformed provider JSON, and rate-limit/timeout error mapping).
- **Live Gemini Evaluation:** Not executed in this local environment because `GEMINI_API_KEY` / `Gemini_APi_KEY` is unset. Run `POST /api/soil-reports/extract` with a synthetic soil report once a valid API key is configured in the environment.
