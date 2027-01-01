# What survives extraction

Read alongside the [fixture matrix](regression-test-matrix.md) and [workflow](../architecture/current-ai-workflow.md). This characterizes the mapper and reviewer, without measuring OCR accuracy.

## Chemical inventory

Backend B = backend/src/modules/soil-report/soil-report.constants.js SOIL_PARAMETER_DICTIONARY. UI = frontend/src/app/core/config/soil-parameters.config.ts. Each present B key is itself accepted. Aliases below reproduce the dictionary. Blank support is shown as —. UI units list default first, and applySampleToParameters can append an unexpected extracted unit. ML names mean optional Pydantic inputs only. **No row currently drives a validated live agronomy calculation.** The last column identifies possible downstream consumers, never an automatic conversion.

|B key|Display and symbol|Additional lookup vocabulary including symbol aliases|UI units|ML / potential engine input|
|---|---|---|---|---|
|ph|Soil pH|ph, soil ph, ph value, reaction (ph), सामू|pH|ph / —|
|electrical_conductivity|Electrical Conductivity (EC)|ec, e.c., e.c, electrical conductivity, conductivity, विद्युत वाहकता|dS/m|— / —|
|organic_carbon|Organic Carbon (OC)|oc, o.c., o.c, organic carbon, सेंद्रिय कर्ब, जैविक कार्बन|%, kg/ha|— / —|
|organic_matter|Organic Matter (OM)|om, organic matter|—|— / —|
|nitrogen|Nitrogen (Available N)|n, nitrogen, available nitrogen, available n, av. n, av n, नत्र, नाइट्रोजन|kg/ha, kg/acre, ppm, mg/kg|nitrogen_kg_ha / N requirement|
|phosphorus|Phosphorus (Available P)|p, phosphorus, available phosphorus, available p, av. p, p2o5, स्फुरद, फॉस्फोरस|kg/ha, kg/acre, ppm, mg/kg|phosphorus_kg_ha / P₂O₅ requirement|
|potassium|Potassium (Available K)|k, potassium, available potassium, available k, av. k, k2o, पालाश, पोटाश|kg/ha, kg/acre, ppm, mg/kg|potassium_kg_ha / K₂O requirement|
|calcium|Calcium (Ca)|ca, calcium, exchangeable calcium|—|— / —|
|magnesium|Magnesium (Mg)|mg, magnesium, exchangeable magnesium|—|— / —|
|sulphur|Sulphur (S)|s, sulphur, sulfur, available sulphur, available sulfur|ppm, mg/kg, kg/ha|— / —|
|zinc|Zinc (Zn)|zn, zinc, available zinc|ppm, mg/kg|— / —|
|iron|Iron (Fe)|fe, iron, available iron|ppm, mg/kg|— / —|
|copper|Copper (Cu)|cu, copper, available copper|ppm, mg/kg|— / —|
|manganese|Manganese (Mn)|mn, manganese, available manganese|ppm, mg/kg|— / —|
|boron|Boron (B)|b, boron, available boron|ppm, mg/kg|— / —|
|molybdenum|Molybdenum (Mo)|mo, molybdenum|—|— / —|
|—|Sodium (Na)|—|—|— / —|
|—|Chloride (Cl⁻)|—|—|— / —|
|—|Calcium carbonate (CaCO₃)|—|—|— / —|
|—|Cation exchange capacity (CEC)|—|—|— / —|

Additional B fields are soil_texture and soil_type (text, absent from numeric editor) and soil_moisture (UI %, ML soil_moisture). ML also accepts soil_texture. B has 19 definitions versus 13 UI fields. There is no automatic soil-reading-to-nutrient-requirement mapping.

### Rules applying to the table

- All recognized numeric rows require finite nonnegative numbers when populated. pH caps at 14, OC, OM and moisture at 100. Literal % adds a 0–100 check. OC lacks the equivalent configured UI maximum. Non-pH zero triggers a warning. Missing rows for pH, N, P, K and OC enter missingParameters. Explicit null marks the row missing but counts as seen. Other absent keys trigger no core warning. Unrecognized keys can survive as lowercased text with underscores, without numeric bounds or a field.
- normalizeUnit recognizes kg/ha, kg/acre, ppm, mg/kg, %, dS/m, mS/cm, µS/cm, cmol(+)/kg and pH globally. Examples include kg per hectare, percent, us/cm, meq/100g and unitless. It normalizes spelling only. No per-key compatibility check, scaling or inference of sampling depth. Missing pH unit becomes pH. Missing units on other populated numeric rows and unknown units warn. Review can mark missing-unit rows verified despite a warning. validateMeasurementValue checks the supplied key before review returns its canonical form, so aliases can miss bounds. Canonicalize before validating.
- Lookup tries provider key before label, matching lowercase trimmed entries or parenthesized aliases. English coverage is broader than Hindi and Marathi. Examples missing as exact aliases include P₂O₅, K₂O, पीएच, जस्ता and लोह. Have native reviewers approve terminology, including total vs available forms. Avoid matching “Total N (N)” as available nitrogen. Regional labels in fixtures test lookup only.

## Loss by boundary

|Evidence|Current path|Risk and desired behavior|
|---|---|---|
|Sample, page and parameter|Zod defaults omitted sampleIndex to 1. Mapper keeps label, index, sourcePage, ordered rows and per-sample duplicate warnings. Angular finds first index and first key.|Repeated indices collide. No stable row ID, table, bounding box, excerpt or confidence. Preserve candidate IDs and coordinates per page, record uncertainty without inventing scores.|
|Original value and unit|numericValue wins over rawValue. Raw text retained or synthesized. Number accepts decimals and scientific notation. Editor substitutes default for missing unit and records it as original. Nonnumeric text becomes null.|Whitespace may coerce to zero. Preserve original string and explicit absence, require confirmation of any proposed unit.|
|Basis, method and role|P2O5 and K2O map to P and K keys, basis is optional. OC and OM are distinct. measurementType defaults to measured. Testing method is metadata.|Reference, dose, product and total rows can win over measurements. Reject unclassified roles for calculation. Keep analyte, fraction, basis and method distinct.|
|Qualifier and lab status|Mapper and state retain qualifier and laboratoryStatus. A numeric limit with < can appear as an ordinary number. ND and trace alone fail numeric validation.|Do not substitute zero or use limits as exact amounts. Display qualifier alongside raw value. Preserve status as a lab assertion.|
|Correction and restore|VerifyReportComponent copies rows, onValueChange clears warnings, restoreOriginal resets value/unit and status but leaves source and cleared warnings. Switching sample rebuilds from extraction.|Unsaved changes disappear. Keep original immutable, save drafts by row and restore provenance as well as value.|
|Review and context|toValidationPayload carries only five fields. The separate QuestionnaireApiService.buildSoilContext reads local state, keeping sample index, basis, qualifier, lab status and verification status. It omits role, raw text, page, original units and change history.|Review response is not the source for context. Persist a versioned verified record and bind later requests to it. No evidence lineage can be reconstructed from the snapshot alone.|

The Gemini prompt requests separation of tables, measures, ranges and recommendations. There is no deterministic layout parser or cross-page reconciliation. Different layouts, multiple tables, rotations, poor scans and handwriting depend on the provider. Preview rotation does not change bytes. Ambiguity can be flagged, but no page-quality assessment exists. An unsupported marker produces 422, while other unexpected documentType strings pass the nonempty check. Malformed JSON and schema-invalid objects fail at different boundaries. Require enumerated document types, bounded rows and explicit review for ambiguous evidence. See the [registry proposal](../architecture/proposed-hybrid-ai-architecture.md).
