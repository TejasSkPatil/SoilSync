# Deployment Troubleshooting (Phase 18.1)

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| First API request takes `20–60s` | Render Free backend woke from `15 min` idle sleep | Wait for wake; frontend displays startup message |
| `401` / missing session after login | Cross-domain cookies blocked (`SameSite=Lax`) | Route `/api/*` through frontend host proxy (`vercel.json` / Cloudflare Worker) so cookies stay same-origin |
| `CORS_FORBIDDEN` (`403`) | `CLIENT_URL` mismatch (trailing slash or `http` vs `https`) | Set exact `CLIENT_URL=https://<frontend-domain>` without trailing slash |
| `503` on `/api/health/ready` | `MONGODB_URI` missing, wrong password, or Atlas IP not allowed | Verify Atlas DB user and Network Access allowlist |
| `OCR_UNAVAILABLE` | `OCR_ENABLED=false` or HF Space sleeping/unreachable | Set `OCR_ENABLED=false` for Gemini/manual entry, or wake/verify private HF Space |
| Backend `Out of Memory` on Render Free | `512 MB` RAM limit exceeded | Ensure `OCR_ENABLED=false` and `ENABLE_ML_ASSISTANCE=false` on the Node container |
| Direct refresh on `/dashboard` returns `404` | Missing SPA fallback rule | Ensure `frontend/vercel.json` or `frontend/public/_redirects` is deployed |
