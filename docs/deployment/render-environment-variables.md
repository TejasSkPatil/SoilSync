# Render Environment Variables (Phase 18.3)

| Variable | Required Now | Secret | Source / Value to Enter | Notes |
| --- | --- | --- | --- | --- |
| `NODE_ENV` | Yes | Public | `production` | Enables production mode & `trust proxy = 1` |
| `PORT` | Auto | Public | *(Provided by Render)* | Do not override manually |
| `MONGODB_URI` | Yes | **Secret** | Atlas `Cluster0` connection string ending in `/soilsync?retryWrites=true&w=majority` | Must use TLS & least-privilege DB user |
| `MONGODB_DB_NAME` | Yes | Public | `soilsync` | Ensures `soilsync` DB isolation |
| `GEMINI_API_KEY` | Yes | **Secret** | Google AI Studio key | Backend-only |
| `SOIL_EXTRACTION_PROVIDER` | Yes | Public | `gemini` (or `nvidia`) | Default `gemini` |
| `GEMINI_MODEL` | Yes | Public | `gemini-2.5-flash` | Explicit model pin |
| `OCR_ENABLED` | Yes | Public | `false` | Keep `false` until Phase 18.4 OCR host is live |
| `ENABLE_ML_ASSISTANCE` | Yes | Public | `false` | Deterministic agronomy fallback active |
| `ENABLE_AI_EXPLANATIONS` | Yes | Public | `true` | Falls back to deterministic templates on quota errors |
| `CLIENT_URL` | Update in 18.5/18.6 | Public | Temporary `http://localhost:4200`, then `https://<your-frontend-domain>` | CORS allowlist |
| `APP_PUBLIC_URL` | Update in 18.5/18.6 | Public | Temporary `http://localhost:4200`, then `https://<your-frontend-domain>` | Used for auth/password reset links |
| `OCR_SERVICE_URL` | Phase 18.4 | Public | Private HF Space URL (only when `OCR_ENABLED=true`) | — |
| `NVIDIA_API_KEY` | Optional | **Secret** | `build.nvidia.com` key (only if `SOIL_EXTRACTION_PROVIDER=nvidia`) | Backend-only |
| `GOOGLE_CLIENT_ID` | Optional | Public | Google Cloud OAuth Client ID | Required only for Google Sign-In |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | Optional | **Secret** | SMTP provider credentials | Required only for password-reset emails |
