# MongoDB Troubleshooting (Phase 18.2)

| Error / Symptom | Root Cause | Resolution |
| --- | --- | --- |
| `Environment validation failed` at startup | Malformed `MONGODB_URI` (missing `mongodb://` / `mongodb+srv://` or accidental `MONGODB_URI=MONGODB_URI=...` prefix) | Fix `MONGODB_URI` in `.env` or Render env settings |
| `MongoServerSelectionError` | Atlas IP not allowlisted or cluster paused after 30 days idle | Resume cluster in Atlas UI and verify Network Access |
| `MongoServerError: bad auth` | Wrong DB user/password or unencoded `@`, `:`, `/` in password | URL-encode special characters in password (`encodeURIComponent`) |
| Collections appear under `test` instead of `soilsync` | `MONGODB_URI` lacked `/soilsync` and `MONGODB_DB_NAME` was empty | Set `MONGODB_DB_NAME=soilsync` or append `/soilsync` to `MONGODB_URI` |
| `/api/health/ready` returns `503` | `MONGODB_URI` missing or `ping` failed | Check `MONGODB_URI` and Atlas connectivity |
