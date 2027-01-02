# Conflict & Dependency Reconciliation Log (Phase 17.2)

- **Git Merge Conflicts**: `0` conflicts (`c9cf3c8` is a direct descendant of `da6abfc` / `555ed42`).
- **Conflict Resolution Actions**: None required at the Git merge layer; all Phase 16 changes applied cleanly on top of `c9cf3c8`.
- **Dependency Reconciliation**:
  - Frontend (`frontend/package.json`): Added `pdfjs-dist@^6.5.438` (Phase 12.6) and `"check:i18n": "node ../scripts/check-i18n.mjs"` (Phase 16); `0` npm audit vulnerabilities.
  - Backend (`backend/package.json`): Reproducible dependencies preserved; `6` npm audit advisories (`zod`, `mongoose`/`mongodb`, `vitest`) documented for a dedicated major-version upgrade PR.
  - Python (`ocr-service/requirements.txt`, `ml-model/requirements.txt`): Isolated virtualenvs preserved.
