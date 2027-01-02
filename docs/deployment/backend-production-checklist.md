# Backend Production Checklist (Phase 18.3)

- [x] `server.js` binds `0.0.0.0` and respects `process.env.PORT` with graceful `SIGINT`/`SIGTERM` shutdown.
- [x] `app.js` enables `helmet()`, rate limiting, `trust proxy = 1` in `production`, and bounded `1mb` JSON / `10MB` upload limits.
- [x] `render.yaml` uses repository root (`.` so `contracts/soil-parameters.json` is included), `plan: free`, `npm --prefix backend ci`, `npm --prefix backend start`, and `/api/health/live`.
- [x] `backend/package-lock.json` is synced with `npm@10` (Node 22 CI & Render compatible).
- [x] `/api/health/live`, `/api/health/ready`, `/api/health/database`, `/api/health/ml`, and `/api/health/ocr` never call Gemini/NVIDIA or expose secrets.
- [x] Optional services (`OCR_ENABLED=false`, `ENABLE_ML_ASSISTANCE=false`) degrade cleanly without crashing startup.
- [ ] Publish `feature/phase-18-3-render-backend` (or merge PR `#2` + Phase 18 commits) to GitHub before connecting Render.
- [ ] Enter secrets (`MONGODB_URI`, `GEMINI_API_KEY`, `CLIENT_URL`) in Render Dashboard and verify live `/api/health/ready`.
