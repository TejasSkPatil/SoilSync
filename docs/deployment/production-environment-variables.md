# Production Environment Variables (Phase 18.1)

All secrets must be stored **only** in the backend hosting provider's secret manager (never in Angular `environment.ts` or Git). See [.env.example](../../.env.example).

## Backend (`Render` / Node.js)

| Variable | Required in Prod | Safe Example / Default | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | Enables production mode |
| `PORT` | Platform-injected | `5000` | Render sets `PORT` automatically |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/soilsync?retryWrites=true&w=majority` | Dedicated least-privilege DB user |
| `CLIENT_URL` | Yes | `https://<your-frontend-domain>` | CORS allowlist origin |
| `APP_PUBLIC_URL` | Yes | `https://<your-frontend-domain>` | Public URL for auth/reset links |
| `GEMINI_API_KEY` | Yes (for AI) | *(secret)* | Google AI Studio key |
| `SOIL_EXTRACTION_PROVIDER` | Yes | `gemini` (or `nvidia`) | Controls active extractor |
| `GEMINI_MODEL` | Yes | `gemini-2.5-flash` | Explicit model pin |
| `OCR_ENABLED` | Yes | `false` (Arch A) / `true` (with HF OCR) | Set `false` if no OCR host deployed |
| `OCR_SERVICE_URL` | If `OCR_ENABLED=true` | `https://<your-private-ocr-host>` | Never point to untrusted user URLs |
| `OCR_TIMEOUT_MS` | Optional | `60000` | Cold-start tolerance |
| `ENABLE_ML_ASSISTANCE` | Yes | `false` | Keep `false` until Phase 15 model trained |
| `ENABLE_AI_EXPLANATIONS` | Optional | `true` | Falls back to deterministic templates if `false` |
| `NVIDIA_API_KEY` | If `nvidia` used | *(secret)* | `build.nvidia.com` key |
| `NVIDIA_BASE_URL` | If `nvidia` used | `https://integrate.api.nvidia.com/v1` | OpenAI-compatible NIM endpoint |
| `NVIDIA_MODEL` | If `nvidia` used | `nvidia/nemotron-3-ultra-550b-a55b` | Verified extraction model |
| `GOOGLE_CLIENT_ID` | Optional | `<google-oauth-client-id>` | Required for Google Sign-In |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Optional | — | Only needed for password-reset emails |
