# Recommended Deployment Architecture (Phase 18.1)

## Architecture Comparison Summary

| Dimension | Architecture A: Zero-Cost Student Demo (**Recommended Now**) | Architecture B: Low-Cost Reliable Personal | Architecture C: Production-Oriented |
| --- | --- | --- | --- |
| **Frontend** | Cloudflare Pages (Free) or Vercel Hobby | Cloudflare Pages (Free) | Cloudflare Pages / Pro CDN |
| **Backend** | Render Free (`512 MB` RAM, `750 hrs/mo`) | Render Starter (`$7/mo`, always-on) | Render Standard / Railway Pro (`>= 2 GB`, autoscaling) |
| **Database** | MongoDB Atlas M0 (`512 MB` Free) | MongoDB Atlas M0 or M2/Flex | MongoDB Atlas Dedicated (M10+, automated backups) |
| **OCR Service** | **Optional** Private HF Space (`16 GB` RAM CPU Basic) or disabled (`OCR_ENABLED=false`) | Render Standard (`2 GB` RAM, `$25/mo`) or Private HF Space | Private VPC Python OCR container (`2–4 GB` RAM) |
| **ML Service** | **Not deployed** (`ENABLE_ML_ASSISTANCE=false`; deterministic agronomy fallback) | Deployed only after Phase 15 model training | Private VPC ML container after Phase 15 model training |
| **Gemini & NVIDIA** | Free tier (`gemini-2.5-flash` + rate-limited `build.nvidia.com`) | Gemini Paid Tier 1 + NVIDIA | Paid Gemini (no training retention) + self-hosted/partner NIM |
| **Est. Monthly Cost** | **₹0 / month** (within free limits) | **~₹600–₹2,700 / month** | **~₹8,000+ / month** |
| **Primary Trade-off** | `20–60s` backend cold start after `15 min` idle; no SLA | Eliminates backend sleep; OCR still on HF or `$25/mo` | Full SLA, backups, VPC isolation, privacy guarantees |

## Recommended Architecture (Architecture A — Zero-Cost Student Demo)

```mermaid
flowchart LR
    U["Farmer / Reviewer Browser"] -->|"HTTPS"| FE["Cloudflare Pages / Vercel Hobby\n(Angular 22 SPA + /api/* Proxy)"]
    FE -->|"Same-Origin /api/*"| BE["Render Free Web Service\n(Express API + Auth + Agronomy + PDFKit)"]
    BE -->|"TLS (Mongoose)"| MDB[("MongoDB Atlas M0 Free\n512 MB")]
    BE -->|"HTTPS (GEMINI_API_KEY)"| GEM["Google Gemini API\n(Free Tier)"]
    BE -.->|"Optional HTTPS + Service Auth"| OCR["HF Spaces CPU Basic (16 GB RAM)\nFastAPI + PaddleOCR (Private)"]
    OCR -.->|"HTTPS (NVIDIA_API_KEY)"| NVD["NVIDIA NIM API\n(Rate-Limited Free Tier)"]
```

### Why Architecture A Fits SoilSync Today
1. **₹0/month recurring cost** using verified permanent/recurring free tiers (Cloudflare Pages / Vercel Hobby, Render Free, MongoDB Atlas M0).
2. **Respects measured memory reality:** Node.js backend runs comfortably inside Render's `512 MB` RAM when `OCR_ENABLED=false` (default in `render.yaml`) and `ENABLE_ML_ASSISTANCE=false`.
3. **Avoids wasted ML deployment:** `ml-model/` currently has `model_status="not_trained"`, so omitting it avoids an idle container while preserving full deterministic agronomy recommendations.
4. **Same-origin cookie compatibility:** Proxying `/api/*` through Vercel or Cloudflare Pages Workers keeps `SameSite=Lax` cookies (`soilsync_auth`, `soilsync_sid`) working without lowering security.
