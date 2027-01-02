# Phase 12.8 production readiness review

## Local verification on 2027-01-01

- The [test matrix](complete-test-matrix.md) records the upgraded backend suite and separate live NVIDIA run. The frontend production build passed. Compose configuration validation passed with default settings and with both OCR and local DB profiles.
- The configured MongoDB connection answered a read-only ping. Gemini answered a live connectivity request. Production hosting, write access and backups were outside these checks.
- Chrome via Playwright uploaded a synthetic digital report through local OCR and hosted NVIDIA. [Extraction results](nvidia-extraction-results.md) include all five readings.
- At widths of 1440 and 390 pixels, the follow-up walkthrough reused that extraction, checked 15 evidence references, changed nitrogen from 245 to 241 and restored 245, confirmed readings, completed the questionnaire, skipped expected yield, reviewed the form and requested live Gemini proposals. Both PDF downloads had a valid PDF header. Mobile recovered after one Gemini retry. The final runs used rule-based question selection and temporary in-memory guest sessions without Atlas writes.
- The questionnaire now maps skipped expected yield to null, so it passes the recommendation endpoint's numeric validation.

## Public release remains on hold

1. Obtain [agronomist review](../agronomy/crop-coverage.md) before activating the Maharashtra maize and wheat rules or the pending SSP and AS entries.
2. The public recommendation controller calls `generateUnifiedRecommendation`, which uses Gemini for estimated quantities. The separate `generateEvidenceBasedRecommendation` path does not govern these results. Before offering actionable rates, integrate and test the approved calculation path, including unsupported cases.
3. Keep ML predictions disabled until a trained model has been validated. Configure the hosting environment, HTTPS, secrets, database access and backups, then verify the deployed flow with synthetic data.
