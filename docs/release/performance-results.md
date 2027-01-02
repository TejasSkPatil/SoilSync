# Performance & Build Verification Results (Phase 17.3)

Branch: `release/soilsync-v1.0-rc1`

## Observed Build & Execution Timings

| Metric / Target | Observed Result | Notes |
| --- | --- | --- |
| Angular Production Build (`npm --prefix frontend run build`) | `10.018s` | Completed cleanly with `0` TypeScript errors (`tsc --noEmit`) |
| Chart.js Lazy-Loading Optimization (Phase 9) | `-225 kB` initial bundle reduction | Recorded in `CHANGELOG.md` and Phase 9 audit |
| Frontend Test Suite (`vitest`) | `4.28s` (`16` files, `40` tests) | Fast local unit/component feedback |
| Backend Test Suite (`vitest`) | `14.22s` (`19` active files, `212` tests) | Includes in-memory/mocked DB, agronomy, auth, extraction, and PDF tests |
| OCR Service Suite (`pytest`) | `18.02s` (`7` tests) | Uses `OCR_MODEL_CACHE_DIR` |
| ML Service Suite (`pytest`) | `0.60s` (`3` tests) | Verifies schema and `not_trained` fallback |

## Load / Stress Testing

- **Dedicated HTTP load/stress benchmarking (k6 / Artillery / Locust):** Not executed in Phase 17.3.
- **Operational Safeguards Verified in Code/Config:**
  - Bounded in-memory file upload limits, magic-byte validation, and PDF page limits.
  - Rate limiting and request size limits configured in Express middleware.
  - ML inference timeout and deterministic agronomy fallback preventing hung requests when `ml-model` is unavailable.
