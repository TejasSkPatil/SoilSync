# Unified extraction contract 2.0

See [full synthetic data](../../contracts/examples/extraction-result.example.json), [legacy HTTP envelope](../../contracts/examples/extraction-response.json), [JSON Schema](../../contracts/schemas/extraction-result.schema.json) and [OpenAPI](../../contracts/openapi/soilsync.yaml).

GET /api/soil-reports/provider returns public name and displayName. POST /api/soil-reports/extract retains multipart report and consent. New clients also send consentProvider. The response still has success, data and meta. data.schemaVersion is the domain version. meta.schemaVersion describes the adapter schema. data.processing contains the provider metadata, durationMs, fileMimeType and pageCount. Image pageCount can be null.

An abbreviated row from samples[0].parameters illustrates the new projection.

```json
{
  "sampleId": "sample-1",
  "readingId": "sample-1-reading-3",
  "key": "phosphorus",
  "originalLabel": "Available P2O5",
  "measurement": {
    "value": 24,
    "unit": "kg/ha",
    "originalValue": 24,
    "originalValueText": null,
    "originalUnit": "kg/ha",
    "basis": "P2O5",
    "fraction": "available",
    "qualifier": null
  },
  "confidence": null,
  "mappingConfidence": null,
  "evidence": []
}
```

## Compatibility and identity

- IDs are deterministic within an extraction, derived from sample index and original row position. They are neither globally unique nor proof of ownership. Missing sample indices use one-based positions. Repeated indices fail validation. Per-response limits are 100 samples, 200 rows per sample and 1000 rows overall.
- Existing flat value, unit, originalLabel, originalUnit, rawValue, basis, qualifier, laboratoryStatus, sourcePage and statuses remain. The nested measurement is authoritative for the new numeric editor. Unitless pH retains the flat legacy pH token if omitted while the nested unit stays null. OriginalValueText is null when only a number was supplied. Flat rawValue retains the legacy string projection.
- New source is provider_extracted. Older gemini rows still load. Clients with a closed source enum must accept the new member. Original label and unknown units remain visible. Recommendations, references, unrecognized labels without a resolved key and incompatible bases are retained in additionalParameters, outside measured values. Older clients reading parameters alone will no longer see those rows.
- The frontend uses models/soil.model.ts, state/analysis-state.service.ts, services/soil-report.service.ts and the existing verification component. Source evidence is optional for legacy responses. No database changes or historical evidence backfill. A review sends IDs only for evidence. See [review semantics](measurement-validation.md).

## Evidence contract

[source-evidence.schema.json](../../contracts/schemas/source-evidence.schema.json) defines evidenceId, optional cellId, role, pageNumber, originalText, boundingBox, rotation and ocrConfidence. Roles are name, value, unit, sample, basis and qualifier. A row may have up to 12 cells. Evidence IDs must be unique within the response. Pages start at one, with a single page for images. Rectangles use normalized coordinates from the top-left. Width and height are positive. The server additionally checks x + width and y + height against 1 and checks the actual page count. Rotation is optional in degrees from 0 inclusive to 360 exclusive. Missing rectangles stay absent or null. Confidence is in [0,1] when supplied. Gemini currently supplies neither trusted coordinates nor confidence. No source viewer is implemented.
