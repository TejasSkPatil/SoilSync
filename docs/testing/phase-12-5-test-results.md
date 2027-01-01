# Phase 12.5 Test Results

All backend, frontend, and production build checks were executed after the final Phase 12.5 edits on branch `feature/phase-12-5-intelligent-chemical-autofill`.

## 1. Backend (`npm --prefix backend test`)

- **Summary**: **13 passed, 1 skipped, 1 failed (15 test files) — 182 passed, 1 skipped, 1 failed (184 tests)** (`16.80s`)
  - `tests/soil-report/phase-12-5-mapping.test.js`: **3 passed (3)** (registry alias/duplicate/additional mapping, `GET /api/soil-reports/registry`, `POST /api/soil-reports/validate` with `selectedSampleId`, `confirmed`, `additionalParameters`)
  - `tests/integrations/nvidia-extraction.test.js`: **7 passed (7)** (Phase 12.4 critical acceptance test + evidence preservation)
  - `tests/integrations/nvidia-live.test.js`: **1 skipped** (opt-in live NVIDIA test; `NVIDIA_API_KEY` not configured)
  - **Pre-existing failure reported separately**: `tests/health.test.js:120` (`testGeminiConnectivity` when `GEMINI_API_KEY` is present in `.env`)

## 2. Frontend Production Build & Unit Tests

- **Production Build** (`npm --prefix frontend run build`): **PASSED** (`9.033s`, `frontend/dist/frontend`)
- **Angular Unit Tests** (`npm --prefix frontend test -- --watch=false`): **12 test files passed (12), 28 tests passed (28)** (`4.28s`), including all 6 tests in `src/app/pages/verify-report/verify-report.component.spec.ts` (per-sample draft preservation, original zero restoration, clear field, categorized groups, additional parameters).

## 3. Browser Visual Check

- Live headless/GUI browser screenshot capture of `/verify` across desktop/mobile viewports was not executed in this turn (verified via Angular production build and component unit tests).
