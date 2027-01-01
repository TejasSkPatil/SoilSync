# SoilSync Security Overview (Phase 12.8)

## Implemented Controls

- **HTTP Security & Rate Limiting**: `helmet()`, allowlisted `cors`, `express.json({ limit: '1mb' })`, `apiLimiter`, `extractionLimiter` (`backend/src/app.js`).
- **Authentication & Ownership**: Argon2id password hashing (`@noble/hashes`), HTTP-only cookies, Google Sign-In verified token flow, and strict owner/guest authorization on report retrieval, verification, result chat, and PDF export.
- **Upload & Document Processing Safety**: Magic-byte verification (`PDF`, `JPEG`, `PNG`), 10 MB file size cap, 10-page PDF limit, encrypted PDF rejection, 25M-pixel image cap, bounded in-memory buffers, and local PDF.js worker (`/assets/pdfjs/pdf.worker.min.mjs`) without external CDN execution.
- **AI & Privacy Safeguards**: PII redaction (`document-privacy.service.js`) before NVIDIA extraction, evidence verification (`INVALID_SOURCE_REFERENCE`). The active recommendation route accepts Gemini estimates. The validation rules for explanations in the separate deterministic pipeline do not apply to that route.

## Backend dependency review on 2027-01-01

Mongoose 9.14.2, Zod 4.6.7 and Vitest 5.1.2 passed the backend suite. The backend audit reported zero known vulnerabilities at verification time. Repeat the audit before release.
