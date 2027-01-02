# SoilSync — Phase 5: AI-Powered Dynamic Farming Questionnaire

## Completed Work
- **Centralized Question Bank (`backend/src/modules/questionnaire/question-bank/`):** 26 structured questions across 8 categories (Crop, Farm/Location, Irrigation, Soil Conditions, Cropping History, Fertilizers, Organic Manure, Farming Conditions).
- **Deterministic Dependency Engine (`rules/dependency-rules.js`):** Evaluates declarative dependencies, skips redundant questions (e.g., irrigation frequency for rainfed farms, soil texture if already verified), detects cyclic dependencies, and automatically prunes obsolete dependent answers when earlier answers change.
- **Hybrid Gemini Personalization (`services/questionnaire-ai.service.js`):** Reuses the Phase 4 `@google/genai` integration with versioned prompt (`v1.0`) and structured response schema to prioritize up to 4 eligible optional questions from minimal context, with automatic deterministic fallback on any AI failure.
- **Normalization & Farming Context (`services/answer-normalizer.service.js`, `farming-context.service.js`):** Converts acres↔hectares (`1 acre = 0.40468564224 ha`), kg↔tonnes, quintals→kg, and bag counts when `bagWeightKg` is known, and builds `NormalizedFarmingContext` for Phase 6+.
- **Angular Questionnaire Feature (`frontend/src/app/features/questionnaire/`):** Dynamic `QuestionRendererComponent`, repeatable `FertilizerEntryComponent` and `ManureEntryComponent`, `QuestionnaireStateService` with instant backward navigation, and `QuestionnaireReviewPageComponent` (`/questionnaire/review`).

## Remaining Limitations & Future Phases
- Live Gemini personalization could not be executed locally because `GEMINI_API_KEY` / `Gemini_APi_KEY` is unset; all AI personalization and fallback paths are verified via mocked integration tests.
- Fertilizer dosage calculations, ML recommendations, and MongoDB report persistence remain scheduled for Phases 6–8.
