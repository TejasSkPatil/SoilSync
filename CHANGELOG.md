# Changelog

All notable implemented phases in SoilSync are summarized below based on repository history.

## Unreleased (Phases 1–10 Feature Branches)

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
