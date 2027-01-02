# SoilSync Reports & Documents API Reference

## Report Management (`/api/reports`)

All endpoints require or attach the HTTP-only `soilsync_sid` session cookie and enforce owner-scoped access. State-changing endpoints (`POST`, `PATCH`, `DELETE`) enforce CSRF validation (`X-SoilSync-Request: 1` or matching `Origin`).

- **`POST /api/reports`**: Save a trusted server-generated recommendation (`{ analysisId, title, saveConsent: true, idempotencyKey? }`). Returns `201 Created` (or `200 OK` with `duplicate: true` on idempotent retry).
- **`GET /api/reports`**: List lightweight report summaries for the current owner. Supports `page`, `limit`, `search`, `crop`, `status`, `favorite` (`all` | `true` | `false`), `dateFrom`, `dateTo`, and `sort` (`newest` | `oldest` | `crop` | `title` | `updated`).
- **`GET /api/reports/:reportId`**: Retrieve full immutable snapshot and version metadata for an owned report (`404 REPORT_NOT_FOUND` for missing or other-owner reports).
- **`PATCH /api/reports/:reportId`**: Update allowlisted metadata (`title`, `favorite`). Rejects unexpected fields.
- **`DELETE /api/reports/:reportId`**: Permanently delete an owned report.
- **`POST /api/reports/compare`**: Compare two distinct owned reports (`{ reportIds: [idA, idB] }`), checking unit/basis/method compatibility and returning limitations.
- **`GET /api/reports/:reportId/pdf`**: Download A4 PDF (`Content-Disposition: attachment`).
- **`GET /api/reports/:reportId/pdf/preview`**: Preview A4 PDF (`Content-Disposition: inline`).

## Ad-Hoc Trusted Document Generation (`/api/documents`)

- **`POST /api/documents/analysis-pdf`**: Generate and download an A4 PDF from an unsaved trusted `analysisId` (`{ analysisId }`) without requiring MongoDB persistence.
