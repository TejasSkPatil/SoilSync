# Vercel Hobby Frontend Deployment Guide (Phase 18.5 — ₹0 Free Tier)

> **Critical Root Directory Rule:** Keep Vercel **Root Directory** empty (repository root `.`), **not** `frontend`. `frontend/src/app/core/config/soil-parameters.config.ts` imports `contracts/soil-parameters.json` from the repository root.

## Exact Vercel Project Settings

| Setting | Value |
| --- | --- |
| **Plan** | Hobby (`₹0/month`, non-commercial personal/student use) |
| **Repository** | `TejasSkPatil/SoilSync` |
| **Branch** | `feature/phase-18-3-render-backend` (once pushed, or `main` after PR merge) |
| **Root Directory** | *(leave blank / repository root `.`)* |
| **Install Command** | `npm --prefix frontend ci` |
| **Build Command** | `npm --prefix frontend run build` |
| **Output Directory** | `frontend/dist/frontend/browser` |

## Rewrites & Headers (`vercel.json`)

Root [vercel.json](../../vercel.json) configures:
1. `/api/:path*` -> `https://soilsync-backend-zryu.onrender.com/api/:path*` (preserves full `/api/*` path and keeps `SameSite=Lax` auth/guest cookies same-origin).
2. `/((?!api/|assets/|i18n/).*)` -> `/index.html` (ensures `/upload`, `/dashboard`, and all Angular deep links survive page refresh).
3. Proper `Content-Type` headers for `/assets/pdfjs/*.mjs` and `/i18n/*.json`.

## Post-Deploy Steps (Phase 18.6)
1. Copy your Vercel URL (e.g. `https://<project>.vercel.app`).
2. Update `CLIENT_URL` and `APP_PUBLIC_URL` on Render (`soilsync-backend`) to that exact Vercel URL.
3. Verify `https://<project>.vercel.app/api/health/ready` returns backend JSON (`"status":"ready"`).
