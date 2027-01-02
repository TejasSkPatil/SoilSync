# Soil Report API

## `POST /api/soil-reports/extract` (Alias: `POST /api/extract`)
Extracts structured soil parameters from an uploaded PDF, JPG, or PNG soil report using Google Gemini.

- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `report` (file, required, max `MAX_UPLOAD_SIZE_MB` default 10 MB, PDF max `MAX_PDF_PAGES` default 10 pages)
  - `consent` (`"true"`, required)
- **Success (`200 OK`):** Returns `{ success: true, data: SoilExtractionResult, meta: { requestId, model, promptVersion, schemaVersion, fileMimeType, pageCount } }`.
- **Error Codes:** `CONSENT_REQUIRED` (400), `FILE_REQUIRED` (400), `EMPTY_FILE` (400), `INVALID_FILE_TYPE` (400), `CORRUPTED_FILE` (400), `PASSWORD_PROTECTED_PDF` (400), `PDF_PAGE_LIMIT_EXCEEDED` (400), `FILE_TOO_LARGE` (413), `UNSUPPORTED_DOCUMENT` (422), `INVALID_EXTRACTION_RESPONSE` (422), `AI_RATE_LIMITED` (429), `AI_SERVICE_UNAVAILABLE` (503), `EXTRACTION_TIMEOUT` (504).

## `POST /api/soil-reports/validate`
Validates user-reviewed soil measurements and units without calling Gemini.

- **Content-Type:** `application/json`
- **Body:** `{ parameters: [{ key, value, unit, originalValue?, originalUnit? }] }`
- **Success (`200 OK`):** Returns `{ success: true, data: { valid: true, parameters, warnings, errors }, meta: { requestId } }`.
- **Error (`400 Bad Request`):** `INVALID_MEASUREMENT` or `VALIDATION_ERROR`.
