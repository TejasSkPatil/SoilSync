# SoilSync Rollback & Recovery Procedure

## 1. Rollback Principles

- Never drop or overwrite MongoDB `reports` or `anonymous_sessions` collections during an application rollback.
- Stored `Report` documents contain immutable `snapshot` subdocuments and `schemaVersion` fields, allowing older or newer application builds to read historical records safely.

## 2. Rollback Steps

1. **Identify Last Known Good Release:** Locate the previous passing commit or container image tag in GitHub Actions / container registry.
2. **Rollback Containers / Services:**
   - Re-deploy the previous immutable container tags for `frontend`, `backend`, and `ml-service` (or `git checkout <previous-tag>` and `docker compose up -d --build`).
3. **Verify Health & Smoke Checks:**
   ```bash
   SOILSYNC_BASE_URL=https://<your-domain> node scripts/deployment/smoke-test.mjs
   ```
4. **Incident Recovery:**
   - **MongoDB Unavailable:** Recommendations and ad-hoc PDF downloads continue working in memory; users see a clear retry message when attempting to save.
   - **Gemini Unavailable / Quota Exceeded:** Manual entry, deterministic questionnaire, and deterministic explanation templates continue working automatically.
   - **ML Service Unavailable:** Deterministic agronomic calculations continue working with `mlStatus: "model_unavailable"`.
