# NVIDIA Extraction Architecture (Phase 12.4)

SoilSync integrates NVIDIA Nemotron (`nvidia/llama-3.1-nemotron-ultra-253b-v1` via `https://integrate.api.nvidia.com/v1/chat/completions`) as an evidence-based soil report extraction provider alongside the existing Gemini provider (`SOIL_EXTRACTION_PROVIDER=gemini` by default).

## Architecture Overview

```mermaid
flowchart LR
    Upload["Farmer Upload<br/>(PDF / JPEG / PNG)"] --> Validate["validateUploadedReportFile()<br/>(Node.js)"]
    Validate --> OCR["ocr-service (FastAPI)<br/>PaddleOCR + pdfplumber"]
    OCR --> Privacy["document-privacy.service.js<br/>PII Redaction"]
    Privacy --> Context["document-context.service.js<br/>Compact Tables + Short IDs"]
    Context --> Nvidia["nvidia.client.js<br/>NVIDIA Chat Completions"]
    Nvidia --> Adapter["nvidia-extraction.adapter.js<br/>Schema + Chunk Merge"]
    Adapter --> Evidence["evidence-validation.service.js<br/>Local Cell & Value Resolution"]
    Evidence --> Mapper["soil-report.mapper.js<br/>Registry + Unit Normalization"]
    Mapper --> UI["Angular Verification Page"]
```

## Extraction Sequence

```mermaid
sequenceDiagram
    participant U as Farmer (Angular)
    participant B as Node.js Backend
    participant O as ocr-service (8001)
    participant N as NVIDIA Hosted API

    U->>B: POST /api/soil-reports/extract (consent=true, consentProvider=nvidia)
    B->>B: validateUploadedReportFile()
    B->>O: POST /api/v1/documents/extract
    O-->>B: OcrDocumentResponse (textBlocks, tables, normalized bboxes)
    B->>B: redactPiiText() & prepareOcrDocumentContext()
    B->>N: POST /v1/chat/completions (compact cell IDs, temperature=0, json_object)
    N-->>B: Structured cell references (labelCellId, valueCellId, unitCellId)
    B->>B: verifyAndBuildExtractionCandidate() + mapExtractionResult()
    B-->>U: Unified ExtractionResponse with sourceEvidence
```
