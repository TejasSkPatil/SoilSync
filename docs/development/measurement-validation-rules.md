# Measurement Validation Rules

Validation is enforced both inline in Angular and authoritatively on the backend (`POST /api/soil-reports/validate` -> `validateMeasurementValue()` in `backend/src/modules/soil-report/soil-report.validation.js`):

- **Hard Errors**: Non-numeric strings for numeric parameters, `NaN`/non-finite numbers, values outside parameter `min`/`max` bounds (e.g., pH outside `[0, 14]`), percentages outside `[0, 100]`, or duplicate `readingId` / mixed `sampleId` payloads.
- **Review Warnings**: Numerical `0` on non-pH parameters (prompting confirmation), missing units, incompatible/unknown units, `total` vs `available` basis distinctions, and unrecognized parameters.
- **Zero vs Null**: Empty strings and `null` map to `null` (`MISSING`), never `0`. Numerical `0` is preserved end-to-end.
