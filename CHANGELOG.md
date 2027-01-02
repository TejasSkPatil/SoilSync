# Changelog

All notable implemented phases in SoilSync are summarized below based on repository history.

## [1.0.0-rc.1] — Release Candidate 1 (`release/soilsync-v1.0-rc1`)

### Consolidated & Integrated
- **Phases 1–11:** MEAN/Angular core, Gemini extraction, dynamic farming questionnaire, deterministic agronomy engine, MongoDB persistence & comparison, `pdfkit` A4 PDF reports, multi-stage Dockerfiles & Nginx proxy (`compose.yaml`), CI workflows, farmer authentication, Google OAuth, and user profiles.
- **Phase 12 (12.1–12.8):**
  - Unified `contracts/soil-parameters.json` chemical registry and extraction provider abstraction.
  - Python FastAPI `ocr-service` (`pdfplumber`, `pypdfium2`, `PaddleOCR`) and Node OCR client.
  - NVIDIA Nemotron (`nvidia/nemotron-3-ultra-550b-a55b`) integration with PII redaction and evidence verification.
  - Interactive `pdfjs-dist` document viewer with normalized `[0,1]` SVG highlights and two-way form sync.
  - Verified snapshot hash, eligibility checks, deterministic agronomy enforcement, and explanation-only Gemini.
  - `/api/health/ocr`, CI `ocr-service-test` job, security hardening, and deployment/rollback docs.
- **Phase 16:** Runtime `en`/`hi`/`mr` multilingual UI (`LanguageService`, `1206` i18n keys verified via `check:i18n`), multilingual AI prompts, and multilingual PDF labels.
- **Phase 17 (17.1–17.3):**
  - Repository audit, branch consolidation (`release/soilsync-integration`), and RC1 preparation (`release/soilsync-v1.0-rc1`).
  - Full regression verification across frontend, backend, OCR service, ML service, i18n parity, Docker Compose config, and dependency security audits.
  - Release documentation suite under `docs/release/`.

### Known Limitations in RC1
- Agronomist sign-off is still pending for `maharashtra-maize-mpkv-v1` and `maharashtra-wheat-mpkv-v1` (`pending_review`).
- `ml-model` remains in `not_trained` fallback mode pending an approved training dataset (Phase 15).
- Devanagari PDF font (`NotoSansDevanagari-Regular.ttf`) bundling is deferred for `hi`/`mr` PDF rendering.
- Live Playwright browser E2E walkthrough and staging container smoke run remain recommended before final production promotion.

## Unreleased (Historical Phases 1–10 Summary)

- **Phase 1:** Monorepo initialization (Angular, Express, FastAPI, MongoDB Atlas lifecycle, `.env.example`).
- **Phase 2:** FastAPI ML microservice scaffolding, feature schemas, and honest `model_unavailable` fallback.
- **Phase 3:** Angular UI shell, design system, upload/manual entry/verify/questionnaire/results/history pages, and print stylesheet.
- **Phase 4:** Gemini soil report extraction (`/api/soil-reports/extract`), magic-byte/PDF page/image dimension validation, and measurement verification UI.
- **Phase 5:** Dynamic farming questionnaire engine (`/api/questionnaire/*`) with deterministic rules + optional Gemini question personalization.
- **Phase 6:** Deterministic agronomic fertilizer calculation engine (`/api/agronomy/*`), unit converter (`ACRE_TO_HECTARE`), nutrient credits, and MPKV/ICAR reference registry (`pending_review`).
- **Phase 7:** Unified recommendation orchestrator (`/api/recommendations/generate`, `/api/analyze`), ML timeout/fallback, conflict resolution, Gemini explanation with deterministic template fallback, and unified Angular `/results` dashboard.
- **Phase 8:** MongoDB report persistence (`ReportModel`, `AnalysisHandleModel`, `AnonymousSessionModel`), HTTP-only cookie ownership, search/filter/sort/pagination, report comparison (`/history/compare`), and `pdfkit` A4 PDF generation.
- **Phase 9:** Quality audit, `chart.js` lazy-loading (`-225 kB` initial bundle), accessibility enhancements (skip link, `Escape` dialog dismissal), `/api/health/live` & `/api/health/ready`, mathematical invariant tests, and CI hardening.
- **Phase 10:** Multi-stage Dockerfiles, Nginx same-origin reverse proxy, `compose.yaml`, OpenAPI 3.0.3 spec, deployment smoke tests, technical/academic documentation, and user manual.
