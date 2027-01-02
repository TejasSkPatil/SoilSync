# Hosting Provider Comparison (Phase 18.1)

*Verified against official provider documentation on `2027-01-02`.*

## 1. Frontend Hosting (Angular 22 SPA — `6.9 MB` `dist/frontend`)

| Provider | Tier | Bandwidth | Builds | Commercial Use | SPA Fallback | Recommendation |
| --- | --- | --- | --- | --- | --- | --- |
| **Cloudflare Pages** | Free (Recurring) | Unlimited static assets | `500` builds / month (`1` concurrent) | Allowed | `public/_redirects` (`/* /index.html 200`) | **Recommended (Primary)** — unlimited static bandwidth, commercial-friendly, `100,000` free Workers requests/day for `/api/*` proxy |
| **Vercel** | Hobby (Recurring Free) | `100 GB` / month | `100` deploys / day | **Non-commercial only** | `frontend/vercel.json` | **Recommended (Student/Portfolio)** — trivial `/api/*` proxy rewrites in `vercel.json` |
| **Netlify** | Free (Credit Pool) | `300` shared credits/month (`~15 GB` bandwidth or `~20` prod deploys) | Shared credit pool | Allowed | `public/_redirects` | Viable fallback, tighter monthly bandwidth cap |

Sources:
- Cloudflare Pages Limits: https://developers.cloudflare.com/pages/platform/limits/
- Vercel Hobby Plan Limits: https://vercel.com/docs/limits
- Netlify Pricing / Credit Pool: https://www.netlify.com/pricing/

## 2. Node.js Backend Hosting (`backend/` — Express + Mongoose + PDFKit)

| Provider | Tier | RAM / CPU | Sleep / Cold Start | Hours / Credit Limit | Recommendation |
| --- | --- | --- | --- | --- | --- |
| **Render** | Free Web Service (Recurring) | `512 MB` RAM, `0.1` vCPU | Spins down after `15 min` idle; `~20–60s` cold start | `750` free instance hours/month | **Recommended (₹0 Free Tier)** — no credit card required, respects `PORT`, clean `render.yaml` |
| **Railway** | Trial -> Free Plan | `0.5 GB` (`512 MB`) RAM, `1` vCPU | Sleeps after `5–10 min` outbound inactivity | `$5` trial credit, then `$5/month` recurring credit cap | Alternative, but active DB connections/polling can exhaust `$5` credit |

Sources:
- Render Free Tier: https://render.com/docs/free
- Railway Plans & Pricing: https://docs.railway.com/reference/pricing/plans

## 3. Python OCR Service (`ocr-service/` — FastAPI + PaddleOCR + OpenCV)

Measured local footprint: `1.0 GB` `.venv` + `72 MB` cached models (`ocr-service/models/`). PaddlePaddle + OpenCV + PDF rendering typically exceeds `512 MB` RAM under load.

| Provider | Tier | RAM / CPU | Sleep / Timeout | Suitability for PaddleOCR |
| --- | --- | --- | --- | --- |
| **Hugging Face Spaces (Docker)** | CPU Basic (Free) | `16 GB` RAM, `2` vCPU, `50 GB` ephemeral disk | Sleeps after `~48h` inactivity | **Recommended for Free CPU OCR** — only free tier with `16 GB` RAM; must use a **private Space** or **bearer/service-secret header** so OCR is not an unrestricted public endpoint |
| **Render** | Free Web Service | `512 MB` RAM, `0.1` vCPU | `15 min` idle sleep | **Insufficient RAM** for PaddleOCR (requires Render Starter/Standard `>= 2 GB` paid tier) |

Sources:
- Hugging Face Spaces Hardware: https://huggingface.co/docs/hub/spaces-overview

## 4. Python ML Service (`ml-model/` — FastAPI)

Measured local footprint: `343 MB` `.venv`. Currently `model_status="not_trained"` (Phase 15 blocked on training dataset).
- **Recommendation:** Do **not** deploy `ml-model/` separately in ₹0 student mode until a trained model artifact exists; retain `ENABLE_ML_ASSISTANCE=false` and the backend's built-in deterministic agronomy fallback.

## 5. Database Hosting (MongoDB)

| Provider | Tier | Storage | Connections / Throughput | Inactivity Rule | Recommendation |
| --- | --- | --- | --- | --- | --- |
| **MongoDB Atlas** | M0 Free Cluster (Recurring) | `512 MB` (data + indexes) | `500` connections, `~100 ops/sec`, `10 GB` in/out per 7 days | Paused after `30` consecutive days with zero connections | **Recommended** — TLS enabled, no expiration |

Sources:
- MongoDB Atlas Free Cluster Limits: https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/
