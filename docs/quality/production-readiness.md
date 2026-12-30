# SoilSync Production Readiness Matrix (End of Phase 9)

| Category | Status | Evidence | Remaining Issues / Prerequisites |
|----------|--------|----------|----------------------------------|
| Angular frontend | Ready | `tsc --noEmit` + `ng build` (`425.69 kB` initial, 0 warnings); 16 unit tests passed; browser QA passed on 6 routes. | None blocking software readiness. |
| Express backend | Ready | 7 test files, 67 tests passed; `/health/live` & `/health/ready` verified. | None blocking software readiness. |
| MongoDB Atlas | Ready with limitations | Isolated `mongod` persistence, indexes, and idempotency verified in `reports-mongodb.test.js`. | Live Atlas `MONGODB_URI` not configured locally (Phase 10). |
| Gemini AI | Ready with limitations | Mocked extraction, questionnaire, and explanation tests + deterministic fallback verified. | Live `GEMINI_API_KEY` not configured locally (Phase 10). |
| Machine learning | Ready with limitations | FastAPI `/health`, `/model-info`, `/predict` honest `model_unavailable` verified (3 pytest tests). | Trained production `.joblib` model artifact not yet supplied. |
| Agricultural calculations | Ready with limitations | Phase 6 + Phase 9 mathematical invariants & conversions verified. | `maharashtra-maize-mpkv-v1` and `maharashtra-wheat-mpkv-v1` remain `pending_review` awaiting agronomist sign-off. |
| Recommendation engine | Ready | Unified orchestration, conflict resolution, and fallbacks verified. | Depends on agronomist sign-off for actionable field release. |
| Report management | Ready | Owner-scoped CRUD, search, filter, sort, pagination, favorites, comparison verified against `mongod`. | Cross-device access requires future user accounts. |
| PDF generation | Ready | `pdfkit` A4 PDFs generated, validated (`%PDF-`), and visually inspected via `pdftoppm`. | None. |
| Security & Privacy | Ready with limitations | HTTP-only `soilsync_sid`, SHA-256 session hashing, CSRF check, upload magic-byte checks, 0 frontend audit issues. | `backend` `npm audit` shows 6 advisories in `vitest`/`mongoose`/`zod` requiring major bumps in Phase 10 review. |
| Accessibility & Mobile | Ready with limitations | Skip link, Escape-key dialogs, ARIA labels, 0 overflow at `375x812` and `1280x800`. | Full screen-reader & Lighthouse CI audit recommended in Phase 10. |
| CI & Documentation | Ready | `.github/workflows/ci.yml` updated with `mongo:7`, `typecheck`, `build`, `test`, `pdf:sample`. | None. |

## Readiness Assessments

1. **Software Functionality Readiness:** **Ready** — all end-to-end software modules, tests, and builds pass.
2. **Academic Project Demonstration Readiness:** **Ready** — works locally with isolated `mongod`, FastAPI, and deterministic fallbacks.
3. **Production Infrastructure Readiness:** **Ready with prerequisites** — requires Phase 10 provisioning of `MONGODB_URI`, `GEMINI_API_KEY`, `NODE_ENV=production`, HTTPS, and `CLIENT_URL`.
4. **Real-World Agricultural Recommendation Readiness:** **Blocked pending agronomist review** — agronomic guideline packs remain `pending_review`, so actionable field doses are intentionally withheld until sign-off.
