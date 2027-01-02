# Questionnaire API (`/api/questionnaire`)

- `GET /api/questionnaire/options` — Returns public reference options (crops, Indian states/UTs, fertilizer products, manure types).
- `POST /api/questionnaire/start` — Initializes a questionnaire session from verified soil context and returns the first required question (`crop_type`).
- `POST /api/questionnaire/next` — Validates submitted answers, prunes obsolete dependent answers, evaluates deterministic rules + optional Gemini personalization, and returns `{ currentQuestion, activeAnswers, removedQuestionIds, progress, selectionSource, aiFallbackNotice, complete }`.
- `POST /api/questionnaire/validate` — Validates answer structure, quantities, units, and contradictory selections.
- `POST /api/questionnaire/complete` — Validates all required answers and returns the normalized `FarmingContext` with `dataQuality.questionnaireComplete` and `dataQuality.recommendationReadiness`.
