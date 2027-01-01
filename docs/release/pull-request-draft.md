# Pull Request Draft: Release SoilSync v1.0 (`release/soilsync-v1.0-rc1` -> `main`)

**Title**: `Release SoilSync v1.0 — Hybrid AI Document Intelligence, Deterministic Agronomy, Interactive Verification & Multilingual UI`

## Overview
Consolidates SoilSync Phases 1–12.8 and Phase 16 (`en`, `hi`, `mr`) from `release/soilsync-integration` into `release/soilsync-v1.0-rc1` with zero merge conflicts against `main` (`da6abfc`).

## Included Capabilities
- **Authentication & Ownership (Phase 11)**: Argon2id registration/login, password reset, Google Sign-In, guest session migration, and strict owner-scoped reports/PDF/chat.
- **Hybrid Document & OCR Extraction (Phases 12.2–12.4)**: Python FastAPI `ocr-service/` (`pdfplumber`, `pypdfium2`, `PaddleOCR PP-OCRv4`), NVIDIA Nemotron extraction (`nvidia/nemotron-3-ultra-550b-a55b`) with PII redaction, and local normalized `[0, 1]` evidence validation.
- **Interactive Verification UI (Phases 12.5–12.6)**: Registry-driven chemical groups, per-sample draft preservation, `pdfjs-dist` viewer with local worker bundling, and two-way SVG source highlighting.
- **Questionnaire, Deterministic Agronomy & Gemini Explanations (Phases 5–8, 12.7)**: Verified SHA-256 input snapshot, product eligibility engine, deterministic DAP/Urea/MOP balancer, previous fertilizer credits, explanation-only Gemini prompts with deterministic fallback, and PDFKit export.
- **Multilingual UI, AI & PDF Support (Phase 16)**: Runtime `LanguageService` (`en`, `hi`, `mr`) with `1,206` verified translation keys (`npm run check:i18n`), profile language persistence, and `?lang=en|hi|mr` PDF labels.

## Known Limitations & Release Blockers
1. **Agronomy Rules**: Production regional crop dosage rules (`pending_review`) and `SSP`/`AS` catalog entries require agronomist sign-off before public agricultural use.
2. **ML Service (Phase 15)**: No trained production ML model artifact is loaded (`model_status="not_trained"`).
3. **Devanagari PDF Font**: `NotoSansDevanagari-Regular.ttf` (SIL OFL) must be bundled in `backend/assets/fonts/` for Devanagari glyph rendering in PDFKit exports.
4. **Backend Dependencies**: `6` npm audit advisories (`zod`, `mongoose`/`mongodb`, `vitest`) require major-version upgrades.

## Rollback Plan
Keep `main` at `da6abfc` / `feature/phase-12-8-production-readiness` (`c9cf3c8`) as rollback points, and use `SOIL_EXTRACTION_PROVIDER=gemini`, `OCR_ENABLED=false`, or `ENABLE_AI_EXPLANATIONS=false` for instant zero-downtime feature rollback.
