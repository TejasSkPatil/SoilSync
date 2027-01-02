# ML Ranking Integration (`ml-model/`)

- `ml-model/app.py` (`GET /health`, `GET /model-info`, `POST /predict`) checks `find_trained_model()`.
- Currently **no trained production model artifact is loaded** (`model_available=False`, `model_status="not_trained"`).
- When `ml_model` is unavailable, `generateEvidenceBasedRecommendation()` sets `machineLearning.status = 'model_unavailable'` and relies exclusively on deterministic agronomy rules without fabricating predictions or confidence scores.
