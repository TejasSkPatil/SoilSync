# Feature Completion Matrix (Phase 17.3)

Branch: `release/soilsync-v1.0-rc1` (consolidated from `release/soilsync-integration`)  
Baseline: `main` (`da6abfc`)

| Feature Area | Scope | Implementation Status | Automated Test Coverage | Production / Real-World Notes |
| --- | --- | --- | --- | --- |
| Soil Report Upload & Validation | PDF/image upload, magic-byte check, PDF page & image dimension limits, bounded memory | **COMPLETE** | `backend/tests/` (212 passed, 1 opt-in skipped) | Ready for staging |
| OCR Extraction Service | FastAPI `ocr-service` (`pdfplumber`, `pypdfium2`, `PaddleOCR`) + Node client | **COMPLETE** | `ocr-service/tests` (7 passed) + `backend/tests/ocr-client.test.js` | Live Hindi/Marathi lab PDF benchmarking deferred |
| AI Extraction & Evidence Check | Gemini + NVIDIA Nemotron (`nvidia/nemotron-3-ultra-550b-a55b`), PII redaction, evidence check | **COMPLETE** | `backend/tests/unified-extraction.test.js`; `nvidia-live.test.js` (verified live previously; skipped by default without opt-in flag) | Requires live `GEMINI_API_KEY` / `NVIDIA_API_KEY` in target environment |
| Interactive Document Verification | `pdfjs-dist` viewer, normalized `[0,1]` SVG highlights, two-way sync, dynamic registry-driven forms | **COMPLETE** | `frontend` Vitest (`16` files, `40` tests passed) | Live browser visual QA recommended on staging |
| Dynamic Farming Questionnaire | Deterministic rules + optional Gemini question personalization | **COMPLETE** | Covered in `backend/tests/` | Ready for staging |
| Deterministic Agronomy Engine | Nutrient credits, `ACRE_TO_HECTARE` conversion, MPKV/ICAR registry rules | **COMPLETE (CODE)** | `backend/tests/phase-12-7-acceptance.test.js` & agronomy tests | `maharashtra-maize-mpkv-v1` and `maharashtra-wheat-mpkv-v1` remain `pending_review` pending agronomist sign-off |
| Unified Recommendation Orchestrator | Verified snapshot hash, eligibility, conflict resolution, explanation-only AI + deterministic fallback | **COMPLETE** | `backend/tests/` (`recommendation.validator.js`, acceptance tests) | Ready for staging |
| Farmer Auth, Google Login & Profiles | JWT/cookie auth, Google OAuth, anonymous session migration, farmer profiles | **COMPLETE** | `backend/tests/auth-phase11.test.js` | Requires OAuth credentials for live Google sign-in |
| Report Persistence & PDF Export | MongoDB (`ReportModel`, `AnalysisHandleModel`, `AnonymousSessionModel`), comparison, `pdfkit` A4 PDF | **COMPLETE** | `backend/tests/` | Devanagari PDF font (`NotoSansDevanagari-Regular.ttf`) bundling deferred for `hi`/`mr` PDFs |
| Multilingual UI & AI (`en`/`hi`/`mr`) | `LanguageService`, `1206` verified i18n keys, `check:i18n`, multilingual AI/PDF | **COMPLETE** | `npm run check:i18n` (`1206` keys across `[en, hi, mr]`) + frontend unit tests | Native speaker review recommended |
| ML Yield / Soil Service | FastAPI `ml-model` scaffolding, feature schemas, honest `model_unavailable` / `not_trained` fallback | **FALLBACK ONLY** | `ml-model/tests` (3 passed) | Blocked on approved training dataset & model training (Phase 15) |
| Deployment & Observability | Multi-stage Dockerfiles, Nginx same-origin proxy, `compose.yaml`, `/api/health/live`, `/api/health/ready`, `/api/health/ocr` | **COMPLETE** | `docker compose -f compose.yaml config -q` (`COMPOSE_OK`) | Staging container runtime verification recommended |
