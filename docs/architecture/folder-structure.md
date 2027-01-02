# Placement for follow-up work

No production moves in 12.1. Retain current imports while the [migration](provider-migration-plan.md) is opt-in.

|Location|Keep or introduce|Reason|
|---|---|---|
|frontend/src/app/core/{config,guards,interceptors,services}|Keep AuthStateService, guards, environment wiring and generated field configuration.|Session initialization is application-wide. Replace hand-maintained registry data only after parity tests.|
|frontend/src/app/shared|Keep soil-parameter-field, confirmation-dialog, toast-container, status-badge and progress-stepper. Extract a reusable page viewer only when both input and generated report features need common controls.|Page coordinates belong to the viewer. Field inputs should emit edits without provider logic.|
|frontend/src/app/pages/{upload-report,verify-report,results}|Keep lazy route components as entry points. Extract candidate selection and evidence views into features/soil-report during implementation.|Avoid route churn and shrink pages with multiple responsibilities.|
|frontend/src/app/features/{questionnaire,recommendations,documents,history,auth,dashboard}|Keep existing feature clients and feature models beside their workflows.|Domain-specific errors and typed contracts already exist there.|
|frontend/src/app/{models,services,state}|Keep soil.model.ts, SoilReportService and AnalysisStateService entry points. Delegate per-sample drafts to feature state when added.|Preserve callers. Retire stale wrappers only after checking demo and legacy navigation.|
|backend/src/{config,middleware,shared}|Keep environment validation, upload limits, error envelopes and shared/units.|Infrastructure should not import feature or vendor policies.|
|backend/src/integrations/{gemini,ml}|Keep existing provider clients. Move SDK-specific raw schemas from soil-report and result chat here when the neutral contract lands.|Avoid spreading SDK types into services.|
|backend/src/integrations/{nvidia,ocr}|Future layout and OCR adapters. Add a native PDF reader alongside these when selected.|SDK options, service authentication, cancellation and wire responses stay private.|
|backend/src/modules/soil-report|Keep controller, routes, mapping and validation. Add neutral orchestration, registry lookup and evidence validation here.|The documents module currently renders reports. Input readings need a separate lifecycle.|
|backend/src/modules/{questionnaire,recommendations,agronomy}|Keep question bank, orchestration and calculation engine distinct. Move rate authority to agronomy after validation.|Recommendation generation should consume verified calculations. Avoid a reverse import from agronomy to recommendation routes.|
|backend/src/modules/{reports,documents,auth,ownership,users,dashboard}|Keep repository, templates, session policies and projections. Extend versioned records only in a reviewed migration.|Keep access checks independent of file processing.|
|contracts/{schemas,examples,openapi}|Add versioned registry data and provider-neutral examples beside the shared schemas. Keep private vendor payload fixtures under backend/tests/fixtures/extraction.|Public contracts must not require SDK types.|
|ml-model/|Keep FastAPI, feature schemas and future training pipeline isolated. Add ocr-service/ only if OCR needs a separate Python or GPU runtime.|Avoid a new service before resource and deployment needs are measured.|
|docs/{architecture,testing,development}|Keep design decisions, reproducible baselines and [phase gates](../development/phase-12-roadmap.md) separate.|Update the baseline only when changed behavior is intentional.|
