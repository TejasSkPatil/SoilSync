# Evidence-Based Extraction

In Phase 12.4, NVIDIA Nemotron never generates or overwrites numeric soil measurements directly. Instead:

1. **OCR Grounding**: `ocr-service/` extracts text blocks, table rows/columns, and top-left `[0, 1]` bounding boxes.
2. **Compact ID Indexing**: `document-context.service.js` assigns short deterministic IDs (`c1`, `c2`, `h1`, ...) and retains a local `cellMap` mapping each short ID back to the original OCR cell, page number, text, and bounding box.
3. **Cell-Reference Selection**: NVIDIA returns `labelCellId`, `valueCellId`, `unitCellId`, `basisCellId`, `statusCellId`, and optional `valueTextSpan`/`unitTextSpan`.
4. **Deterministic Verification (`evidence-validation.service.js`)**:
   - Rejects any fabricated or unknown `cellId` with `INVALID_SOURCE_REFERENCE` (`422`).
   - Resolves raw values and units directly from the local `cellMap`.
   - Preserves exact `0` (`Zinc = 0`), `<` / `>` qualifiers (`Iron = <0.5`), `ND` / `trace`, and `null` for missing values/units.
   - Excludes reference ranges (`6.5-7.5`) and fertilizer recommendations (`DAP = 50 kg/ha`) from soil nutrient readings.
   - Separates multiple samples cleanly without cross-sample contamination.
   - Attaches `sourceEvidenceSchema`-validated evidence (`evidenceId`, `cellId`, `role`, `pageNumber`, `originalText`, `boundingBox`, `ocrConfidence`) for downstream verification.
