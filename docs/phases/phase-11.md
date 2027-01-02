# SoilSync Phase 11 — Farmer Authentication, Google Login, Profiles & Cross-Device Access

## Summary

Phase 11 adds full user account management to SoilSync while preserving guest analysis and anonymous report ownership:
- **Registration & Email Verification:** Argon2id password hashing (`@noble/hashes/argon2.js`), single-use SHA-256 verification tokens (`VerificationTokenModel`), and Nodemailer transactional email with local test capture fallback.
- **Login, Sessions & Google Sign-In:** Opaque server-managed sessions (`AuthSessionModel`) delivered via HTTP-only `soilsync_auth` cookies (`SameSite=Lax`, `Secure` in production), Remember Me TTLs, session listing/revocation, logout-all, and Google Identity Services ID token verification (`google-auth-library`).
- **Guest Report Migration & Cross-Device Access:** Authenticated users with an existing `soilsync_sid` guest session can review and idempotently import their browser-saved reports (`POST /api/ownership/import-guest-reports`) into their account without altering immutable snapshots.
- **Farmer Dashboard, Profile & Settings:** `/dashboard`, `/profile`, `/profile/edit`, and `/settings` (password change, active session revocation, permanent account deletion).

## Verification

- `npm run validate` passed (`typecheck`, `ng build` at `443.82 kB`, 8 backend test files including `auth-phase11.test.js`, 9 frontend test files / 18 tests, 3 ML pytest tests, `pdf:sample`).
- **External Prerequisites:** Live `GOOGLE_CLIENT_ID` and SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`) are not configured locally; email delivery used local test capture and Google verification used an injected mock verifier in tests.
