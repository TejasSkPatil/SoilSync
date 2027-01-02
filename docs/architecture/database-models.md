# Database Models Audit (Phase 18.2)

1. `User` ([user.model.js](../../backend/src/modules/users/user.model.js)): Normalized email, Argon2id password hash (excluded from public profile projections), optional `googleSubject`, language preference (`en`/`hi`/`mr`), timestamps.
2. `AuthSession` ([auth-session.model.js](../../backend/src/modules/auth/models/auth-session.model.js)): Hashed session token, `userId`, `revokedAt`, TTL `expiresAt`.
3. `VerificationToken` ([verification-token.model.js](../../backend/src/modules/auth/models/verification-token.model.js)): Hashed token, `userId`, `purpose`, `consumedAt`, TTL `expiresAt`.
4. `AnonymousSession` ([anonymous-session.model.js](../../backend/src/modules/ownership/models/anonymous-session.model.js)): Hashed `soilsync_sid` guest token, TTL `expiresAt` (`90` days).
5. `Report` ([report.model.js](../../backend/src/modules/reports/models/report.model.js)): `reportId`, `ownerId` (user or guest), immutable `snapshot` (verified soil readings preserving `0` and `null`, units, chemical basis, questionnaire, deterministic recommendation), `recommendationStatus`, `favorite`, optional `idempotencyKey`, TTL `expiresAt`.
6. `AnalysisHandle` ([analysis-handle.model.js](../../backend/src/modules/reports/models/analysis-handle.model.js)): Short-lived analysis handle (`24h` TTL).
