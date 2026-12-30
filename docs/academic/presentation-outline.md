# SoilSync — Academic Presentation Outline (20 Slides)

Theme: Forest Green (`#166534`), Warm Off-White (`#F8FAF5`), Earth Brown (`#92400E`).

1. **Title Slide:** SoilSync — AI-Assisted Soil Analysis & Fertilizer Recommendation System (`<Student Name(s)>`, `<Institution>`)
2. **Introduction:** Importance of soil testing and balanced NPK nutrition in Indian agriculture.
3. **Problem Statement:** Farmers struggle with complex lab units, scattered guidelines, and unsafe AI dosage hallucinations.
4. **Project Objectives:** Safe extraction, adaptive questionnaire, deterministic calculations, report history, and PDF export.
5. **Existing vs. Proposed System:** Comparison highlighting SoilSync's deterministic safety guardrails.
6. **Technology Stack:** Angular 22, Tailwind CSS, Node.js/Express, MongoDB, Gemini API, Python/FastAPI, PDFKit, Docker.
7. **System Architecture:** Same-origin Nginx -> Express -> FastAPI / MongoDB / Gemini diagram.
8. **Application Workflow:** Upload / Manual Entry -> Verify -> Questionnaire -> Results -> Save & PDF.
9. **Gemini Soil Report Extraction:** Magic-byte validation, bounded memory, structured JSON schema, verification UI.
10. **Dynamic Farming Questionnaire:** Deterministic rules + optional AI personalization + farm/previous-fertilizer inputs.
11. **Machine Learning Microservice:** FastAPI endpoints (`/health`, `/model-info`, `/predict`) and honest `model_unavailable` fallback.
12. **Agronomic Calculation Engine:** `1 acre = 0.40468564224 ha`, ICAR thresholds, nutrient credits, split schedules.
13. **Recommendation Orchestration:** Conflict resolution ensuring AI/ML never override approved fertilizer doses.
14. **Database Design & Ownership:** `reports`, `anonymous_sessions` (SHA-256), `report_generation_handles`, compound indexes.
15. **PDF Generation:** Branded A4 `pdfkit` reports, repeating table headers, offline historical rendering.
16. **Performance & Optimization:** Lazy-loaded `chart.js` (`651 kB -> 426 kB`), sub-10ms local PDF generation.
17. **Testing & Verification:** Backend (`7` suites), Frontend (`16` tests), ML (`3` tests), isolated `mongod`, browser QA.
18. **Security & Privacy:** HTTP-only cookies, CSRF protection, server-side secrets, sanitized PDFs.
19. **Limitations & Future Scope:** Pending agronomist guideline sign-off, trained ML artifact, Marathi/Hindi PDFs.
20. **Conclusion & Q&A**
