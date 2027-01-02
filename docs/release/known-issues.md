# Known Issues & Release Blockers (RC1)

1. **[P1 / Scientific]** Regional quantitative crop dosage rules (`pending_review`) and `SSP`/`AS` catalog entries lack agronomist sign-off; unsupported crops safely withhold fertilizer quantities.
2. **[P2 / ML]** `ml-model/models/` contains no trained production artifact (`model_status="not_trained"`).
3. **[P2 / PDF]** Devanagari PDF glyph rendering requires bundling `NotoSansDevanagari-Regular.ttf` (SIL OFL) in `backend/assets/fonts/`.
4. **[P2 / Security Audit]** `npm --prefix backend audit --audit-level=high` reports 6 advisories (`zod`, `mongoose`/`mongodb`, `vitest`) requiring major-version upgrades.
5. **[P2 / Browser E2E]** Live Playwright desktop/mobile E2E walkthrough across `320px`–`1440px` viewports was not executed in this turn.
6. **[P3 / Whitespace]** Pre-existing trailing whitespace / EOF blank lines in `docs/academic/*.md` and `backend/src/modules/agronomy/agronomy.controller.js`.
