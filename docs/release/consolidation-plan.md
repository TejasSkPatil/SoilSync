# Phase 17.2 Consolidation & Rollback Plan

## Consolidation Sequence

1. **Pre-flight Hygiene**: Remove `NVIDIA_API_KEY` from local `work.md` (and keep `work.md`, `.env`, `ocr-service/models/`, `.venv/` untracked).
2. **Commit Phase 16**: On `feature/phase-16-multilingual-ui-ux`, stage and commit Phase 16 files in logical groups (i18n dictionaries & `check:i18n`, `LanguageService` & UI components, backend profile/AI/PDF localization, tests & docs).
3. **Verify Consolidated Branch**: Run `check:i18n`, frontend `tsc` + `ng build` + `ng test`, backend `vitest run`, ML `pytest`, and OCR `pytest`.
4. **Integrate into `main` (Fast-Forward / PR)**: Because `main` (`da6abfc`) is a strict ancestor of `c9cf3c8` and `feature/phase-16-multilingual-ui-ux` builds cleanly on `c9cf3c8`, `main` can be updated via PR or fast-forward without merge conflicts.

## Rollback Plan

- Preserve `feature/phase-12-8-production-readiness` (`c9cf3c8`) and `origin/feature/phase-11-authentication` (`555ed42`) as immutable rollback points before any merge into `main`.
- Runtime feature flags (`SOIL_EXTRACTION_PROVIDER=gemini`, `OCR_ENABLED=false`, `ENABLE_AI_EXPLANATIONS=false`) provide immediate zero-code rollback.
