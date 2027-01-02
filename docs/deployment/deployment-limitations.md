# Deployment Limitations & Known Constraints (Phase 18.1)

1. **Agronomy Sign-Off (Governance Blocker):** Regional MPKV/ICAR rules (`maharashtra-maize-mpkv-v1`, `maharashtra-wheat-mpkv-v1`) remain `pending_review` and must not be represented as agronomist-approved production advice.
2. **ML Model Unavailable (Phase 15):** `ml-model/` has `model_status="not_trained"`. Do not deploy it separately until trained; deterministic agronomy fallback handles all recommendations.
3. **PaddleOCR Memory Requirement:** `ocr-service/` (`1.0 GB` `.venv` + `72 MB` models) cannot fit reliably in `512 MB` free PaaS containers (Render/Railway Free). Use a private Hugging Face `CPU Basic` (`16 GB` RAM) Space or keep `OCR_ENABLED=false` with Gemini/manual entry.
4. **Render Free Cold Starts:** Render Free spins down after `15 min` of inactivity (`~20–60s` wake delay).
5. **Devanagari PDF Font:** `NotoSansDevanagari-Regular.ttf` is not yet bundled in `backend/assets/fonts/` for Hindi/Marathi PDFKit rendering.
6. **Free AI Privacy & Rate Limits:** Google AI Studio free-tier prompts may be used by Google for product improvement; use synthetic/redacted data during student demonstrations.
7. **Unmerged `main` Branch:** Latest verified code is on `release/soilsync-v1.0-rc1` (PR `#2` open and CI passing) and `feature/phase-18-1-deployment-preparation`, pending explicit user merge approval into `main`.
