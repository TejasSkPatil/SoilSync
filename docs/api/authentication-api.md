# SoilSync Authentication, Profile & Dashboard API

## Authentication (`/api/auth`)

- `GET /api/auth/me` — Restore current authentication state, public user DTO, `googleClientId`, and `guestReportsCount`.
- `POST /api/auth/register` — Register a farmer account (`displayName`, `email`, `password` min 10 chars, `privacyConsent: true`). Returns HTTP 201 with an authenticated session, user, guest report count and HTTP-only cookie. No verification email is sent.
- `POST /api/auth/login` — Email/password sign-in without email verification (`rememberMe` supported). Issues HTTP-only `soilsync_auth` cookie.
- `POST /api/auth/google` — Verify Google Identity Services ID token via `google-auth-library`.
- `POST /api/auth/logout` / `POST /api/auth/logout-all` — Revoke current or all sessions.
- `POST /api/auth/verify-email` / `POST /api/auth/resend-verification` — Optional single-use email verification, independent of login.
- `POST /api/auth/forgot-password` / `POST /api/auth/reset-password` — Enumeration-resistant reset request and single-use password reset (revokes all sessions).
- `POST /api/auth/change-password` — Authenticated password update (revokes other sessions).
- `GET /api/auth/sessions` / `DELETE /api/auth/sessions/:sessionReference` — List and revoke active sessions.
- `POST /api/auth/google/link` / `POST /api/auth/google/unlink` — Link or unlink Google identity safely.

## Profile, Ownership Migration & Dashboard

- `GET /api/users/me`, `PATCH /api/users/me`, `PATCH /api/users/me/preferences` — Retrieve and update allowlisted profile preferences (`displayName`, `state`, `district`, `preferredAreaUnit`, `preferredLanguage`, `primaryCrops`, `emailNotifications`).
- `DELETE /api/users/me` — Permanently delete user account, sessions, tokens, and owned reports (requires `confirmationText: "DELETE"` and current password if configured).
- `GET /api/ownership/guest-reports` / `POST /api/ownership/import-guest-reports` — Inspect and migrate guest-owned reports to the authenticated user.
- `GET /api/dashboard/summary` — Owner-scoped report statistics, recent reports, and recent crops.
