# Security Review (Phase 17.3)

Branch: `release/soilsync-v1.0-rc1`

## 1. Dependency Vulnerability Audits (RC1)

Executed on `/Applications/Agents/SoilSync-rc1`:
- `npm --prefix frontend audit --audit-level=high`: **0 high/critical vulnerabilities** (`found 0 vulnerabilities`).
- `npm --prefix backend audit --audit-level=high`: **0 high/critical vulnerabilities** (`found 0 vulnerabilities`).
  - *Note:* Earlier full `npm audit` (all severity levels) identified `6` lower/moderate or major-upgrade advisories (`zod`, `mongoose`/`mongodb`, `vitest`/`tinypool`) tracked in `docs/release/known-issues.md` for post-RC1 major-version planning.

## 2. Security Controls Verified

| Control | Implementation / Evidence | Status |
| --- | --- | --- |
| Secret Hygiene | `.env`, `ocr-service/models/`, `.venv/`, `node_modules/` excluded from Git; no credentials committed on `release/soilsync-v1.0-rc1` | **VERIFIED** |
| Untrusted Upload Validation | Magic-byte checks, PDF structure/page limits, image dimension checks, bounded in-memory processing | **VERIFIED** |
| PII Redaction (AI Extraction) | Redaction applied before external NVIDIA Nemotron / LLM extraction calls (`backend/src/integrations/nvidia/`) | **VERIFIED** |
| Session & Auth | HTTP-only cookie ownership (`AnonymousSessionModel`), JWT auth, Google OAuth integration (`auth-phase11.test.js`) | **VERIFIED** |
| Server-Side AI Output Validation | `recommendation.validator.js` + deterministic agronomy engine enforce bounds; Gemini restricted to explanation-only | **VERIFIED** |
| Health & Proxy Boundary | Nginx same-origin reverse proxy in `compose.yaml`; `/api/health/live`, `/api/health/ready`, `/api/health/ocr` | **VERIFIED** |

## 3. Open Security / Compliance Items

- Ensure production `.env` secrets (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `NVIDIA_API_KEY`, Google OAuth keys) are injected via environment/secret manager and rotated before go-live.
- Plan major-version upgrades for `mongoose`, `zod`, and `vitest` in a dedicated post-RC1 maintenance branch.
