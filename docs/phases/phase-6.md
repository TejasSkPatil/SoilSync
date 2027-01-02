# SoilSync — Phase 6: Agronomic Fertilizer Calculation Engine

## Completed Work
- **Shared Unit Converter (`backend/src/shared/units/unit-converter.js`):** Single authoritative implementation for acre↔hectare (`1 acre = 0.40468564224 ha`), kg/ha↔kg/acre, and chemical basis conversions (`P ↔ P₂O₅ × 2.2914`, `K ↔ K₂O × 1.2046`).
- **Fertilizer Catalog & Guideline Registry (`backend/src/modules/agronomy/`):** Versioned nominal Indian fertilizer compositions (`Urea`, `DAP`, `MOP`, `SSP`, `AS`, `NPK` grades) and regional guideline registry (`MPKV Rahuri` Maize & Wheat marked `pending_review`, plus `ICAR SHC` thresholds).
- **Deterministic Calculation Engine (`engine/`):** Soil interpretation, previous application nutrient credits (with bag-weight & sampling-relation checks), signed nutrient balance with excess clamping, multi-nutrient DAP/Urea/MOP balancing without double-counting N, procurement bag rounding, stage-wise scheduling, and machine-readable `calculationTrace`.
- **Safety & Readiness Gate:** Withholds actionable quantities (`actionable: false`) whenever a guideline is `pending_review`, unsupported, or inputs are unresolved.
- **Angular Integration:** Connected `QuestionnaireReviewPageComponent` → `RecommendationApiService` (`POST /api/agronomy/calculate`) → `ResultsComponent`, rendering both actionable plans and honest `needs_review`/`unsupported` screens.

## Remaining Limitations & Future Phases
- Local guidelines (`maharashtra-maize-mpkv-v1`, `maharashtra-wheat-mpkv-v1`) are marked `pending_review` until formally signed off by an agronomist.
- ML prediction orchestration and Gemini recommendation explanations belong to Phase 7.
- MongoDB report persistence and PDF generation belong to Phase 8.
