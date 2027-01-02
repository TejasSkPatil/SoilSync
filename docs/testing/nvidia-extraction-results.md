# NVIDIA Extraction Verification Results (Phase 12.4)

## Mocked Critical Acceptance Test (`backend/tests/integrations/nvidia-extraction.test.js`)

Executed against the synthetic OCR fixture (`backend/tests/fixtures/nvidia/ocr-sample-reports.js`) with mocked `ocrExtractor` and `chatCompleter` (`nvidia/llama-3.1-nemotron-ultra-253b-v1`):

- **Measured Values**:
  - `pH = 7.2`
  - `nitrogen = 245 kg/ha` (`available` basis)
  - `phosphorus = 24 kg/ha` (`P2O5` basis, distinct from elemental `P`)
  - `organic_carbon = 0.72 %`
  - `zinc = 0 mg/kg` (exact numerical zero preserved)
  - `iron = 0.5 mg/kg` with `qualifier = "<"` (`<0.5`)
- **Missing & Excluded Rows**:
  - `potassium` remains in `missingParameters`; `sulphur` and `calcium` remain uninvented.
  - Reference ranges (`6.5-7.5`, `280-560`, etc.) and `Laboratory recommendation: DAP = 50 kg/ha` are excluded from `sampleA.parameters` (routed to `additionalParameters` as `recommended`).
- **Multi-Sample Isolation**: `Sample B` (`Available N = 190 kg/ha`, `pH = 6.5`) stayed strictly isolated in `samples[1]`.
- **Prompt Injection & Hallucination Defense**: Fabricated `cellId` (`c9999`) rejected with `INVALID_SOURCE_REFERENCE`.
- **PII Redaction**: Farmer name, mobile number, and Aadhaar redacted (`redactedPiiCount >= 3`) before context serialization.

## Live NVIDIA verification on 2027-01-01

The opt-in test passed with `nvidia/nemotron-3-ultra-550b-a55b` in 39.77 seconds after the dependency upgrade. It uses synthetic OCR cells and the upload adapter, checks evidence for pH 7.2 and excludes DAP from measured readings.

A separate Chrome upload used `ocr-service/tests/fixtures/01-digital-soil-report.pdf`, the local OCR worker and live NVIDIA. It returned nitrogen 245, phosphorus 18.5, potassium 210, pH 6.8 and organic carbon 0.62 with 15 evidence references. The mobile check reused this response. These examples do not establish accuracy across other lab formats.
