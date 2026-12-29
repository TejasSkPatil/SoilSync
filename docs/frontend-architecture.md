# Frontend Architecture

## Folder Structure (`frontend/src/app/`)
- `core/` — Constants, soil parameter & questionnaire configurations, HTTP error interceptor, and functional route guards (`verifyGuard`, `questionnaireGuard`, `resultsGuard`).
- `shared/` — Reusable UI components (`BrandLogoComponent`, `IconComponent`, `ProgressStepperComponent`, `DemoBannerComponent`, `ToastContainerComponent`, `ConfirmationDialogComponent`, `EmptyStateComponent`, `ChartContainerComponent`, `SectionHeaderComponent`, `StatusBadgeComponent`).
- `components/` — Global layout chrome (`NavbarComponent`, `FooterComponent`).
- `pages/` — Lazy-loaded standalone route components (`home`, `upload-report`, `manual-entry`, `verify-report`, `questionnaire`, `results`, `history`, `report-detail`, `about`, `help`, `not-found`).
- `models/` — Strict TypeScript interfaces (`SoilReport`, `SoilParameter`, `FarmDetails`, `QuestionnaireQuestion`, `AnalysisResult`, `ReportHistory`, `ApiResponse`).
- `services/` — `ApiService`, `HealthService`, `SoilReportService`, `AnalysisService`, `QuestionnaireService`, `RecommendationService`, `HistoryService`, `MlService`, and `ToastService`.
- `state/` — Signal-based `AnalysisStateService` managing in-memory workflow state.
- `demo-data/` — Isolated sample fixtures (`soil-demo.fixtures.ts`).
