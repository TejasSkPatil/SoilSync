# Rollback Plan (Phase 17.3 — `release/soilsync-v1.0-rc1`)

## 1. Repository / Branch Rollback

`main` (`da6abfc`) was never modified during Phase 17.1–17.3.

- **If `release/soilsync-v1.0-rc1` has NOT been merged into `main`:**
  1. Do not merge `release/soilsync-v1.0-rc1`.
  2. Continue running from `main` (`da6abfc`) or the prior stable deployment.
- **If `release/soilsync-v1.0-rc1` HAS been merged into `main` via PR:**
  1. Revert the merge commit on `main` using a standard revert commit (never force-push `main`):
     ```bash
     git checkout main
     git pull origin main
     git revert -m 1 <merge-commit-sha>
     git push origin main
     ```
  2. Re-run `ci.yml` and redeploy the reverted `main` commit.

## 2. Container / Service Rollback (`compose.yaml`)

1. Stop RC1 containers:
   ```bash
   docker compose -f compose.yaml down
   ```
2. Check out the previous known-good commit/tag and rebuild/start services:
   ```bash
   git checkout <previous-stable-ref>
   docker compose -f compose.yaml up -d --build
   ```
3. Verify service health:
   - `GET /api/health/live`
   - `GET /api/health/ready`
   - `GET /api/health/ocr`

## 3. Feature-Level Degradation Controls

- **ML Service Unavailable:** Backend automatically falls back to deterministic agronomy calculations when `ml-model` returns `not_trained` / `model_unavailable` or times out.
- **External AI Unavailable:** Questionnaire personalization and recommendation explanations fall back to deterministic templates without blocking core recommendations.
- **OCR Service Degraded:** Monitor `/api/health/ocr` and route users to manual entry (`/manual-entry`) if OCR workers are unavailable.
