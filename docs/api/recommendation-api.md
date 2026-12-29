# SoilSync Recommendation API Reference

## Base Paths

- `/api/recommendations`
- `/api/analyze` (compatibility alias)

---

## Endpoints

### `GET /api/recommendations/coverage`

Returns the agronomic crop and region coverage matrix from the Phase 6 calculation engine.

### `GET /api/recommendations/capabilities`

Returns current orchestration feature flags and service health metadata, including ML service reachability and whether AI explanations are enabled.

### `POST /api/recommendations/validate`

Validates a unified farming context payload without running the full ML or Gemini explanation pipeline.

### `POST /api/recommendations/generate` (and `POST /api/analyze`)

Executes the full Phase 7 recommendation pipeline:
1. Maps farming context to ML feature payload and checks eligibility.
2. Optionally requests a non-blocking ML prediction from FastAPI (`POST /predict`) subject to `ML_REQUEST_TIMEOUT_MS` and `ENABLE_ML_ASSISTANCE`.
3. Runs the authoritative Phase 6 deterministic agronomic calculation engine.
4. Resolves any conflicts between ML predictions and deterministic agronomy rules (deterministic engine always wins for dosages).
5. Generates farmer-friendly explanations via Gemini AI (when enabled and configured) or falls back to deterministic templates.

#### Response Shape

Conforms to [`contracts/schemas/recommendation-result.schema.json`](../../contracts/schemas/recommendation-result.schema.json), including:
- `status`: `ready` | `needs_review` | `unsupported_crop` | `insufficient_data` | `validation_failed`
- `actionable`: boolean
- `summary`: `{ crop, region, areaHectares, areaAcres, recommendationStatus }`
- `agronomy`: nutrient deficits, fertilizer product doses (`perHectareKg`, `perAcreKg`, `fieldTotalKg`, `bagCount`), split schedule, and calculation trace
- `ml`: `{ predictionStatus, modelVersion, predictedCategory, confidence, notes }`
- `explanation`: `{ source, promptVersion, summary, keyActions, cautions }`
- `reliability`: `{ agronomyEngineVersion, mlStatus, explanationSource, warnings }`
