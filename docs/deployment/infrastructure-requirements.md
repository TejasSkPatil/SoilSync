# Infrastructure Requirements & Measured Footprints (Phase 18.1)

## Measured Local Footprints (`2027-01-02`)

| Service | Directory | Runtime | Measured Footprint | Health Endpoint |
| --- | --- | --- | --- | --- |
| Frontend | `frontend/` | Angular 22 / Node `22+` | `6.9 MB` (`dist/frontend`), `475.31 kB` initial bundle | Static `/` |
| Backend | `backend/` | Node.js `22+` / Express | Lightweight (`~100–200 MB` RSS typical; fits `512 MB` RAM) | `GET /api/health/live`, `GET /api/health/ready` |
| OCR Service | `ocr-service/` | Python `3.11` / FastAPI | `1.0 GB` `.venv` + `72 MB` models (`ocr-service/models`) | `GET /health` (proxied via `/api/health/ocr`) |
| ML Service | `ml-model/` | Python `3.11` / FastAPI | `343 MB` `.venv` (`model_status="not_trained"`) | `GET /health` |
| Database | External | MongoDB Atlas M0 / MongoDB 7 | `512 MB` free tier limit | Mongoose `admin().ping()` |

## Commands & Ports

| Service | Install Command | Build / Start Command | Port |
| --- | --- | --- | --- |
| Frontend | `npm --prefix frontend ci` | `npm --prefix frontend run build` -> `dist/frontend/browser` | Static CDN (`443`) |
| Backend | `npm --prefix backend ci` | `npm --prefix backend start` (`node src/server.js`) | `process.env.PORT` (default `5000`) |
| OCR Service | `pip install -r ocr-service/requirements.txt` | `uvicorn app.main:app --host 0.0.0.0 --port 8001` | `8001` (or `$PORT` on HF `7860`) |
| ML Service | `pip install -r ml-model/requirements.txt` | `uvicorn app:app --host 0.0.0.0 --port 8000` | `8000` |
