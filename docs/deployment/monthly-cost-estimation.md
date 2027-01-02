# Monthly Cost Estimation in INR (Phase 18.1)

*Exchange rate assumption on `2027-01-02`: `1 USD ≈ ₹85 INR` (illustrative; verify live FX rates before billing).*

## 1. Infrastructure Cost (Architecture A vs B)

| Component | Architecture A (Student Demo) | Architecture B (Always-On Personal) | What Triggers Charges / Interruption |
| --- | --- | --- | --- |
| Frontend (Cloudflare Pages / Vercel Hobby) | **₹0** | **₹0** | Exceeding `100 GB/mo` (Vercel) or commercial use on Vercel Hobby |
| Backend (Render) | **₹0** (Free, sleeps after `15m`) | **~₹595/mo** (`$7/mo` Starter) | Exceeding `750 hrs/mo` across services or `512 MB` RAM OOM |
| Database (MongoDB Atlas M0) | **₹0** | **₹0** (or `~₹765+` M2/Flex) | Exceeding `512 MB` storage or `10 GB / 7 days` transfer |
| OCR Service | **₹0** (Disabled or HF Basic Free) | **₹0** (HF) or **~₹2,125/mo** (`$25` Render 2GB) | HF dynamic Space qualification or Render `2 GB` RAM tier |
| ML Service | **₹0** (Not deployed; fallback active) | **₹0** (Not deployed until Phase 15) | — |
| HTTPS / TLS | **₹0** (Included) | **₹0** (Included) | — |
| Custom Domain (Optional) | **₹0** (Platform subdomain) | `~₹80–₹100/mo` (`~₹1,000/yr`) | Optional `.in` / `.com` registrar fee |

## 2. External AI & Usage Scenarios (Assumed `2` pages/report, `1–2` LLM calls/report)

| Scenario | Reports / Month | Gemini (`gemini-2.5-flash` Free) | NVIDIA (`build.nvidia.com` Free RPM) | Total Est. Monthly Cost (Arch A) |
| --- | --- | --- | --- | --- |
| **Light Demo** | `10` reports | **₹0** (within free RPD/RPM) | **₹0** (within free RPM) | **₹0** |
| **Classroom / Pilot** | `100` reports | **₹0** (assuming spaced requests within RPM/RPD) | **₹0** (assuming `< 40 RPM`) | **₹0** (subject to free-tier RPD/RPM caps) |
| **Production-Scale** | `1,000` reports | Paid Tier 1 recommended (privacy + higher RPM) | Paid serverless NIM or self-hosted GPU/partner | **Non-zero** (pay-as-you-go token billing + paid hosting) |

> **Important:** A `₹0` monthly cost is **not guaranteed** if traffic exceeds free-tier RPM/RPD limits, storage exceeds `512 MB`, or commercial terms require paid plans (e.g., Vercel Pro `$20/mo` ≈ `₹1,700/mo` if commercial use on Vercel).
