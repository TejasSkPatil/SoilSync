# Database Indexes Audit (Phase 18.2)

All indexes match observed query patterns in `auth`, `ownership`, `users`, `reports`, and `dashboard`:

| Collection / Model | Index | Purpose |
| --- | --- | --- |
| `users` | `email` (`unique: true`), `googleSubject` (`unique`, partial `$type: 'string'`) | Fast login & OAuth lookup without null collisions |
| `authsessions` | `tokenHash` (`unique`), `{ userId: 1, revokedAt: 1, expiresAt: -1 }`, TTL `expiresAt` | Session validation, revocation, auto-cleanup |
| `verificationtokens` | `tokenHash` (`unique`), `{ userId: 1, purpose: 1, consumedAt: 1 }`, TTL `expiresAt` | Password reset / verification lookup & auto-cleanup |
| `anonymoussessions` | `tokenHash` (`unique`), TTL `expiresAt` | Guest ownership lookup & `90d` cleanup |
| `reports` | `reportId` (`unique`), `{ ownerId: 1, createdAt: -1, _id: -1 }`, `{ ownerId: 1, favorite: 1, createdAt: -1 }`, `{ ownerId: 1, 'snapshot.farmSummary.crop': 1, createdAt: -1 }`, `{ ownerId: 1, recommendationStatus: 1, createdAt: -1 }`, partial `idempotencyKey` (`unique`), TTL `expiresAt` | Owner-scoped history, filter/sort pagination, idempotent saves, guest expiry |
| `analysishandles` | `handleId` (`unique`), TTL `expiresAt` | Handle lookup & `24h` expiry |
