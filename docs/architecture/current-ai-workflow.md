# SoilSync at Phase 11

Audited commit `555ed420e8922d6572e16a00965239e921b73f7d01900c44a8cf7d22ce569605`. The key finding is that **both /api/agronomy/calculate and /api/recommendations/generate use the same Gemini handlers**. Neither calls a trained model or the fertilizer balancer. See the [migration plan](provider-migration-plan.md) and [extraction baseline](../testing/extraction-baseline.md).

```mermaid
flowchart TD
  U[Angular upload] --> L[API and extraction limits]
  L --> M[Multer RAM]
  M --> C{Consent}
  C -->|yes| V[Inspect bytes and dimensions or PDF]
  C -->|no| E[Error]
  V --> G[Gemini inline file]
  G --> Z[JSON parse and Zod]
  Z --> D[Map samples and normalize units]
  D --> S[Selected sample in signals]
  S --> F[Edit and confirm]
  F --> R[Review validation]
  R -->|success or local offline review| Q[Question bank]
  Q <-->|optional selection| A[Gemini]
  Q --> X[Complete farming context]
  X --> P[Results request]
  API[Direct calculate or generate] --> P
  P --> H[Gemini field plan]
  H --> B[Validate shape and scale rates]
  B --> UI[Results]
  B -->|owner available| T[Temporary analysis handle]
  T --> Chat[Owner scoped Gemini chat]
  T -->|explicit save| DB[(MongoDB reports)]
  DB --> I[History and signed-in dashboard]
  DB --> PDF[PDFKit]
  T --> PDF
  Cap[Capabilities] -. optional health only .-> ML[FastAPI]
```

## Execution trace

Paths below are relative to `frontend/src/app` (F) and `backend/src/modules` (B). I means `backend/src/integrations`. HTTP responses use shared sendSuccess or sendError envelopes. Each row identifies the existing implementation to retain and the change warranted by its failure mode.

|Stage and owner|Inputs → outputs and checks|Failure, potential loss and next change|
|---|---|---|
|F pages/upload-report/upload-report.component.ts extractSoilValues, services/soil-report.service.ts extractReport|File and checkbox → multipart report + consent. Client checks size and MIME or extension. HttpClient emits progress and completion.|UI gates consent, allows cancel and manual entry on error. Extension alone is advisory. Keep server checks.|
|B soil-report/soil-report.routes.js, middleware/upload.js uploadSingleReport under backend/src|Rate limit then Multer single report → req.file buffer. One file, default 10 MiB.|413 on excess, bad field/count 400. Bytes arrive before server consent check. Cap multipart fields and concurrency.|
|B soil-report/soil-report.controller.js extractReportController and soil-report.service.js extractSoilReport|Body consent true or string true → validateUploadedReportFile in soil-report.validation.js. file-type detects PDF, JPEG or PNG. pdf-lib loads unencrypted PDF up to 10 pages by default. image-size requires dimensions up to 10000 per axis.|400 on missing consent, empty, corrupt, unsupported or excess pages. Detected allowed type wins over declared MIME. Add decoded-pixel and parser budgets before OCR.|
|I gemini/gemini.service.js extractSoilReportFromBuffer, generateStructuredContent|Buffer → base64 inline data + prompt and schema → SDK text → parsed JSON. Controller aborts on disconnect.|Safety, empty, parsing and quota errors mapped by integration. Bounded retries. Whole file leaves server. Minimize before sharing.|
|B soil-report/soil-report.schema.js geminiRawExtractionSchema and soil-report.mapper.js mapGeminiExtractionToResponse|Raw object → Zod samples → alias then unit lookup, validateMeasurementValue, warnings and missing keys per sample. Returns data and file metadata.|Malformed structure and unsupported marker give 422. No detections can return HTTP 200 with failed status. Guard status before continuing.|
|F state/analysis-state.service.ts setExtractionResult and applySampleToParameters|First sample or selected index → configured fields via find, numeric conversion, unit fallback. Other samples remain in extraction state.|First duplicate wins. No sample on a new result skips field initialization. Clear stale values and require explicit candidate choice.|
|F pages/verify-report/verify-report.component.ts confirmAndContinue and services/soil-report.service.ts toValidationPayload|Editable signal copy + confirmation → array of key, value, unit, originalValue, originalUnit. Local bounds and missing checks. Shared field emits edits and restore.|Image zoom/rotation only affects display. Uploaded PDF gets filename and instructions. Add page evidence and preserve per-sample edits.|
|B soil-report/soil-report.controller.js validateReportController and service validateReviewedSoilParameters|Zod nonempty array → normalized rows, warnings, errors. At least one value. Invalid returns 400.|UI retains its own rows on success and permits local verification for BACKEND_UNAVAILABLE. Require authoritative server review before dosing.|
|F features/questionnaire/services/questionnaire-api.service.ts buildSoilContext, B questionnaire/questionnaire.service.js startQuestionnaireSession and advanceQuestionnaire|Sample index and non-null readings + answers → services/question-selector.service.js getNextQuestionnaireStep. Required bank first. Start disables AI. Next can use selectOptionalQuestionsWithAi.|Invalid answers give 400. Optional IDs restricted to eligible unanswered questions, deterministic fallback with notice. Minimal AI context indexes by key. Resolve duplicates earlier.|
|B questionnaire/questionnaire.service.js completeQuestionnaire and services/farming-context.service.js buildNormalizedFarmingContext|Validated answers → crop, farm, irrigation, soil, history, problems, quality. Incomplete required fields give 400. F questionnaire-review.component.ts sets pendingField and navigates.|Nonempty values count as verified. Sample index retained but no evidence binding. Require server review ID.|
|F pages/results/results.component.ts generatePlan, B recommendations/recommendation.controller.js generateRecommendationController|RecommendationApiService.generate sends farmingContext. agronomy/agronomy.validation.js allows 1–80 rows with one populated value and positive convertible area. Owner attachment optional.|Direct callers can skip questionnaire and review. Pending-field identity guards stale responses. Require matched owner and revision for supported plans.|
|B recommendations/recommendation-orchestrator.js generateUnifiedRecommendation and buildFieldResult|Context → structured Gemini plan → validated products, explanation, flags and totals. Disabled/unavailable 503, quota 429, invalid plan 422.|No subsequent agronomy or ML step. See quantity audit below.|
|B reports/services/analysis-handle.service.js storeTrustedAnalysisHandle|With owner, result plus chatContext → analysisId and expiring RAM entry, Mongo copy when connected, before response.|DB write errors warn and retain process-local entry. Restarts or replicas can lose access. Distinguish temporary processing from saving.|
|B recommendations/services/result-chat.service.js askAboutResult|Owner and analysisId → resolveTrustedAnalysisHandle → contextual question, history, language → checked answer.|Disabled, unavailable or invalid replies fail. Limit context and bind numeric claims to approved facts.|
|B reports/report.service.js saveReportFromTrustedAnalysis|createReportSchema requires ID, bounded title and saveConsent true. Resolve owned handle, optionally deduplicate by idempotencyKey, persist snapshot and version metadata.|Missing/expired handle or unavailable database blocks saving. Snapshot reflects proposal, not original document evidence. Version separately.|
|B reports/report.service.js listOwnerReports, dashboard/dashboard.service.js getDashboardSummary|Owner query → paginated history. Signed-in user → counts, five recent summaries, distinct crops.|Ownership filters prevent global reads. Experimental status falls outside ready and review counts. Add explicit category.|
|B documents/document.service.js generateSavedReportPdf or generateAnalysisPdf|Owned report or handle → providers/pdf.provider.js generateSoilReportPdfBuffer → template → bytes. F features/documents/services/document-download.service.ts fetchSavedReportPdf or fetchAnalysisPdf consumes blob.|Ownership, expiration or rendering errors stop delivery. Preview and download can repeat rendering. Enforce the same quantity policy as results.|

## Quantity authority and agronomy

- **P0** I gemini/prompts/field-plan.prompt.js requests remaining product mass per hectare, including prior inputs. The model chooses grade, product and kgPerHectare. planSchema checks positive finite rates up to 10000, up to six unique names, bounded text and ordered insight keys. This is structural validation. There is no product eligibility, nutrient budget, history reconciliation or evidence sufficiency check. The instruction to withhold rates is probabilistic.
- **P0** buildFieldResult copies kgPerHectare unchanged. backend/src/shared/units/unit-converter.js converts acres to hectares using 0.40468564224. kgPerAcre is the source rate times that factor. totalFieldKg is the source rate times areaHectares. Both derived values round independently to four places. Acre and hectare paths agree before rounding. Multiplying the displayed rounded rate can differ. Neither scaling operation validates the source.
- Products yield experimental, otherwise needs_review. Both have actionable false, nutrientBalanceValidated false and empty restrictions. ResultsComponent displays rates. In B documents/templates/soil-analysis-report/report-template.js renderSoilAnalysisPdfBuffer, the non-demo Gemini proposal branch prints the field total and both rates as estimates **before** the non-actionable guard. Reports accept experimental snapshots. Labels alone cannot prevent use. Gate all three numbers at creation, display, chat and export, including historical data.
- **P1** B agronomy/agronomy.service.js validateAgronomyContext returns ready with a count. Coverage is empty. engine/nutrient-credit.js calculatePreviousApplicationCredits and calculateNutrientBalance can track unresolved prior applications. engine/fertilizer-balancer.js balanceFertilizerProducts allocates DAP, adjusts nitrogen, adds urea and MOP, rounds rates to two places and computes bags. These overlap with model responsibilities only in design. They are disconnected from live generation. Some calculation code lives under backend/tests/fixtures only. Revalidate rules and coverage before wiring it in.
- **P1** The ML block always reports disabled. capabilitiesRecommendationController can call I ml/ml.service.js checkMlServiceHealth, never requestMlPrediction for selection. No model ranks or overrides products. See [ML readiness](reusability-audit.md#ml-and-infrastructure).
