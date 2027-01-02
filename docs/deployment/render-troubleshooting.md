# Render Backend Troubleshooting (Phase 18.3)

| Symptom | Cause | Fix |
| --- | --- | --- |
| `ERR_MODULE_NOT_FOUND: contracts/soil-parameters.json` | Render **Root Directory** was set to `backend` | Clear Root Directory (use repo root `.`) and set `npm --prefix backend ci` / `npm --prefix backend start` |
| `Port scan timeout` / failed health check | App didn't bind `process.env.PORT` on `0.0.0.0` or wrong health path | Use `PORT` from Render (do not set `PORT` manually) and health path `/api/health/live` |
| First request takes `20–60s` | Render Free `15 min` idle sleep cold start | Expected on ₹0 tier; retry or wait for container wake |
| `503` on `/api/health/database` | Atlas IP blocked or wrong `MONGODB_URI` | Check Atlas Network Access & URL-encoded DB password |
| `CORS_FORBIDDEN` (`403`) | `CLIENT_URL` doesn't match deployed frontend origin | Update `CLIENT_URL` to exact `https://<frontend-domain>` in Phase 18.5/18.6 |
