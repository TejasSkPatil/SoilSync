# SoilSync — Academic Project Report

**Author(s):** `<Student Name(s) Placeholder>`  
**Department / Institution:** `<Department & Institution Placeholder>`  
**Academic Year:** `<Academic Year Placeholder>`

---

## Chapter 1 — Introduction
Indian agriculture relies heavily on balanced NPK fertilization. SoilSync provides a guided digital workflow that bridges laboratory soil testing and field-level fertilizer planning without allowing AI hallucinations to dictate chemical dosages.

## Chapter 2 — Literature Survey & Domain Foundations
- **Soil Health Card (SHC) Scheme (ICAR, Government of India):** Defines regional low/medium/high soil nutrient thresholds for N, P, K, pH, and Organic Carbon.
- **State Agricultural University Guidelines (e.g., MPKV Rahuri):** Provides crop-specific NPK dose baselines and split application stages.
- **Gap Addressed:** Existing calculators require manual data entry and lack document parsing, report persistence, and side-by-side historical comparison.

## Chapter 3 — Requirement Analysis
- **Functional:** Report upload & extraction, manual entry, parameter verification, adaptive questionnaire, deterministic agronomy engine, ML assistance, AI explanation, owner-scoped MongoDB history, report comparison, A4 PDF export.
- **Non-Functional:** Sub-second deterministic calculation, HTTP-only cookie ownership, strict input validation, mobile responsiveness (`320px`–`1920px`), graceful degradation when Gemini/ML/MongoDB are offline.

## Chapter 4 — System Design
- **Architecture:** Angular SPA (Nginx reverse proxy) -> Express API (`/api/*`) -> FastAPI ML Service (`:8000`), MongoDB Atlas, and Google Gemini API.
- **Database Collections:** `reports` (immutable snapshots + owner-scoped compound indexes + TTL), `anonymous_sessions` (SHA-256 token hashes), `report_generation_handles` (short-lived `ANL-*` handles).

## Chapter 5 — Methodology
1. **Extraction (`Phase 4`):** File magic-byte, PDF page-count, and image-dimension validation before bounded-memory Gemini structured extraction.
2. **Questionnaire (`Phase 5`):** Deterministic rule engine for mandatory agricultural questions plus optional Gemini-personalized follow-ups.
3. **Calculation (`Phase 6`):** `1 acre = 0.40468564224 ha`, elemental-to-oxide conversion (`P -> P2O5`, `K -> K2O`), nutrient credits, product balancing, and split schedule reconciliation.
4. **Orchestration (`Phase 7`):** Non-blocking ML prediction + authoritative agronomy calculation + conflict resolution + Gemini/template explanation.
5. **Persistence & PDF (`Phase 8`):** Trusted `ANL-*` handles saved as immutable `SS-YYYY-XXXXXXXX` reports and rendered to A4 PDFs via `pdfkit`.

## Chapter 6 — Implementation
Organized cleanly into feature modules (`frontend/src/app/features/*`), backend domain modules (`backend/src/modules/*`), external integrations (`backend/src/integrations/*`), and `ml-model/`.

## Chapter 7 — Testing, Optimization & Results
- **Frontend Build:** `425.99 kB` initial bundle (reduced from `651.23 kB` by lazy-loading `chart.js`).
- **Automated Tests (`npm run validate`):** Backend (`7` test files, including isolated `mongod` persistence & ownership tests), Frontend (`8` test files, `16` tests), ML (`3` pytest tests), plus `pdfkit` A4 visual verification via `pdftoppm`.
- **Browser QA:** Verified across desktop (`1280x800`) and mobile (`375x812`) viewports with zero horizontal overflow.

## Chapter 8 — Security & Privacy
- Server-side secrets (`GEMINI_API_KEY`, `MONGODB_URI`), HTTP-only `soilsync_sid` cookie, SHA-256 session hashing, CSRF header/origin checks, strict metadata update allowlists, and sanitized PDF rendering.

## Chapter 9 — Deployment
Multi-stage Dockerfiles (`frontend`, `backend`, `ml-model`), Nginx same-origin `/api/*` proxy, `compose.yaml`, OpenAPI 3.0.3 (`contracts/openapi/soilsync.yaml`), and GitHub Actions CI/CD workflows.

## Chapter 10 — Conclusion & Future Scope
SoilSync demonstrates a safe, modular, and testable architecture for agricultural decision support. Future work includes agronomist sign-off on regional guidelines, trained ML model artifact validation, multilingual PDF templates (Marathi/Hindi), and optional user accounts.

## References
1. Indian Council of Agricultural Research (ICAR) — Soil Health Card Scheme Nutrient Classification Guidelines.
2. Mahatma Phule Krishi Vidyapeeth (MPKV), Rahuri — Crop Production & Fertilizer Recommendations.
3. Angular, Express.js, Mongoose, FastAPI, PDFKit, and Google GenAI Official Documentation.
