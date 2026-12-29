# Frontend API Integration Status

## Active Endpoints (Integrated)
- `GET /api/health` — Backend service status (`HealthService`)
- `GET /api/health/database` — MongoDB Atlas ping status (`HealthService`)
- `GET /api/health/ml` — FastAPI ML service reachability (`HealthService`, `MlService`)

## Prepared Endpoints (Scheduled for Phase 4–8)
- `POST /api/extract` — `SoilReportService.extractReport()` (Phase 4)
- `POST /api/questions` — `QuestionnaireService.fetchDynamicQuestions()` (Phase 5)
- `POST /api/analyze` — `AnalysisService.analyzeSoil()` (Phase 6+)
- `GET /api/reports`, `GET /api/reports/:id`, `POST /api/reports`, `DELETE /api/reports/:id`, `GET /api/reports/:id/pdf` — `HistoryService` & `RecommendationService` (Phase 8)

## Demonstration Mode
Controlled via `environment.demoMode` (`true` in development, `false` in production). Failed live requests never silently fall back to demo data; demo fixtures are always explicitly labeled.
