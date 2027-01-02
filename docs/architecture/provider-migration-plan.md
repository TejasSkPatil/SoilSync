# Provider boundaries and migration

Read the [current trace](current-ai-workflow.md) before the [target design](proposed-hybrid-ai-architecture.md). Paths are under backend/src unless specified.

## Gemini dependency inventory

|Operation|Current coupling|Migration|
|---|---|---|
|Transport and diagnostics|config/environment.js resolves GEMINI_API_KEY with legacy Gemini_APi_KEY fallback. server.js logs configuration availability. integrations/gemini/gemini.client.js caches GoogleGenAI. gemini.config.js and gemini.errors.js configure execution and translate failures. gemini.service.js contains generateStructuredContent and testGeminiConnectivity.|Keep SDK, connectivity probe, retries, schema translation and credentials private to Gemini. A probe is separate from extraction.|
|Document extraction|modules/soil-report/soil-report.service.js imports extractSoilReportFromBuffer. integrations/gemini/prompts/soil-extraction.prompt.js and schemas/soil-extraction.schema.js specify provider output. soil-report.schema.js names raw Zod schemas after Gemini and soil-report.mapper.js sets source to gemini.|Wrap current implementation first. Translate raw data before domain mapping. Revise consent wording before any provider change.|
|Questionnaire|modules/questionnaire/services/questionnaire-ai.service.js imports questionnaire.prompt.js, questionnaire-response.schema.js and generateStructuredContent. buildMinimalGeminiContext sends readings, crop, season, irrigation, answered IDs and eligible options.|Keep optional Gemini selection and question-bank eligibility. Preserve fallback notice and exclude ambiguous readings.|
|Interpretation, recommendations and explanations|modules/recommendations/recommendation-orchestrator.js imports field-plan.prompt.js including schema and section titles. One request generates insights, products, rates, summary and narrative. recommendation.controller.js reports capabilities. modules/agronomy/agronomy.service.js identifies Gemini as provider.|Keep the validated narrative use case. Replace quantity authority separately. Disable unsupported doses before enabling new extraction.|
|Result chat|modules/recommendations/services/result-chat.service.js imports SDK Type, result-chat.prompt.js and generator. askAboutResult sends handle context, up to four history pairs, language and question. isGroundedAnswer permits numeric phrases from stored products.|Move SDK response schema to integration. Keep owner checks. Ground only in approved facts.|
|Persistence and presentation|modules/reports/report.mapper.js and models/report.model.js store geminiPrompt. modules/documents/templates/soil-analysis-report/report-template.js branches on selectionSource. frontend/src/app/models/soil.model.ts and contracts/schemas/soil-parameter.schema.json restrict source. Upload, results and errors refer to Gemini.|Keep historical provenance readable. Split extraction, calculation and explanation versions. Gate display on approval rather than vendor name.|

## Proposed JavaScript contract

Use a function dependency supplied at service composition, consistent with existing async services. The following is a design sketch, not a shipped endpoint.

```js
const result = await extractMeasurements({
  document: { mimeType, pages }, // page number, dimensions, rotation, spans and tables
  signal,
  deadlineMs,
});
```

Each span has an opaque ID, text and page-relative rectangle with documented origin and scale. The layout adapter receives only permitted pages and span IDs. During migration a separate legacy adapter can accept validated bytes under the original consent. Never send those bytes to another vendor implicitly.

|Returned field|Requirement|
|---|---|
|documentType, language, reportMetadata|Enumerated report/unsupported outcome, nullable language and allowed metadata only|
|samples[]|Unique sample ID, index, optional label, candidate rows|
|rows[]|Stable row ID, originalLabel, rawValue, numericValue or null, originalUnit, basis, fraction, role, qualifier, laboratoryStatus and ambiguity flags|
|evidence[] per row|Existing span IDs and page, optional calibrated confidence with origin. Derive rectangles from known spans. Reject fabricated references.|
|provenance|Adapter, model, prompt and schema versions plus bounded diagnostics. No credentials or raw provider payload.|

Validate adapter replies against a bounded neutral schema, including finite values, unique IDs, page membership and role consistency. Keep aliases, unit compatibility, duplicates and status decisions in soil-report. Fail with the existing error envelope for invalid output, unsupported documents, quota, timeouts, cancellation or unavailability. Map vendor errors internally. Honor a shared deadline and cancel pending retries. No silent fallback to another provider, demo data or an invented zero.

## Migration sequence

1. Freeze existing HTTP behavior with the [matrix](../testing/regression-test-matrix.md). Compare legacy adapter projections against fixtures. Preserve explicit unsupported and invalid outcomes.
2. Introduce versioned evidence fields through an opt-in contract. Keep old clients on the legacy path until they understand source, unresolved candidates and consent. Update OpenAPI, Zod, JSON Schema, Angular and examples together.
3. Add native extraction and selective OCR with bounded workers, then evaluate Nemotron offline on permitted synthetic layouts. Require equivalent evidence handling across providers. No automatic dual submission of farmer documents.
4. Before live evaluation configure server-only NVIDIA_API_KEY, approved HTTPS endpoint, model identifier, region, retention terms, data minimization, timeout and cost limits. Use an allowlisted destination, verify TLS and restrict egress. Reject untrusted document instructions and links. Separate consent for the actual processors and purpose.
5. Gate rollout on field, unit, sample, role and evidence accuracy by language and layout, known abstention behavior and approved quantity safeguards. Roll back by disabling the new route, preserving existing provenance and offering explicit reprocessing choices.
