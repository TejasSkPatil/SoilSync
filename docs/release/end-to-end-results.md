# End-to-End Verification Results (Phase 17.3)

Branch: `release/soilsync-v1.0-rc1`

## 1. Automated Cross-Service Verification (Executed on RC1)

| Layer / Check | Command | Result | Notes |
| --- | --- | --- | --- |
| i18n Parity | `npm --prefix frontend run check:i18n` | **PASSED** | `1206` keys verified across `[en, hi, mr]` |
| Frontend Typecheck | `tsc -p frontend/tsconfig.app.json --noEmit` | **PASSED** | `0` errors |
| Frontend Production Build | `npm --prefix frontend run build` | **PASSED** | Bundle generation complete (`10.018s`) |
| Frontend Unit & Spec Tests | `npm --prefix frontend test -- --watch=false` | **PASSED** | `16` test files, `40` tests passed (`4.28s`) |
| Backend Integration & Unit Tests | `npm --prefix backend test` | **PASSED (1 skipped)** | `19` files passed, `1` skipped (`20` total); `212` tests passed, `1` skipped (`213` total) in `14.22s` (`nvidia-live.test.js` opt-in skip) |
| OCR Service Tests | `pytest ocr-service/tests -v` | **PASSED** | `7` passed, `2` warnings in `18.02s` |
| ML Service Tests | `pytest ml-model/tests -v` | **PASSED** | `3` passed, `1` warning in `0.60s` |
| Docker Compose Config | `docker compose -f compose.yaml config -q` | **PASSED** | `COMPOSE_OK` (exit code `0`) |
| Git Merge Cleanliness | `git merge-tree --write-tree main HEAD` | **PASSED** | `0` conflicts (`RC1_MERGE_TREE_CLEAN`) |

## 2. Live API & Browser E2E Scope

- **Live NVIDIA Nemotron Extraction (`nvidia-live.test.js`):** Previously executed and passed live against `nvidia/nemotron-3-ultra-550b-a55b` (`1 passed in 22.95s`); skipped by default during offline/CI `npm test` runs unless opted in.
- **Full Browser Playwright E2E Walkthrough:** **Not executed** in this Phase 17.3 RC1 verification pass. Interactive UI flows (upload, `pdfjs-dist` highlight sync, questionnaire, `/results`, `/history/compare`, `en`/`hi`/`mr` toggle) are covered by Angular/Vitest specs (`40` tests) and backend API acceptance tests (`phase-12-7-acceptance.test.js`, `auth-phase11.test.js`). Live browser QA should be run against the staging deployment before production promotion.
