# Missing Development & Phase 17.3 Prerequisites

- **Missing / Incomplete Capabilities**:
  1. **Phase 15 ML Training**: No trained model artifact in `ml-model/models/`; service returns `model_status="not_trained"`.
  2. **Devanagari PDF Font Asset**: `NotoSansDevanagari-Regular.ttf` (SIL OFL) not yet bundled in `backend/assets/fonts/`.
  3. **Agronomist Sign-Off**: Real-world Maharashtra crop rules (`pending_review`) and `SSP`/`AS` catalog entries require expert sign-off.
- **Phase 17.3 Verification Checklist**:
  1. Run full CI suite against `release/soilsync-integration`.
  2. Run live Playwright browser walkthrough across desktop (`1440x900`) and mobile (`360x800`, `390x844`) in `en`, `hi`, and `mr`.
  3. Obtain user authorization before merging `release/soilsync-integration` into `main` via PR.
