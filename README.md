# SoilSync

**AI-Assisted Soil Analysis and Fertilizer Recommendation Platform for Indian Farmers**

[![SoilSync CI](https://github.com/TejasSkPatil/SoilSync/actions/workflows/ci.yml/badge.svg)](https://github.com/TejasSkPatil/SoilSync/actions/workflows/ci.yml)

SoilSync combines open-source OCR (`ocr-service/`), NVIDIA Nemotron evidence-based extraction, Google Gemini explanations & result chat, a deterministic agronomy calculation engine, and an interactive verification UI (`pdfjs-dist`). MongoDB stores owner-scoped reports, and PDFKit exports saved results.

> **Verify readings and rules before agricultural use.** The results page shows Gemini estimates. The separate deterministic calculation service does not approve those estimates. Real-world regional crop dosage rules require agronomist sign-off before production activation.

---

## Key Features

- **Hybrid Document & OCR Extraction:** Supports `gemini` (default) or `nvidia` (`SOIL_EXTRACTION_PROVIDER=nvidia`) paired with `ocr-service/` (`pdfplumber`, `pypdfium2`, `OpenCV`, `PaddleOCR`), PII redaction, and local normalized `[0, 1]` bounding-box verification.
- **Interactive Verification UI:** Categorized chemical verification form (`Soil Properties`, `Primary Nutrients`, `Secondary Nutrients`, `Micronutrients`, `Additional Parameters`), per-sample edit preservation, and two-way PDF/image highlighting (`pdfjs-dist` with local worker bundling).
- **Adaptive Farming Questionnaire:** Collects crop, growth stage, field area (acres/hectares), location, season, irrigation method, previous fertilizers, and organic manure credits.
- **Field-specific proposals** use the selected sample, crop, district, area, season, irrigation and previous inputs. Gemini can request clarification when reliable quantities are unavailable.
- **Owner-Scoped Report History & Comparison:** Saves immutable recommendation snapshots in MongoDB linked to HTTP-only `soilsync_sid` guest cookies or authenticated user accounts (`soilsync_auth`), with search, crop/status/favorite filters, sorting, pagination, rename, deletion, and side-by-side comparison.
- **Farmer Accounts, Google Sign-In & Cross-Device Access:** Supports Argon2id email/password registration & immediate sign-in, password reset, Google Identity Services sign-in, guest-to-account report migration, farmer profile preferences, and a personalized `/dashboard`.
- **Multilingual UI, AI & PDFs (`en` / `hi` / `mr`):** Supports English (`en`), Hindi (`hi`), and Marathi (`mr`) runtime language switching (`LanguageService`), `1206` verified i18n keys, and multilingual AI analysis/chat responses.
- **Branded A4 PDF Reports:** Generates printable, offline-capable PDFs (`PDFKit`) from saved reports or unsaved trusted analyses without calling Gemini or ML.

---

## System Architecture

```mermaid
flowchart LR
    B["Browser (Angular 22 SPA)"] -->|"HTTPS / Port 4200"| NGX["Nginx Reverse Proxy"]
    NGX -->|"/api/*"| BE["Express API (Node.js 22 :5000)"]
    BE -->|"Internal HTTP"| OCR["FastAPI OCR Service (Python 3.11 :8001)"]
    BE -->|"Internal HTTP"| ML["FastAPI ML Service (Python 3.11 :8000)"]
    BE -->|"Mongoose (TLS)"| MDB[("MongoDB Atlas / MongoDB 7")]
    BE -->|"HTTPS"| GEM["Google Gemini API"]
    BE -->|"HTTPS (Optional)"| NVD["NVIDIA Hosted API"]
```

---

## Repository Structure

```text
SoilSync/
├── frontend/                 # Angular 22 + Tailwind CSS SPA + Dockerfile
├── backend/                  # Express API, Gemini/NVIDIA/OCR integrations, agronomy, reports, PDFKit
├── ocr-service/              # Python 3.11 FastAPI OCR service (pdfplumber + PaddleOCR)
├── ml-model/                 # Python 3.11 FastAPI inference service + Dockerfile
├── contracts/                # Shared JSON schemas & OpenAPI 3.0.3 (openapi/soilsync.yaml)
├── infrastructure/nginx/     # Same-origin Nginx reverse proxy config
├── scripts/                  # Sample PDF generator, local benchmarks, deployment smoke test
├── docs/                     # Architecture, API, Database, Quality, Deployment, Academic, User Guide
├── compose.yaml              # Multi-container orchestration (frontend, backend, ml-service, optional mongo)
└── .github/workflows/        # CI (ci.yml) & container/environment deployment gate (deployment.yml)
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js `^22.22.3 || ^24.15.0 || >=26.0.0` and npm
- Python `3.11+` (for `ml-model/.venv`)
- MongoDB (local `mongod` or MongoDB Atlas `MONGODB_URI`)

### Setup & Run
1. Copy `.env.example` to `.env` and configure any optional/required values (`MONGODB_URI`, `GEMINI_API_KEY`, `PORT=5050` on macOS if AirPlay Receiver occupies port `5000`).
2. Install dependencies:
   ```bash
   npm install
   npm --prefix frontend install
   npm --prefix backend install
   ```
3. Run all services:
   ```bash
   npm run dev
   ```

---

## Optional NVIDIA extraction

Gemini is the default. For NVIDIA uploads, set `NVIDIA_API_KEY`, `SOIL_EXTRACTION_PROVIDER=nvidia` and `OCR_ENABLED=true` in the ignored root `.env`. Start the [OCR service](ocr-service/README.md) on port 8001 and restart the backend. With Compose, use `docker compose --profile ocr up --build` and set `OCR_SERVICE_URL=http://ocr-service:8001` for the backend. Keep `GEMINI_API_KEY` configured for field proposals.

Run `npm --prefix backend test` for regular checks. To send a synthetic OCR fixture to NVIDIA, run `RUN_LIVE_NVIDIA_TESTS=true npm --prefix backend test -- tests/integrations/nvidia-live.test.js`. This consumes provider quota and works without a running OCR service.

## Crop selection and account access

After verifying soil readings, choose **Other Crop** to enter a crop name (up to 80 characters). For the previous crop, choose **Other** and enter its name. A search term carries over to the textbox. The questionnaire stores the trimmed names separately as `crop_type` and `previous_crop`. The review, field plan and follow-up chat use that name.

Registration validates your details, signs you in and opens the dashboard. Existing accounts can sign in with their email and password, including accounts awaiting verification. Neither flow requires SMTP. Password reset emails still require `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` and `APP_PUBLIC_URL` in the ignored root `.env`.

## Gemini chat on the results page

Set `GEMINI_API_KEY` in the ignored root `.env`, keep `ENABLE_AI_EXPLANATIONS=true` and restart the backend. Confirm the questionnaire to open `/results` and start the request automatically. The `/re4sult` alias uses the same results guard.

The backend sends the selected readings and farm context to Gemini. The fertilizer proposal appears first. Expand the readings and ten field sections for detailed reasoning, timing, risks and next steps. Budget planning accepts your local price per kg in INR and calculates a product-only estimate. Prices stay on the page and are excluded from exports.

Chat can reply in English, Hindi or Marathi. Auto follows the question language. Each follow-up includes the original field context, report and up to four prior exchanges from this page. Avoid personal details in questions. Missing credentials, invalid replies and provider errors are visible. Retry from Results.

Run `npm --prefix backend test -- tests/result-chat.test.js` and `npm run test:frontend` for mocked chat checks. To verify live access, submit a question with a configured key and confirm an answer appears in the chat.

## Docker Setup

```bash
docker compose config --quiet
docker compose build
docker compose up -d
# Optional local MongoDB profile:
MONGODB_URI=mongodb://mongo:27017/soilsync docker compose --profile local-db up -d
```

---

## Standardized Commands

| Command | Purpose |
|---------|---------|
| `npm run typecheck` | Run TypeScript typechecking (`frontend/tsconfig.app.json`) |
| `npm --prefix frontend run check:i18n` | Verify `en`, `hi`, and `mr` translation key parity |
| `npm run build` | Build Angular production bundle (`frontend/dist/frontend/browser`) |
| `npm test` | Run backend (`vitest`), frontend (`ng test`), and ML (`pytest`) suites |
| `npm run test:agronomy` | Run agronomic calculation & Phase 9 mathematical invariant tests |
| `npm run test:database` | Run MongoDB persistence & ownership isolation tests |
| `npm run test:pdf` | Run PDF generation & preview endpoint tests |
| `npm run pdf:sample` | Generate synthetic demonstration PDF in `docs/pdf/samples/` |
| `npm run validate` | Run `typecheck && build && test && pdf:sample` |

---

## Documentation Index

- **API Contract:** [contracts/openapi/soilsync.yaml](contracts/openapi/soilsync.yaml), [docs/api/recommendation-api.md](docs/api/recommendation-api.md), [docs/api/reports-api.md](docs/api/reports-api.md)
- **Database & PDF:** [docs/database/mongodb-architecture.md](docs/database/mongodb-architecture.md), [docs/architecture/document-generation.md](docs/architecture/document-generation.md)
- **Deployment & Ops:** [docs/deployment/deployment-guide.md](docs/deployment/deployment-guide.md), [docs/deployment/environment-variables.md](docs/deployment/environment-variables.md), [docs/deployment/rollback.md](docs/deployment/rollback.md)
- **Quality & Readiness:** [docs/quality/initial-audit.md](docs/quality/initial-audit.md), [docs/quality/final-audit.md](docs/quality/final-audit.md), [docs/quality/production-readiness.md](docs/quality/production-readiness.md)
- **User & Academic Docs:** [docs/user-guide.md](docs/user-guide.md), [docs/academic/project-report.md](docs/academic/project-report.md), [docs/academic/abstract.md](docs/academic/abstract.md), [docs/academic/presentation-outline.md](docs/academic/presentation-outline.md), [docs/academic/viva-questions.md](docs/academic/viva-questions.md)
- **Release Docs:** [CHANGELOG.md](CHANGELOG.md), [docs/release/release-candidate-report.md](docs/release/release-candidate-report.md), [docs/release/feature-completion-matrix.md](docs/release/feature-completion-matrix.md), [docs/release/security-review.md](docs/release/security-review.md), [docs/release/rollback-plan.md](docs/release/rollback-plan.md)
- **Development Phases:** Phases 1–12 and 16–17 consolidated into `release/soilsync-v1.0-rc1` (`docs/phases/` & `docs/release/`).

---

## Agricultural & Deployment Limitations

- Gemini estimates need local review. Earlier saved snapshots retain their original labels.
- Regional MPKV/ICAR rules (`maharashtra-maize-mpkv-v1`, `maharashtra-wheat-mpkv-v1`) remain `pending_review` pending agronomist sign-off.
- The optional ML service (`ml-model/`) is in `not_trained` fallback mode pending an approved training dataset and does not block deterministic recommendations.
- Devanagari PDF font (`NotoSansDevanagari-Regular.ttf`) bundling for Hindi/Marathi PDF export is deferred.
- **External Secrets:** Production deployment requires provisioning `MONGODB_URI`, `GEMINI_API_KEY`, and HTTPS (`CLIENT_URL`) in the target hosting environment.
