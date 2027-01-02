# Database Architecture (Phase 18.2)

- **Driver & ODM:** Mongoose `^9.14.2` managed centrally in [backend/src/config/database.js](../../backend/src/config/database.js).
- **Single Connection Lifecycle:** `connectDatabase()` connects once at startup (`backend/src/server.js`) with bounded pool (`maxPoolSize: 10`, `minPoolSize: 0`, `serverSelectionTimeoutMS: 10000`), registers sanitized `disconnected`/`error` listeners, and `disconnectDatabase()` closes cleanly on `SIGINT`/`SIGTERM`.
- **Readiness Endpoints:** `/api/health/live` (process liveness) and `/api/health/ready` (runs `admin().ping()` via `checkDatabaseHealth()`, never exposing URIs, usernames, or cluster hostnames).
- **Storage Optimization:** Original PDFs/images and temporary OCR buffers are processed in bounded memory and **not** persisted in MongoDB; `expiresAt` TTL indexes automatically purge expired sessions, verification tokens, analysis handles, and expired guest reports.
