# SoilSync

An AI-powered soil analysis and fertilizer recommendation system designed for Indian farmers.

## Project Objectives

- Enable farmers to upload Soil Health Cards or laboratory soil test reports.
- Extract and verify key soil parameters (pH, Organic Carbon, N, P, K, and micronutrients).
- Collect crop, farm area, and irrigation context through a simple questionnaire.
- Combine Google Gemini AI, a custom Scikit-learn ML model, and a verified agricultural calculation engine to deliver practical fertilizer recommendations.

## Technology Stack

- **Frontend:** Angular (Standalone Components, Router, HttpClient) + Tailwind CSS
- **Backend:** Node.js + Express.js + Mongoose + Zod + `@google/genai`
- **Database:** MongoDB Atlas
- **ML Service:** Python + FastAPI + Uvicorn + Scikit-learn
- **CI/CD:** GitHub Actions

## Architecture Diagram

```l
┌──────────────────────┐       /api/* proxy        ┌──────────────────────┐
│   Angular Frontend   │ ────────────────────────▶ │   Express Backend    │
│   (localhost:4200)   │                           │   (localhost:5000)   │
└──────────────────────┘                           └──────────┬───────────┘
                                                              │
                         ┌────────────────────────────────────┼────────────────────────────────────┐
                         ▼                                    ▼                                    ▼
             ┌──────────────────────┐             ┌──────────────────────┐             ┌──────────────────────┐
             │    MongoDB Atlas     │             │   Google Gemini API  │             │  FastAPI ML Service  │
             │     (Mongoose)       │             │   (@google/genai)    │             │   (localhost:8000)   │
             └──────────────────────┘             └──────────────────────┘             └──────────────────────┘
```

## Folder Structure

```
SoilSync/
├── frontend/                  # Angular + Tailwind CSS application
│   └── src/app/
│       ├── core/
│       ├── shared/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── models/
├── backend/                   # Express.js API server
│   ├── config/
│   ├── controllers/
│   ├── routes/
│   ├── models/
│   ├── services/
│   ├── middleware/
│   ├── utils/
│   ├── tests/
│   ├── app.js
│   └── server.js
├── ml-model/                  # Python FastAPI ML microservice
│   ├── datasets/
│   ├── notebooks/
│   ├── models/
│   ├── tests/
│   ├── app.py
│   ├── train.py
│   ├── predict.py
│   └── requirements.txt
├── docs/                      # Phase documentation
├── .github/workflows/         # GitHub Actions CI
├── .env.example
├── .gitignore
└── package.json               # Root development & test scripts
```

## Prerequisites

- **Node.js** >= 20.x and **npm** >= 10.x
- **Python** >= 3.11
- **MongoDB Atlas** connection URI (optional for offline health checks)
- **Google Gemini API Key** (optional for offline health checks)

## Installation

1. **Install root dependencies:**
   ```bash
   npm install
   ```

2. **Install frontend & backend dependencies:**
   ```bash
   npm --prefix frontend install
   npm --prefix backend install
   ```

3. **Set up Python ML virtual environment:**
   ```bash
   cd ml-model
   python3 -m venv .venv
   .venv/bin/pip install -r requirements.txt
   cd ..
   ```

## Environment Variable Configuration

Copy `.env.example` to `.env` at the repository root (or provide variables in your cloud environment):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
ML_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:4200
```

- The backend supports both `GEMINI_API_KEY` (preferred) and `Gemini_APi_KEY`.
- Never commit `.env` files or expose API keys to the frontend.

## Development Commands

Run all three services concurrently:
```bash
npm run dev
```

Or run each service individually:
```bash
npm run dev:frontend   # http://localhost:4200
npm run dev:backend    # http://localhost:5000
npm run dev:ml         # http://localhost:8000
```

## API Endpoints

### Backend (`http://localhost:5000`)
- `GET /api/health` — Backend service status and uptime
- `GET /api/health/database` — MongoDB Atlas connection and ping status
- `GET /api/health/ml` — FastAPI ML service reachability and model availability

### ML Service (`http://localhost:8000`)
- `GET /health` — ML service status and trained model availability

## Testing & Build

Run all tests across backend, frontend, and ML service:
```bash
npm test
```

Run production build for Angular frontend:
```bash
npm run build
```

## Troubleshooting

- **ML service `npm run dev:ml` fails:** Ensure `ml-model/.venv` exists and dependencies are installed via `.venv/bin/pip install -r requirements.txt`.
- **Database health returns `503`:** Verify `MONGODB_URI` is set and your IP/network has access to MongoDB Atlas.
- **Port conflicts (macOS AirPlay Receiver):** On macOS, AirPlay Receiver listens on port `5000` by default and may cause `EADDRINUSE`. Either disable AirPlay Receiver in **System Settings → General → AirDrop & Handoff**, or set `PORT=5001` in `.env` and update `frontend/proxy.conf.json` accordingly.
- **Port conflicts (general):** Ensure ports `4200`, `5000`, and `8000` are free before running `npm run dev`.

## Current Development Status

- **Phase 1 (Project Initialization):** Completed. See [docs/phase-1.md](docs/phase-1.md).
- **Phase 3 (Complete Frontend Development):** Completed. See [docs/phase-3.md](docs/phase-3.md), [docs/frontend-architecture.md](docs/frontend-architecture.md), and [docs/frontend-routes.md](docs/frontend-routes.md).
- **Phase 4 (Gemini Soil Report Extraction & Architecture):** Completed. See [docs/phases/phase-4.md](docs/phases/phase-4.md), [docs/api/soil-report-api.md](docs/api/soil-report-api.md), and [AGENTS.md](AGENTS.md).
- **Phase 5 (AI-Powered Dynamic Farming Questionnaire):** Completed. See [docs/phases/phase-5.md](docs/phases/phase-5.md), [docs/api/questionnaire-api.md](docs/api/questionnaire-api.md), and [docs/architecture/questionnaire-architecture.md](docs/architecture/questionnaire-architecture.md).
- **Phase 6 (Agronomic Fertilizer Calculation Engine):** Completed. See [docs/phases/phase-6.md](docs/phases/phase-6.md), [docs/api/agronomy-api.md](docs/api/agronomy-api.md), and [docs/agronomy/crop-coverage.md](docs/agronomy/crop-coverage.md).
- **Phase 7 (AI, ML & Agronomic Recommendation Integration):** Completed. See [docs/phases/phase-7.md](docs/phases/phase-7.md), [docs/api/recommendation-api.md](docs/api/recommendation-api.md), and [docs/architecture/recommendation-architecture.md](docs/architecture/recommendation-architecture.md).
- **Phase 8 (MongoDB Report Persistence, Anonymous Ownership & PDF Generation):** Completed. See [docs/phases/phase-8.md](docs/phases/phase-8.md), [docs/api/reports-api.md](docs/api/reports-api.md), [docs/database/mongodb-architecture.md](docs/database/mongodb-architecture.md), and [docs/architecture/document-generation.md](docs/architecture/document-generation.md).
- **Phase 9 (Quality Audit, Testing, Security & Optimization):** Completed. See [docs/phases/phase-9.md](docs/phases/phase-9.md), [docs/quality/final-audit.md](docs/quality/final-audit.md), and [docs/quality/production-readiness.md](docs/quality/production-readiness.md).

## Future Roadmap

- **Phase 2:** Soil report upload, Gemini AI parameter extraction, and parameter verification UI.
- **Phase 3:** Personalized farmer questionnaire, ML model training, and verified fertilizer calculation engine.
- **Phase 4:** Results dashboard, analysis history, and multi-language farmer support.










