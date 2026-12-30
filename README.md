# SoilSync

**AI-Assisted Soil Analysis and Fertilizer Recommendation Platform for Indian Farmers**

[![SoilSync CI](https://github.com/TejasSkPatil/SoilSync/actions/workflows/ci.yml/badge.svg)](https://github.com/TejasSkPatil/SoilSync/actions/workflows/ci.yml)

SoilSync combines **Google Gemini** soil-report extraction, an adaptive farming questionnaire, a deterministic **Agronomic Calculation Engine**, optional **FastAPI/Scikit-learn** ML assistance, **MongoDB** owner-scoped report persistence, and branded A4 **PDFKit** report generation inside an **Angular 22 + Tailwind CSS** web application.

> **Agronomic Safety Principle:** Neither Gemini AI nor the ML microservice is permitted to invent or override fertilizer dosages. All nutrient balances, area conversions (`1 acre = 0.40468564224 ha`), and fertilizer product rates are computed deterministically by the backend agronomy engine.

---

## Key Features

- **Soil Report Upload & Manual Entry:** Upload PDF, JPEG, or PNG soil health reports (validated via magic bytes, PDF page limits, and image dimensions) or enter parameters manually, with full user verification before calculation.
- **Adaptive Farming Questionnaire:** Collects crop, growth stage, field area (acres/hectares), location, season, irrigation method, previous fertilizers, and organic manure credits.
- **Deterministic Agronomic Engine:** Computes ICAR Soil Health Card classifications, nutrient credits, product quantities, bag counts, and split application schedules—withholding actionable doses when guidelines are `pending_review`.
- **Owner-Scoped Report History & Comparison:** Saves immutable recommendation snapshots in MongoDB linked to HTTP-only `soilsync_sid` guest cookies or authenticated user accounts (`soilsync_auth`), with search, crop/status/favorite filters, sorting, pagination, rename, deletion, and side-by-side comparison.
- **Farmer Accounts, Google Sign-In & Cross-Device Access:** Supports Argon2id email/password registration & login, email verification, password reset, Google Identity Services sign-in, guest-to-account report migration, farmer profile preferences, and a personalized `/dashboard`.
- **Branded A4 PDF Reports:** Generates printable, offline-capable PDFs (`PDFKit`) from saved reports or unsaved trusted analyses without calling Gemini or ML.

---

## System Architecture

```mermaid
flowchart LR
    B["Browser (Angular 22 SPA)"] -->|"HTTPS / Port 4200"| NGX["Nginx Reverse Proxy"]
    NGX -->|"/api/*"| BE["Express API (Node.js 22 :5000)"]
    BE -->|"Internal HTTP"| ML["FastAPI ML Service (Python 3.11 :8000)"]
    BE -->|"Mongoose (TLS)"| MDB[("MongoDB Atlas / MongoDB 7")]
    BE -->|"HTTPS"| GEM["Google Gemini API"]
```

---

## Repository Structure

```text
SoilSync/
├── frontend/                 # Angular 22 + Tailwind CSS SPA + Dockerfile
├── backend/                  # Express.js API, Agronomy Engine, Reports, PDFKit + Dockerfile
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
- Node.js `>= 22` and npm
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
- **Development Phases:** Phases 1–10 completed on feature branches (`docs/phases/phase-4.md` through `docs/phases/phase-9.md`).

---

## Agricultural & Deployment Limitations

- **Agronomist Sign-Off Pending:** Regional guidelines (`maharashtra-maize-mpkv-v1`, `maharashtra-wheat-mpkv-v1`) remain `pending_review`, so actionable field dosages are intentionally withheld until qualified agronomist approval.
- **ML Model:** No trained production `.joblib` artifact is bundled; FastAPI honestly reports `model_unavailable` and defers to deterministic agronomy calculations.
- **External Secrets:** Production deployment requires provisioning `MONGODB_URI`, `GEMINI_API_KEY`, and HTTPS (`CLIENT_URL`) in the target hosting environment.
