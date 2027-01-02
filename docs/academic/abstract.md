# Project Abstract

**Title:** SoilSync — AI-Assisted Soil Analysis and Fertilizer Recommendation System

**Student / Team:** `<Student Name(s) Placeholder>`  
**Institution:** `<Institution Name Placeholder>`

Soil testing is essential for sustainable crop productivity, yet many Indian farmers struggle to interpret laboratory soil health reports and translate nutrient values into accurate, field-specific fertilizer quantities. Existing rule-based calculators lack document extraction capabilities, while unconstrained generative AI tools risk hallucinating unsafe chemical dosages.

**SoilSync** addresses this gap through a safety-first hybrid architecture built with **Angular 22**, **Tailwind CSS**, **Node.js / Express**, **MongoDB**, **Google Gemini API**, **Python / FastAPI**, and a deterministic **Agronomic Calculation Engine**. Farmers can upload PDF/JPEG/PNG soil reports (parsed via Gemini structured extraction with magic-byte and page-limit validation) or enter values manually, verify every measurement, and complete an adaptive farming questionnaire. A unified backend orchestrator then reconciles optional FastAPI machine learning predictions with the authoritative deterministic agronomic engine—using ICAR Soil Health Card thresholds, precise unit conversions (`1 acre = 0.40468564224 ha`), nutrient credits, and split application schedules—before generating farmer-friendly explanations via Gemini or deterministic templates.

Farmers can save immutable recommendation snapshots in MongoDB under HTTP-only anonymous session ownership, search/filter/compare historical reports, and download branded A4 PDFs rendered via `pdfkit`. Automated unit, integration, isolated MongoDB, and frontend tests verify the end-to-end software pipeline, while regional guideline packs remain clearly marked `pending_review` until independent agronomist sign-off.
