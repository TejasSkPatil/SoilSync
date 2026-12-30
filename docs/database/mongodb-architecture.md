# SoilSync MongoDB Architecture & Retention

```mermaid
flowchart LR
    REQ["Express API Request (soilsync_sid cookie)"] --> OWN["Ownership Middleware (SHA-256 hash lookup)"]
    OWN --> SESS[("anonymous_sessions\n(TTL: ANONYMOUS_SESSION_TTL_DAYS)")]
    GEN["POST /api/recommendations/generate"] --> HANDLE[("report_generation_handles\n(TTL: ANALYSIS_HANDLE_TTL_HOURS)")]
    SAVE["POST /api/reports\n(analysisId + consent + idempotencyKey)"] --> REP[("reports\n(Immutable Snapshot, TTL: REPORT_RETENTION_DAYS)")]
    HANDLE --> SAVE
```

## Collections & Indexes

1. **`anonymous_sessions`**: `sessionHash` (unique), `ownerId`, `ownerType`, `lastSeenAt`, `expiresAt` (TTL `expireAfterSeconds: 0`).
2. **`report_generation_handles`**: `analysisId` (unique), `ownerId`, `recommendation`, `expiresAt` (TTL `expireAfterSeconds: 0`). Backed by an in-memory fallback map for resilience during temporary DB outages.
3. **`reports`**:
   - `{ reportId: 1 }` (unique)
   - `{ ownerId: 1, createdAt: -1, _id: -1 }`
   - `{ ownerId: 1, favorite: 1, createdAt: -1 }`
   - `{ ownerId: 1, "snapshot.farmSummary.crop": 1, createdAt: -1 }`
   - `{ ownerId: 1, recommendationStatus: 1, createdAt: -1 }`
   - `{ ownerId: 1, idempotencyKey: 1 }` (unique, `partialFilterExpression: { idempotencyKey: { $type: "string" } }`)
   - `{ expiresAt: 1 }` (TTL `expireAfterSeconds: 0`)
