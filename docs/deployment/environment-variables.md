# SoilSync Environment Variables Reference

| Variable | Purpose | Required | Dev Default | Production Requirement | Sensitive | Consumer |
|----------|---------|----------|-------------|------------------------|-----------|----------|
| `NODE_ENV` | Runtime mode (`development`/`production`/`test`) | Optional | `development` | `production` | No | Backend |
| `PORT` | Express listening port | Optional | `5000` | Provider-assigned / `5000` | No | Backend |
| `CLIENT_URL` | Allowed CORS origin & CSRF origin check | Required in prod | `http://localhost:4200` | Public HTTPS origin | No | Backend |
| `MONGODB_URI` | MongoDB Atlas connection string | Required for persistence | `""` | Atlas SRV URI (TLS) | **Yes** | Backend |
| `GEMINI_API_KEY` | Google Gemini API key (or legacy `Gemini_APi_KEY`) | Optional (fallback exists) | `""` | Secret key if AI enabled | **Yes** | Backend |
| `SOIL_EXTRACTION_PROVIDER` | Upload extraction provider | Optional | `gemini` | `gemini` or `nvidia` | No | Backend |
| `NVIDIA_API_KEY` | Hosted inference key | For NVIDIA | Empty | Secret manager | **Yes** | Backend |
| `NVIDIA_BASE_URL` | Hosted API | Optional | `https://integrate.api.nvidia.com/v1` | Trusted HTTPS endpoint | No | Backend |
| `NVIDIA_MODEL` | Extraction model | Optional | `nvidia/nemotron-3-ultra-550b-a55b` | Available hosted model | No | Backend |
| `NVIDIA_TIMEOUT_MS` / `NVIDIA_MAX_RETRIES` / `NVIDIA_MAX_OUTPUT_TOKENS` | Request limits | Optional | 60000 / 2 / 4096 | Tune for provider quota | No | Backend |
| `OCR_ENABLED` | OCR integration | For NVIDIA uploads | `false` | `true` for NVIDIA | No | Backend |
| `OCR_SERVICE_URL` | OCR worker | For NVIDIA uploads | `http://localhost:8001` | Internal service URL | No | Backend |
| `OCR_TIMEOUT_MS` | OCR timeout | Optional | 60000 | Worker time budget | No | Backend |
| `GEMINI_MODEL` | Gemini model identifier | Optional | `gemini-2.5-flash` | Supported Gemini model | No | Backend |
| `GEMINI_TIMEOUT_MS` | Gemini request timeout (ms) | Optional | `45000` | `45000` | No | Backend |
| `GEMINI_MAX_RETRIES` | Bounded Gemini retry attempts | Optional | `2` | `2` | No | Backend |
| `ML_SERVICE_URL` | FastAPI ML service base URL | Optional | `http://localhost:8000` | `http://ml-service:8000` (internal) | No | Backend |
| `ML_REQUEST_TIMEOUT_MS` | ML inference timeout (ms) | Optional | `10000` | `10000` | No | Backend |
| `MAX_UPLOAD_SIZE_MB` | Max soil report upload size (MB) | Optional | `10` | `10` | No | Backend |
| `MAX_PDF_PAGES` | Max PDF pages accepted for extraction | Optional | `10` | `10` | No | Backend |
| `REPORT_PAGE_SIZE` | Default `/api/reports` page size | Optional | `10` | `10` | No | Backend |
| `REPORT_MAX_PAGE_SIZE` | Max allowed `/api/reports` page size | Optional | `50` | `50` | No | Backend |
| `PDF_GENERATION_TIMEOUT_MS` | `pdfkit` generation timeout (ms) | Optional | `30000` | `30000` | No | Backend |
| `PDF_MAX_CONCURRENT_JOBS` | Max concurrent PDF renders | Optional | `2` | `2` | No | Backend |
| `SESSION_COOKIE_NAME` | HTTP-only anonymous session cookie name | Optional | `soilsync_sid` | `soilsync_sid` | No | Backend |
| `ANONYMOUS_SESSION_TTL_DAYS` | Anonymous session TTL (days) | Optional | `90` | `90` | No | Backend |
| `REPORT_RETENTION_DAYS` | Saved report TTL (days) | Optional | `365` | `365` | No | Backend |
| `ANALYSIS_HANDLE_TTL_HOURS` | Temporary `ANL-*` handle TTL (hours) | Optional | `24` | `24` | No | Backend |
| `ENABLE_ML_ASSISTANCE` | Enable ML prediction call (`true`/`false`) | Optional | `true` | `true` | No | Backend |
| `ENABLE_AI_EXPLANATIONS` | Enable Gemini explanations (`true`/`false`) | Optional | `true` | `true` | No | Backend |
| `ENABLE_WEATHER_ASSISTANCE` | Enable weather assistance (`true`/`false`) | Optional | `false` | `false` | No | Backend |
