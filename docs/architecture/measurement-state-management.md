# Measurement State Management (Phase 12.5)

`AnalysisStateService` (`frontend/src/app/state/analysis-state.service.ts`) manages verification state using Angular signals:

- **Immutable Original Extraction**: `extractionResult` and `originalReadings` preserve the original extracted `value`, `unit`, `qualifier`, `basis`, and `sourceEvidence` for restoration.
- **Per-Sample Draft Preservation**: `sampleDrafts` stores unsaved `parameters` and `additionalParameters` keyed by `sampleIndex`, so switching from Sample A to Sample B and back preserves edits in both samples without cross-sample contamination.
- **Missing vs Zero Handling**: Missing measurements stay `null` (`unit = null` unless reported), while genuine numerical `0` is preserved and never coerced to empty.
- **Downstream Protection**: Any parameter update clears stale `analysisResult` and `unifiedRecommendation` via `invalidateResults()`, and explicit farmer confirmation + `POST /api/soil-reports/validate` is required before advancing to `/questionnaire`.
