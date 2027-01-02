# Agronomy API (`/api/agronomy`)

- `GET /api/agronomy/coverage` — Returns crop/region/season coverage matrix and review statuses.
- `GET /api/agronomy/fertilizers` — Returns the versioned Indian fertilizer product catalog (grades, compositions, restrictions).
- `GET /api/agronomy/guidelines/:id` — Returns public guideline metadata and source references.
- `POST /api/agronomy/validate` — Evaluates recommendation readiness, missing measurements, and soil interpretation for a `FarmingContext`.
- `POST /api/agronomy/calculate` — Runs deterministic nutrient balancing, previous application accounting, area conversion, stage-wise scheduling, and calculation trace. Withholds actionable quantities (`actionable: false`) unless an `approved` guideline and complete inputs are present.
