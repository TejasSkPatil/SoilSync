# SoilSync Authentication & Guest Migration Architecture

```mermaid
flowchart LR
    U["Browser (Angular AuthStateService)"] -->|"POST /api/auth/login (withCredentials)"| BE["Express Auth Controller"]
    BE -->|"Argon2id Verify"| USR[("users")]
    BE -->|"Create SHA-256 Session"| SESS[("auth_sessions")]
    BE -->|"Set HTTP-only soilsync_auth Cookie"| U
    U -->|"POST /api/ownership/import-guest-reports"| MIG["Guest Migration Service"]
    MIG -->|"Transfer ownerId: anon_* -> usr_*"| REP[("reports")]
```

## Ownership Resolution Priority

1. If `soilsync_auth` resolves to an active `AuthSessionModel` and `UserModel`, `req.owner` is `{ ownerId: user.userId, ownerType: 'user' }`.
2. Any accompanying `soilsync_sid` cookie is attached as `req.guestOwner` so the user can import guest-saved reports after signing in.
3. Otherwise, `soilsync_sid` continues to power Phase 8 anonymous guest report ownership.
