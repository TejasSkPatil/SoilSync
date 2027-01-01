# Chemical Mapping Architecture (Phase 12.5)

SoilSync's Phase 12.5 chemical mapping pipeline bridges extracted OCR/AI readings and the farmer verification workflow using a single authoritative registry (`contracts/soil-parameters.json`).

## Pipeline Overview

1. **Authoritative Registry**: `contracts/soil-parameters.json` defines canonical keys, categories (`property`, `primary`, `secondary`, `micronutrient`), display names, symbols, English/Hindi/Marathi aliases, supported units, supported chemical bases (`P`, `P2O5`, `K`, `K2O`, `N`, `OC`, `OM`), and numeric validation bounds.
2. **Backend Mapping (`backend/src/modules/soil-report/services/parameter-mapping.service.js`)**:
   - `mapSampleToVerificationFields(sample)` resolves aliases via `resolveSoilParameterDefinition()`, preserves chemical basis and qualifiers, separates duplicate candidates (`duplicatesByKey`), routes unrecognized/non-measurement rows to `additionalParameters`, and computes `missingParameters`.
   - `GET /api/soil-reports/registry` exposes the registry dictionary over HTTP.
3. **Frontend Dynamic Form (`frontend/src/app/core/config/soil-parameters.config.ts`)**:
   - Imports `contracts/soil-parameters.json` directly so zero chemical metadata is duplicated in Angular.
   - Populates `Soil Properties`, `Primary Nutrients`, `Secondary Nutrients`, `Micronutrients`, and `Additional Laboratory Parameters`.
