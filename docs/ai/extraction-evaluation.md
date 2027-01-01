# Gemini AI Integration & Extraction Evaluation

## Configuration
- **SDK:** `@google/genai`
- **Default Model:** `gemini-2.5-flash` (configurable via `GEMINI_MODEL`)
- **Credentials:** Supports `GEMINI_API_KEY` (preferred) and `Gemini_APi_KEY` (backward-compatible)
- **Resilience:** Configurable timeout (`GEMINI_TIMEOUT_MS=45000`), bounded retries (`GEMINI_MAX_RETRIES=2`) with exponential backoff and jitter, and low-variance temperature (`0.1`).
- **Prompt & Schema:** Versioned in `backend/src/integrations/gemini/prompts/soil-extraction.prompt.js` (`v1.0`) and `schemas/soil-extraction.schema.js` (`v1.0`).

## Extraction evaluation status

The [Phase 12.1 regression matrix](../testing/regression-test-matrix.md) records the mocked upload and mapping results. The [chemical inventory](../testing/extraction-baseline.md) documents current field coverage and losses. Live provider accuracy remains unmeasured. Automated tests use synthetic inputs and mocked provider calls.
