# MongoDB Environment Variables (Phase 18.2)

Configured and validated in [backend/src/config/environment.js](../../backend/src/config/environment.js):

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `""` | Atlas `mongodb+srv://` or local `mongodb://` URI (never exposed to Angular; rejects duplicate `MONGODB_URI=` prefix) |
| `MONGODB_DB_NAME` | `""` (recommend `soilsync` in `.env.example`) | Authoritative Mongoose `dbName` override when URI omits `/soilsync` |
| `MONGODB_MAX_POOL_SIZE` | `10` | Bounded connection pool per Node instance (`1–50`) |
| `MONGODB_MIN_POOL_SIZE` | `0` | Allows Atlas M0/Render Free connections to scale down to `0` when idle |
| `MONGODB_SERVER_SELECTION_TIMEOUT_MS` | `10000` | Cold-start-friendly server selection timeout (`1000–30000 ms`) |
