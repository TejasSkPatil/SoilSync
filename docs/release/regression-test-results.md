# SoilSync v1.0-rc1 Regression Test Results

All suites were executed cleanly inside isolated worktree `../SoilSync-rc1` on branch `release/soilsync-v1.0-rc1`.

| Suite | Command | Total | Passed | Failed | Skipped |
| --- | --- | ---: | ---: | ---: | ---: |
| Translation Check | `npm --prefix frontend run check:i18n` | 1206 keys | 1206 | 0 | 0 |
| Frontend TypeScript | `tsc -p frontend/tsconfig.app.json --noEmit` | — | 0 errors | 0 | 0 |
| Frontend Build | `npm --prefix frontend run build` | — | PASS (`10.018s`) | 0 | 0 |
| Frontend Unit Tests | `npm --prefix frontend test -- --watch=false` | 40 | 40 | 0 | 0 |
| Backend Tests | `npm --prefix backend test` | 213 | 212 | 0 | 1 (`nvidia-live.test.js`) |
| OCR Service (`pytest`) | `pytest ocr-service/tests -v` | 7 | 7 | 0 | 0 |
| ML Service (`pytest`) | `pytest ml-model/tests -v` | 3 | 3 | 0 | 0 |

- **Automated Test Totals Across All 4 Runtimes**: **263 total tests run (`40` frontend + `213` backend + `7` OCR + `3` ML) — `262` passed, `0` failed, `1` opt-in live test skipped** (`nvidia-live.test.js`, previously verified live separately).
