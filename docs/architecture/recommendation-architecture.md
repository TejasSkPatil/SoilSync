# SoilSync Recommendation Architecture

## End-to-End Pipeline

```mermaid
flowchart LR
    UI["Angular Frontend (/questionnaire/review -> /results)"] -->|"POST /api/recommendations/generate"| CTRL["Recommendation Controller"]
    CTRL --> ORCH["Recommendation Orchestrator"]

    ORCH -->|"1. Map Features"| FMAP["Feature Mapping Service"]
    FMAP -->|"2. Non-blocking HTTP (Timeout + AbortSignal)"| ML["FastAPI ML Service (/predict)"]
    ORCH -->|"3. Authoritative Calculation"| AGR["Phase 6 Agronomic Calculation Engine"]

    ML -->|"ML Result / model_unavailable / timeout"| CONF["Conflict Resolution Service"]
    AGR -->|"Nutrient Gaps, Doses, Split Schedule"| CONF

    CONF -->|"4. Resolved Agronomic Plan"| EXP["Explanation Service"]
    EXP -->|"If ENABLE_AI_EXPLANATIONS & Key Set"| GEM["Gemini AI (Structured JSON Prompt v1.0)"]
    EXP -->|"Fallback"| TMPL["Deterministic Template"]

    GEM --> RESP["Unified Recommendation Result"]
    TMPL --> RESP
    RESP --> UI
```

## Module Responsibilities

- **`backend/src/modules/recommendations/recommendation-orchestrator.js`**: Coordinates feature mapping, ML inference, deterministic agronomic calculation, conflict resolution, and explanation generation.
- **`backend/src/modules/recommendations/services/feature-mapping.service.js`**: Normalizes farming context into FastAPI ML feature inputs and checks eligibility.
- **`backend/src/modules/recommendations/services/conflict-resolution.service.js`**: Reconciles ML predictions with deterministic agronomic rules while enforcing that fertilizer dosages come solely from the calculation engine.
- **`backend/src/modules/recommendations/services/explanation.service.js`**: Calls Gemini with the versioned `recommendation-explanation.prompt.js` and `recommendation-explanation.schema.js`, falling back cleanly to deterministic templates.
- **`backend/src/integrations/ml/ml.service.js`**: HTTP client for FastAPI with `AbortController` timeout and client disconnect cancellation.
- **`ml-model/app.py`**: Exposes `/health`, `/model-info`, `/supported-crops`, `/supported-fertilizers`, and `/predict`.
