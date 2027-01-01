# Deployment & Backup Guide (Phase 12.8)

## Service Topology

| Service | Runtime | Port | Notes |
| --- | --- | ---: | --- |
| `frontend` | Angular 22 static build (Nginx in Docker) | `4200` | Bundles `pdfjs-dist` worker locally |
| `backend` | Node.js 22 Express API | `5000` | Orchestrates auth, validation, Gemini, NVIDIA, OCR, ML, PDF |
| `ocr-service` | Python 3.11 FastAPI (`PaddleOCR`, `pdfplumber`) | `8001` | Opt-in Docker profile `ocr`; CPU-intensive (requires >= 2 GB RAM) |
| `ml-service` | Python 3.11 FastAPI | `8000` | Currently `model_status="not_trained"` |
| `mongo` | MongoDB 7 (or MongoDB Atlas) | `27017` | Optional `local-db` profile in `compose.yaml` |

## Hosting Tiers & Constraints

1. **Local Development**: Run `docker compose up` (with `--profile ocr --profile local-db` when testing OCR + local MongoDB) or start each service directly.
2. **Low-Cost / Demo Hosting**: Free-tier PaaS containers (e.g., 512 MB RAM) **cannot reliably run PaddleOCR** alongside Node/Python runtimes; disable `OCR_ENABLED=false` and `SOIL_EXTRACTION_PROVIDER=gemini` on constrained instances, or host `ocr-service` on a >= 2 GB RAM container.
3. **Production Prerequisites**: Managed MongoDB Atlas with automated snapshots (`mongodump` / Atlas continuous backup), HTTPS termination, secret manager injection for `MONGODB_URI`, `GEMINI_API_KEY`, and `NVIDIA_API_KEY`.
