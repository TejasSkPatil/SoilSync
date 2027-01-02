# SoilSync Phase 9 — Initial Quality Audit & Baseline

## 1. Baseline Build & Test Status (at start of Phase 9)

- **Branch:** `feature/phase-9-quality-and-optimization` (branched from `feature/phase-8-reports-and-pdf` @ `9b0af5c`)
- **Angular Production Build (`npm run build`):** Passed (`651.23 kB` initial bundle; exceeds `500 kB` warning budget by `151.23 kB`).
- **Backend Tests (`npm run test:backend`):** 6 test files, 63 tests passed (`vitest run`, including isolated local `mongod` tests in `tests/reports-mongodb.test.js`).
- **Frontend Tests (`npm run test:frontend`):** 8 test files, 16 tests passed (`ng test --watch=false`).
- **ML Tests (`npm run test:ml`):** 3 tests passed (`pytest -v`).

## 2. Identified Issues & Gaps (by Severity)

| ID | Severity | Area | Finding | Planned Resolution |
|----|----------|------|---------|-------------------|
| A-01 | HIGH | CI/CD (`.github/workflows/ci.yml`) | `backend-test` job runs `reports-mongodb.test.js` which spawns local `mongod`, not guaranteed in GitHub-hosted `ubuntu-latest` without a Mongo service container. | Add `mongo:7` service container in CI and support `MONGODB_TEST_URI` in `reports-mongodb.test.js`; also run `typecheck` & `pdf:sample` in CI. |
| A-02 | MEDIUM | Backend Health (`health.routes.js`) | Missing lightweight `/api/health/live` and `/api/health/ready` probe endpoints. | Implement non-AI-triggering `/live` and `/ready` endpoints with unit tests. |
| A-03 | MEDIUM | Frontend Bundle (`angular.json` / `chart.js`) | Initial bundle (`651.23 kB`) exceeds `500 kB` warning budget. | Audit eager imports and lazy-load `chart.js` / report components where practical; measure before/after. |
| A-04 | MEDIUM | Agronomy Verification | Section 15 mandatory mathematical conversion & edge-case invariants (`1 acre = 0.40468564224 ha`, `100 kg/ha = 40.468564224 kg/acre`, `18-46-0` composition, `110 kg / 45 kg bag` purchasing math, negative/zero guards) need explicit automated test suite. | Add dedicated `backend/tests/agronomy-math-audit.test.js` and Section 17 failure-scenario suite. |
| A-05 | MEDIUM | Accessibility & Mobile | Need `role="status"` / `aria-live` polish, skip-to-content link, Escape-key handling on dialogs, and verified desktop/mobile viewport inspection. | Audit & enhance shared shell/dialogs and verify in live browser. |
| A-06 | MEDIUM | Root Scripts (`package.json`) | Missing `typecheck`, `test:database`, `test:pdf`, `test:integration`, `validate` commands. | Add working root scripts and document in `README.md`. |
| A-07 | LOW | Dependency Advisories (`backend`) | `npm audit` reports 6 advisories (`vitest`, `mongoose` -> `mongodb`, `zod` requiring major bumps). | Document in `production-readiness.md` without blind `--force` breaking upgrades; frontend has 0 advisories. |
| A-08 | INFO | External Credentials | `MONGODB_URI` (Atlas) and `GEMINI_API_KEY` not present in local environment; ML model artifact not trained. | Keep honest fallbacks verified; document as external Phase 10 / Agronomist prerequisites. |
