# Measurement validation and review

## Normalization

backend/src/shared/units/normalize-unit.js normalizes case, repeated spaces and spaces around slashes. Examples include Kg/Ha → kg/ha, mg / kg → mg/kg, Percent → %, dS / m → dS/m and meq/100g → cmol(+)/kg. Supported spellings also cover kg/acre, ppm, g/kg, mS/cm and µS/cm. isUnitCompatible checks the [registry](chemical-parameter-registry.md) separately. Unknown spellings are retained for review. Exact provider text stays in originalUnit. Missing units are null. pH is dimensionless.

No numerical conversion occurs in extraction or review. Do not convert concentration to area rates without appropriate sampling depth, bulk density and method. Do not equate ppm with mg/kg by default. Numerical conversions and element/oxide helpers remain separate in shared/units/unit-converter.js. The mapper keeps an oxide reading under the historical nutrient key with explicit basis. A P2O5 result does not create a second elemental P result.

## Values and warnings

- soil-report.validation.js resolves aliases before bounds. Numeric values must be finite and nonnegative. Decimal and scientific notation are supported. pH has a maximum of 14. OC, OM, moisture and percentages use existing upper limits. Zero remains a value and warns for non-pH rows. Missing values are nullable. No new agronomic thresholds were introduced.
- Less-than and greater-than qualifiers remain attached to their numeric limits. ND and trace remain raw strings with no numeric replacement. A numeric limit is not an exact measurement. Provider ambiguity, unknown labels, incompatible units, total nutrient readings and duplicate keys produce review warnings. The selected sample still presents the first duplicate with a warning. A future conflict picker must resolve multiple candidates explicitly.
- Extraction source, provider confidence, OCR confidence, mapping confidence, measurement validity, correction and farmer confirmation are different facts. No confidence establishes verification. Generated provenance is never reconstructed for older records.

## Review API

POST /api/soil-reports/validate accepts a parameters array with 1–200 entries. Legacy key, value, unit, originalValue and originalUnit remain supported. New entries can include sampleId, readingId, originalValueText, originalLabel, basis, originalBasis, fraction, qualifier, laboratoryStatus, measurementType, sourcePage and up to 12 evidenceIds. Do not resend full OCR text, trusted flags or rectangles. The Angular client compares returned IDs and ignores stale responses after a sample change.

Zod strips unknown properties including claimed verification and confidence. Mixed sample IDs, duplicate reading IDs, explicit non-measurement types and malformed payloads fail validation. At least one populated value is required. The service returns canonical keys, normalized units, computed corrected flags and provenanceTrusted=false. Supplied originals and references are client assertions. The server stores no review session or evidence cache in this phase. Legacy verified means the value check passed. Identified unchanged extracted readings return unverified until local farmer confirmation. A client cannot authenticate a report by calling this endpoint.

Angular retains the original extraction, restores the normalized display value and exact original spelling separately, and forwards the fraction, basis and qualifier with questionnaire context. Existing local confirmation during a backend outage remains a client-only workflow. Server-bound ownership and revision checks must precede any future decision that needs authoritative provenance.

|Outcome|HTTP and handling|
|---|---|
|Missing or mismatched processor consent|400 CONSENT_REQUIRED before external processing|
|Invalid review|400 VALIDATION_ERROR or INVALID_MEASUREMENT|
|Invalid structure, unreadable report or location|422 INVALID_EXTRACTION_RESPONSE, UNREADABLE_REPORT or INVALID_SOURCE_EVIDENCE|
|Unrelated document|422 UNSUPPORTED_DOCUMENT|
|Quota, unavailable provider or timeout|429 AI_RATE_LIMITED, 503 AI_SERVICE_UNAVAILABLE or 504 EXTRACTION_TIMEOUT|
|Missing/unknown unit or ambiguous row|Successful response with per-row warnings when otherwise valid|

See the [provider sequence](extraction-provider-architecture.md) and [verification record](../testing/phase-12-2-test-results.md).
