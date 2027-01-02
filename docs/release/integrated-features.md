# Integrated Features Matrix (Phase 17.2)

| Capability | Status | Evidence |
| --- | --- | --- |
| Angular 22 Frontend, Routing, Dashboard & History | **VERIFIED** | `frontend/src/app/` |
| Auth, Google Sign-In, Guest Migration & Ownership | **VERIFIED** | `backend/src/modules/auth/`, `ownership/`, `auth-phase11.test.js` |
| Hybrid OCR (`ocr-service/` PaddleOCR + pdfplumber) | **VERIFIED** | `ocr-service/`, `ocr-client.test.js` |
| NVIDIA Nemotron Extraction & Evidence Validation | **VERIFIED** | `backend/src/integrations/nvidia/`, live test verified |
| Dynamic Verification Forms & `pdfjs-dist` Two-Way Sync | **VERIFIED** | `verify-report.component.ts`, `document-viewer.component.ts` |
| Questionnaire, Deterministic Agronomy & Gemini Explanations | **VERIFIED** | `phase-12-7-acceptance.test.js`, `agronomy.test.js`, `questionnaire.test.js` |
| Multilingual (`en`, `hi`, `mr`) UI, AI Fallback & PDF Labels | **VERIFIED (Mocked/Unit)** | `check:i18n` (`1206` keys), `language.service.spec.ts`, `phase-16-localization.test.js` |
| Custom ML Service (`ml-model/`) | **PARTIAL (`model_status="not_trained"`)** | `ml-model/tests/test_health.py` |
| Real-World Regional Crop Rules & Devanagari PDF Font | **BLOCKED** | Pending agronomist sign-off & `NotoSansDevanagari-Regular.ttf` |
