# Rollback & Recovery Guide (Phase 12.8)

## Provider & Feature Rollback (Zero-Downtime)

- **Disable NVIDIA / OCR Extraction**: Set `SOIL_EXTRACTION_PROVIDER=gemini` and `OCR_ENABLED=false` and restart `backend`.
- **Disable AI Explanations**: Set `ENABLE_AI_EXPLANATIONS=false` (questionnaire and agronomy calculations fall back deterministically).
- **Disable ML Assistance**: Set `ENABLE_ML_ASSISTANCE=false` (deterministic agronomy balancing continues unaffected).
- **Manual Entry Fallback**: Farmers can always bypass extraction via `/manual-entry` and `/verify`.

## Secret Rotation & Database Recovery

1. Rotate `GEMINI_API_KEY`, `NVIDIA_API_KEY`, or `MONGODB_URI` in environment secrets and restart `backend`.
2. Restore MongoDB collections from pre-release `mongodump` / Atlas snapshot before reverting application version tags.
