# Phase 12.1 reuse and risk review

Scope is the [Phase 11 workflow](current-ai-workflow.md). Paths are relative to frontend/src/app or backend/src. REUSE keeps behavior, EXTEND adds capability, REFACTOR changes internal boundaries, REPLACE retires a conflicting responsibility and NEW identifies a missing capability.

## Angular

|Owner|Decision|Evidence and next action|
|---|---|---|
|app.routes.ts, app.config.ts and core/services/auth-state.service.ts|REUSE|Lazy route components, workflow guards, auth and guest guards, initializeSession, signals and credential-aware session calls already exist. Keep authorization server-side.|
|shared/soil-parameter-field and core/config/soil-parameters.config.ts|EXTEND|Label, original label, numeric input, unit select, validation error, warnings and restore output exist. Add explicit unknown unit, qualifier, basis and row identity.|
|features/questionnaire/components/question-renderer, fertilizer-entry, manure-entry|REUSE|Typed feature controls and repeatable answers are already separated. Verification and questionnaire templates use ngModel and signals. No parallel reactive FormGroup infrastructure is needed.|
|shared/progress-stepper, status-badge, empty-state, confirmation-dialog, toast-container and services/toast.service.ts|REUSE|Existing progress, state, confirmation and notification primitives cover selection and review.|
|pages/upload-report and services/soil-report.service.ts|EXTEND|File selection, consent, object URL, progress, cancellation and honest failure path work. Factor common inline loading/error views only when shared with page processing. Align size and MIME settings.|
|pages/verify-report and state/analysis-state.service.ts|REFACTOR|Sample merge, UI defaults, synchronous bounds, draft edits and offline confirmation differ from server logic. Preserve signals, computed filters and tracked lists. Key drafts by sample and evidence ID.|
|features/documents/components/pdf-preview-modal and services/document-download.service.ts within that feature|REUSE|Generated PDF blob delivery and revocation already exist. Keep trusted-resource URL handling limited to owned blob URLs.|
|Source page viewer|NEW|The upload verification view only previews images. A PDF filename cannot identify the measured cell.|
|features/questionnaire and features/recommendations API services|REUSE|Typed start, next, complete, generate and ask clients match the active routes. Extend their models with versioned review identifiers later.|
|services/questionnaire.service.ts and services/recommendation.service.ts|REFACTOR|Legacy /questions and raw AnalysisResult save differ from /questionnaire and analysisId-based save. Inventory remaining demo callers before deprecation.|
|core/interceptors/api-error.interceptor.ts and services/api.service.ts|REFACTOR|Interceptor rethrows unchanged while several clients repeat base URL cleanup and catchError mappings. Centralize envelope parsing, retain operation-specific recovery and progress.|
|pages/results/results.component.ts|REFACTOR|Plan request, old and unified displays, chat, save and PDF actions share a page. Isolate approved-rate display and reuse in history.|
|features/dashboard and features/history|EXTEND|Owner-based summaries and historical views are useful. Distinguish experimental and approved states consistently.|

## Server

|Owner|Decision|Evidence and next action|
|---|---|---|
|app.js, middleware/{upload,rate-limiter,validate-request}.js, modules/soil-report/soil-report.validation.js|EXTEND|Helmet, CORS, memory upload limits, signatures, PDF structure/page count and image dimensions precede provider calls. Add cumulative worker and decoded-size limits.|
|shared AppError, asyncHandler, sendError and sendSuccess|REUSE|Stable status and code envelopes suit provider errors. Keep raw vendor details private.|
|modules/auth and modules/ownership|REUSE|Session resolution, requireAuth, attachOwnership, requireCsrfProtection and migrateGuestReportsToUser support signed-in and guest workflows.|
|modules/soil-report constants, mapper, schema and service|REFACTOR|Alias mapping, status and warnings are useful. Raw provider naming, hardcoded source, duplicated bounds and permissive role strings couple them to Gemini.|
|shared/units/unit-converter.js|REUSE|convertArea, rate and oxide helpers exist. Only use with known units and basis. Spelling normalization remains separate.|
|integrations/gemini/gemini.service.js and integrations/ml/ml.service.js|EXTEND|AbortController, errors, timeouts and Gemini retry backoff are present. Add overall deadline and bounded neutral output validation without a second HTTP stack.|
|Native spans, OCR and layout adapters|NEW|Current file inspection reads PDF page count and image dimensions only. See [provider contract](provider-migration-plan.md).|
|modules/questionnaire question-bank and services/question-selector.service.js|REUSE|Required eligibility and a bounded validated optional selection already work.|
|modules/recommendations/recommendation-orchestrator.js|REPLACE rate authority only|A model-proposed number passes structural checks without nutrient balance. Keep controller, formatting, explanation and abort handling.|
|modules/agronomy/engine and fertilizers/fertilizer-catalog.js|EXTEND|Existing credits, product math and catalog need reviewed guideline inputs and full balance tests before live use.|
|modules/recommendations/services/{feature-mapping,conflict-resolution}.service.js|EXTEND|Existing rejection of incompatible units and products is useful. Require basis, finite values and model version compatibility.|
|modules/reports/report.repository.js and models|REUSE|Owner filters, indexes, pagination, idempotency and expiry provide a foundation. Version future verified data explicitly.|
|modules/documents providers and template|REFACTOR|Keep PDFKit, filename and blob utilities. Bound the queue and remove the provider-specific exception to the approval guard.|

## P1 security and privacy

- config/environment.js reads the root .env through dotenv and validates settings. GEMINI_API_KEY, MONGODB_URI and ENABLE_AI_EXPLANATIONS are populated locally. NVIDIA_API_KEY is absent. No live credential validity was tested. .env and .env.* are ignored except .env.example. A misspelling such as .envv is outside those patterns. No such file appeared in this checkout. Add secret scanning before staging. Keep CI and client bundles free of secrets.
- app.js and middleware/error-handler.js log originalUrl including query strings. config/logger.js serializes metadata without redaction. config/database.js and analysis-handle.service.js may log raw driver messages. Unknown routes echo originalUrl. Use route templates, request IDs and safe error codes, filter details and avoid raw tokens, searches and provider payloads. This is exposure potential, not evidence of a leaked credential.
- API limiter allows 200 requests per 15 minutes, AI limiters 20 per 15 minutes. /questionnaire/next can call AI with only the common API limiter. JSON is limited to 1 MB. Multer limits file count and size but lacks explicit parts/fields limits. CORS allows the configured client and no-origin requests. Apply shared quotas across replicas and AI operations, preserve TLS checks and cap provider arrays and string lengths.
- Password hashing uses Argon2id. Auth and anonymous sessions use hashed tokens and HttpOnly, SameSite=Lax cookies with Secure in production. Ownership prefers an active user, then guest. Report mutations require CSRF checks and owner scoping. Middleware selects passwordHash even for general authenticated ownership checks. Minimize projections. Verify guest migration, expiry and deletion across replicas. UI guards alone cannot authorize access.
- Uploaded bytes remain in memory. Preview URLs are revoked by state and document components. Full base64 uploads can include identifiers even when the prompt asks to omit them. Treat embedded directions and returned text as untrusted. Require field allowlists, evidence verification and role checks. Never follow document links. Future temporary OCR files need private random paths and cleanup on timeout, cancellation and crash.
- A handle with chat context can persist before explicit report save. Defaults are 24 hours for handles, 365 days for reports and 90 days for guest sessions. Handle resolution checks expiry and owner. Mongo TTL deletion is asynchronous. Verify read-time expiry for reports, deletion of cached entries and consent disclosure for temporary data, chat and third-party retention.

## P2 performance and duplication

|Observed code|Next measurement or change|
|---|---|
|Gemini converts a full buffer to base64. At 10 MiB that adds about 13.3 MiB of encoded data before transport copies. 10000 × 10000 dimensions permit 100 million pixels.|Estimate only. Track peak RSS by page, concurrency and cancellation. Parse native pages once, selectively OCR, share spans within the job and submit only ambiguous layouts.|
|generateStructuredContent defaults to 45 s per attempt and two retries with exponential delay and jitter. Field plan caps retries at one, chat at zero. Backoff sleep itself is not abortable.|Track attempts, latency and cancellation. Propagate one deadline through all providers, cap work queues and prevent duplicate in-flight work.|
|extractSoilValues blocks concurrent clicks, generatePlan unsubscribes on destruction. Optional selection, repeated uploads, retries and separate preview/download actions can repeat work. No duplicate live traffic was measured.|Debounce only where traces justify it. Coalesce by owner, consent, document digest, revision and model version with short expiry and deletion. Never use a global farmer response cache.|
|Repeated array finds during sample merge and alias lookup, plus editable list cloning per change. Fixed 13 fields today. Lazy loading and tracked rows already reduce work.|Profile large sample sets first. Build indexed lookups once per version. Reuse computed signals and distinct row IDs.|
|getDashboardSummary runs six parallel queries. listReportsByOwner uses projected find plus count, offset pagination and escaped case-insensitive search. Compound indexes cover owner/date, favorite, crop, status and idempotency. No matching owner/analyzedAt index is declared.|Inspect query plans on realistic owner volumes before adding an index or aggregation. Consider cursor pagination and indexed normalized search.|
|analysis-handle.service.js scans the memory map on pruning and targets 2000 entries. pdf.provider.js defaults to two jobs and 30 s rendering timeout. waitQueue is unbounded and Promise.race cannot cancel rendering.|Measure queue depth and bytes. Reject excess work, bound queue wait, stop cancelled workers and release resources after completion.|
|JSON Schema, SDK schema, Zod and Angular describe overlapping rows. Validation repeats lookup and normalization. OpenAPI lists extraction but lacks the soil review route.|Generate contract checks and UI definitions from one registry. Keep runtime validation at trust boundaries. See [chemical inventory](../testing/extraction-baseline.md).|

## ML and infrastructure

- ml-model/app.py exposes /health, /model-info, /supported-crops, /supported-fertilizers and /predict. src/model_loader.py find_trained_model finds a filename only. Health can claim loaded on file presence. Even with an artifact, predict returns unsupported_crop or model_unavailable with no ranked candidates. No datasets or models were present. train.py train_model raises NotImplementedError. Do not interpret service health as inference readiness.
- Node mapFarmingContextToMlFeatures requires maize, wheat, rice, soybean or cotton, NPK in kg/ha or kg/acre and pH. Texture and moisture are optional. It rejects ppm but ignores chemical basis. ml-model/src/schemas.py permits absent nutrient fields. resolveMlAndAgronomyConflicts filters known products against actionable fertilizerProducts, whereas the live response uses agronomy.fertilizers. Align versioned inputs, outputs, taxonomy and basis before enabling ranking. Test artifact integrity, training data permissions, feature order, holdout evaluation and unavailable behavior.
- .github/workflows/ci.yml uses Node 22, Python 3.11, MongoDB 7, npm ci, Vitest, Angular build/tests, pytest, PDF generation and Docker checks. Backend uses Express, Mongoose, Zod and file parsers. Frontend builds to Nginx. Compose separates Node and FastAPI. JS lockfiles exist. Python requirements use ranges and include future training libraries. Evaluate separating training dependencies from serving with a reproducible lock. No package removal is justified by this audit alone.
- Existing [recommendation notes](recommendation-architecture.md) describe the live proposal. [Phase 9 readiness](../quality/production-readiness.md) is historical. Tests using legacy fixtures do not prove live guideline execution. See [executed checks](../testing/regression-test-matrix.md).
