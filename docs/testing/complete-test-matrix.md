# SoilSync Complete Test & Readiness Matrix (Phase 12.8)

| Layer | Suite / Command | Latest Result | Notes |
| --- | --- | --- | --- |
| **Frontend** | `tsc -p frontend/tsconfig.app.json --noEmit` | **PASS** (0 errors) | Strict Angular 22 + TypeScript compilation |
| **Frontend** | `npm --prefix frontend run build` | **PASS** (`9.773s`) | Bundles `pdfjs-dist` lazy chunk (`448.41 kB`) + local worker |
| **Frontend** | `npm --prefix frontend test -- --watch=false` | **PASS** (14 files, 34 tests) | Includes Phase 12.5/12.6 coordinate, evidence sync, & verify-report tests |
| **Frontend** | `npm --prefix frontend audit --audit-level=high` | **PASS** (0 vulnerabilities) | — |
| **Backend** | `npm --prefix backend test` | 198 passed, 1 opt-in skipped | Local credentials isolated |
| **NVIDIA** | [Opt-in test](nvidia-extraction-results.md) | 1 passed | Live hosted model, synthetic OCR |
| **Backend** | `npm --prefix backend audit --audit-level=high` | 0 vulnerabilities | Mongoose 9.14.2, Zod 4.6.7, Vitest 5.1.2 |
| **OCR Service** | `ocr-service/.venv/bin/pytest ocr-service/tests -v` | **PASS** (7 tests in `26.04s`) | Includes live CPU `PaddleOCR PP-OCRv4` inference |
| **ML Service** | `ml-model/.venv/bin/pytest ml-model/tests -v` | **PASS** (3 tests in `1.31s`) | Reports `model_status="not_trained"` cleanly without fake predictions |
