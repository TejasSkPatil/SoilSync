# Project Synopsis — SoilSync

- **Project Title:** SoilSync — AI-Assisted Soil Analysis and Fertilizer Recommendation System
- **Submitted By:** `<Student Name(s) Placeholder>`
- **Guide:** `<Supervisor Name Placeholder>`

## 1. Problem Definition
Farmers frequently receive laboratory soil reports with heterogeneous units (`kg/ha`, `ppm`, `%`) and technical classifications without actionable, area-scaled fertilizer schedules.

## 2. Objectives
1. Extract and verify soil measurements from uploaded reports or manual entry.
2. Gather crop, area, irrigation, and previous-application context via an adaptive questionnaire.
3. Compute deterministic, traceable nutrient balances and fertilizer product quantities.
4. Provide optional ML assistance and Gemini-powered farmer-friendly explanations with strict deterministic fallbacks.
5. Persist immutable report snapshots securely per browser session and export branded A4 PDFs.

## 3. Technology Stack
- **Frontend:** Angular 22, Tailwind CSS, Chart.js (lazy-loaded)
- **Backend:** Node.js, Express.js, Mongoose, Zod, PDFKit
- **AI & ML:** Google Gemini API (`@google/genai`), Python 3.11, FastAPI, Scikit-learn
- **Database & DevOps:** MongoDB Atlas / MongoDB 7, Docker, Nginx, GitHub Actions

## 4. Expected Outcomes & Scope Limitations
- End-to-end verified software platform with 100% deterministic dosage authority.
- Regional MPKV guideline packs remain `pending_review` pending agronomist sign-off; no fabricated accuracy or yield claims are made.
