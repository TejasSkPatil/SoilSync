# Extraction providers in Phase 12.2

The [Phase 11 trace](current-ai-workflow.md) is historical. This phase changes extraction and review only. Gemini remains the only configured processor. No OCR, NVIDIA client or fallback provider is installed.

```mermaid
sequenceDiagram
  participant UI as Angular
  participant API as Soil report routes
  participant S as Soil report service
  participant O as runExtraction
  participant G as Gemini adapter
  participant M as Registry and mapper
  UI->>API: GET /api/soil-reports/provider
  API-->>UI: Public name and displayName
  UI->>API: POST /extract with file, consent, consentProvider
  API->>S: Single memory upload and AbortSignal
  S->>S: Check consent, signature, pages or dimensions
  S->>O: Validated document with same buffer
  O->>G: extract with document, context and signal
  G-->>O: data, metadata, warnings
  O->>O: Zod validation and page checks
  O->>M: Validated candidates
  M-->>O: Measured and additional rows per sample
  O-->>UI: Version 2 data and processing metadata via API
  UI->>API: POST /validate with edits and compact references
  API->>S: Validated review payload
  S-->>UI: Value checks and correction flags via API
```

## Ownership and configuration

|Location under backend/src|Responsibility|
|---|---|
|config/environment.js|loadEnvConfig accepts SOIL_EXTRACTION_PROVIDER with default gemini. Unsupported settings fail startup. Root .env.example and compose.yaml describe the default.|
|modules/soil-report/soil-report.routes.js and soil-report.controller.js|Return public processor identity, run existing middleware, forward cancellation and preserve API envelopes.|
|modules/soil-report/soil-report.service.js|Check consent against the active provider before external processing. Legacy omitted consentProvider implies Gemini. Validate files and reviewed rows.|
|modules/soil-report/extraction/extraction-provider.js|JSDoc request and result types plus resolveExtractionProvider. No SDK types in the consumer.|
|integrations/gemini/gemini-extraction.provider.js|Calls extractSoilReportFromBuffer with original bytes, MIME and signal. Discards unsolicited coordinates and confidence. The existing SDK schema in integrations/gemini/schemas, prompt, client, timeout and bounded retry path remain in use.|
|modules/soil-report/extraction/extraction-orchestrator.js|runExtraction accepts an injected test provider or resolves the configured adapter. Uses soil-report.schema.js, page limits, safe errors and soil-report.mapper.js.|
|modules/soil-report/registry and shared/units|Indexed definitions and spelling normalization. See [registry](chemical-parameter-registry.md).|

The adapter contract is an object with name, displayName and async extract({document, context, signal}). document contains a validated Buffer, mimeType and pageCount. context defaults to an empty object. Return {data, metadata, warnings}. data uses the candidate schema in soil-report.schema.js. The adapter owns any wire-format translation. Metadata permits model, promptVersion and provider schemaVersion. Duration, MIME, provider name and page count come from the server. Use only safe, bounded user-facing warnings. No document caching, second analysis request or automatic transfer on failure.

## Adding a provider later

1. Place client, credentials, request schema, prompt, raw parsing and error translation inside integrations for the new processor. Return the same candidates. Never invent location or certainty. Honor cancellation before I/O and during work.
2. Add validated server configuration, a factory branch and a public processor label. Keep startup independent of unused providers. NVIDIA_API_KEY, NVIDIA_MODEL, NVIDIA_BASE_URL and OCR_SERVICE_URL are future names only. Validate HTTPS endpoints, credentials, data minimization and retention before enabling them.
3. Test adapter parity, consent mismatch, timeout, quotas, malformed output and cancellation with injected providers. No changes to mapper, components or controllers should be needed. Use the [contract](unified-extraction-contract.md) and [tests](../testing/phase-12-2-test-results.md).
4. Keep the old processor available for explicitly consented requests during migration. A changed provider requires fresh consent. Never send a document elsewhere on failure.

The Angular upload page obtains processor identity before permitting consent. Deploy the API before the matching UI. If the lookup fails, the UI offers retry or manual entry. Older upload clients continue to use the original Gemini consent semantics.








