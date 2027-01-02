# AI Provider Responsibilities (Phase 12.4)

| Layer | Component | Responsibility | Prohibited Actions |
| --- | --- | --- | --- |
| **Open-Source OCR** | `ocr-service/` (`PaddleOCR`, `pdfplumber`, `pypdfium2`) | Text recognition, table clustering, top-left `[0, 1]` bounding boxes | Semantic soil interpretation, fertilizer logic |
| **Extraction AI** | NVIDIA Nemotron (`nvidia.provider.js`) | Document structure, parameter/value/unit cell selection, sample separation, basis/qualifier recognition | Inventing missing numbers, generating doses, direct DB writes |
| **Backend Logic** | Node.js (`document-privacy`, `document-context`, `evidence-validation`, `soil-report.mapper`) | Upload validation, PII redaction, cell ID verification, registry alias resolution, unit normalization | Unbounded retries, trusting unverified AI values |
| **Downstream AI** | Google Gemini (`gemini.service.js`) | Questionnaire personalization, soil interpretation, recommendation explanation, result chat | Replaced during extraction only when `SOIL_EXTRACTION_PROVIDER=nvidia` |
| **Agronomy Engine** | `agronomy/` | Deterministic fertilizer & nutrient calculations | — |
