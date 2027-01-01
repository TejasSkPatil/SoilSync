# Production Readiness Checklist (RC1)

| Category | Check | Status | Notes |
| --- | --- | --- | --- |
| Foundation | Frontend `tsc`, `ng build`, `check:i18n` | **PASS** | Automated in RC1 |
| Authentication | Registration, login, Google Sign-In, guest migration, ownership | **PASS** | `auth-phase11.test.js` |
| Document Processing | Digital/scanned PDF, PaddleOCR, NVIDIA Nemotron, PII redaction | **PASS** | `ocr-service/tests` + `nvidia-extraction.test.js` + live NVIDIA verified |
| Verification | Dynamic chemical groups, `pdfjs-dist` viewer, two-way highlights | **PASS** | Unit-tested; live browser screenshots pending |
| Analysis | Questionnaire, deterministic agronomy, Gemini explanation fallback | **PASS** | `phase-12-7-acceptance.test.js`, `agronomy.test.js`, `questionnaire.test.js` |
| ML Model | Feature compatibility & missing-model fallback | **PARTIAL** | `model_status="not_trained"` |
| Multilingual | `en`/`hi`/`mr` UI (`1206` keys), profile API, AI fallback | **PASS (Mocked)** | Devanagari PDF font & native review pending |
| Security & CI | Helmet, CORS, rate limit, secret exclusion, CI workflows | **PARTIAL** | 6 backend npm advisories pending major upgrade |
