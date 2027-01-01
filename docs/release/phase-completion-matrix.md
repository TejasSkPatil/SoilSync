# Phase Completion Matrix (Phase 17.1)

| Phase | Feature Scope | Status | Primary Evidence | Remaining Work |
| --- | --- | --- | --- | --- |
| 1–11 | MEAN/Angular core, Gemini, Questionnaire, Agronomy, Reports/PDF, CI/Docker, Auth/Google/Profiles | **COMPLETE AND VERIFIED** | `555ed42`, `backend/tests/auth-phase11.test.js` | Agronomist sign-off for real-world regional crop rules |
| 12.1–12.2 | Architecture audit, unified contracts, chemical registry, provider abstraction | **COMPLETE AND VERIFIED** | `contracts/soil-parameters.json`, `backend/tests/unified-extraction.test.js` | — |
| 12.3 | Python FastAPI OCR (`pdfplumber`, `pypdfium2`, `PaddleOCR`), Node client | **COMPLETE AND VERIFIED** | `ocr-service/`, `backend/tests/ocr-client.test.js` | Live Hindi/Marathi OCR benchmarking |
| 12.4 | NVIDIA Nemotron integration (`nvidia/nemotron-3-ultra-550b-a55b`), PII redaction, evidence check | **COMPLETE AND VERIFIED** | `backend/src/integrations/nvidia/`, live test verified | — |
| 12.5 | Dynamic registry-driven verification forms, per-sample drafts, additional params | **COMPLETE AND VERIFIED** | `frontend/src/app/features/soil-report/`, `verify-report.component.spec.ts` | Live browser visual QA |
| 12.6 | `pdfjs-dist` viewer, normalized `[0,1]` SVG highlights, two-way sync | **COMPLETE AND VERIFIED** | `document-viewer.component.ts`, `source-highlight.component.ts` | Live browser visual QA |
| 12.7 | Verified snapshot hash, eligibility, deterministic agronomy, explanation-only Gemini | **COMPLETE AND VERIFIED** | `phase-12-7-acceptance.test.js`, `recommendation.validator.js` | Agronomist rule approval |
| 12.8 | Security audit, `/api/health/ocr`, CI `ocr-service-test`, deployment & rollback docs | **COMPLETE AND VERIFIED** | `.github/workflows/ci.yml`, `docs/deployment/` | Backend major dependency upgrades (`mongoose`, `zod`) |
| 13–14 | Standalone audit & real lab OCR accuracy evaluation branches | **PARTIALLY IMPLEMENTED** | Covered partially inside 12.3/12.8 | Real-world lab PDF benchmark suite |
| 15 | ML dataset validation & trained production model | **MISSING / BLOCKED** | `ml-model/app.py` (`model_status="not_trained"`) | Approved training dataset & model training |
| 16 | Runtime `en`/`hi`/`mr` i18n, `LanguageService`, `check:i18n`, multilingual AI/PDF | **IMPLEMENTED BUT UNCOMMITTED** | `feature/phase-16-multilingual-ui-ux` working tree | Commit in 17.2; bundle `NotoSansDevanagari-Regular.ttf` for PDFs; native speaker review |
