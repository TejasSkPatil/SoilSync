# SoilSync Security Policy

## Credential & Secret Protection

- `GEMINI_API_KEY`, `Gemini_APi_KEY`, and `MONGODB_URI` must remain strictly server-side environment variables.
- Never embed secrets in Angular bundles, Docker image layers, Git commits, logs, or generated PDFs.
- Keep `.env.example` limited to safe defaults and empty secret placeholders.

## Report Ownership & Privacy

- Saved reports are scoped to an opaque `ownerId` associated with an HTTP-only `soilsync_sid` session cookie (`SameSite=Lax`, `Secure` in `NODE_ENV=production`).
- Only SHA-256 hashes of session tokens are stored in MongoDB (`anonymous_sessions`).
- State-changing report/document endpoints enforce CSRF verification (`X-SoilSync-Request: 1` or matching `Origin`).
- Original uploaded soil report files are processed in bounded memory and are not persisted in MongoDB by default.

## Reporting Security Issues

If you discover a security vulnerability, please report it privately to the repository maintainers (`TejasSkPatil/SoilSync`) rather than opening a public issue.
