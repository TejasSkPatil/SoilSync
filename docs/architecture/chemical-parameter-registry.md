# Shared chemical parameter registry

[contracts/soil-parameters.json](../../contracts/soil-parameters.json) is the single source for backend lookup and Angular display. The Node registry freezes the tree and indexes canonical keys and normalized labels once. soil-report.constants.js re-exports these utilities. frontend/src/app/core/config/soil-parameters.config.ts projects numeric fields in display order. The frontend Docker build copies the same JSON from repository context.

|Group|Canonical keys|
|---|---|
|Core|ph, nitrogen, phosphorus, potassium, organic_carbon|
|Other properties and ions|electrical_conductivity, organic_matter, cation_exchange_capacity, calcium_carbonate, sodium, chloride, soil_moisture|
|Secondary|calcium, magnesium, sulphur|
|Micronutrients|zinc, iron, copper, manganese, boron, molybdenum|
|Text|soil_texture, soil_type|

There are 23 definitions, including 21 numeric fields. The original 13 controls appear by default. Other registered numeric fields appear when present in the selected sample. Text and unknown readings remain available in the response. No new eligibility is asserted. agronomyEligible and mlEligible are false throughout because the live orchestrator has no validated rate engine or trained model. The disconnected ML feature mapper is described in the [audit](reusability-audit.md).

## Lookup

Use getParameterByKey, isSupportedParameter, getParameterSymbol, getParameterDisplayName, getParametersByCategory and getSupportedUnits for metadata. getCoreParameters returns the ordered core set. getMissingParameters reports absent core keys. A present null row carries its own missing status.

resolveParameterByAlias returns matched, ambiguous or unknown with a nullable definition. It uses NFC, case folding, whitespace, underscores and abbreviation dots. Single-letter symbols require an explicit measurement context. No substring or fuzzy lookup. resolveSoilParameterDefinition rejects conflicting recognized keys and labels. Entries such as P₂O₅ and K₂O are explicit aliases. The mapper preserves original notation and stores oxide basis separately from available, total or exchangeable fraction. OC and OM are independent.

## Extending the registry

- For a new parameter add a unique snake_case key, displayName, symbol, category, isNumeric, measurementType, aliases, supportedUnits, supportedBases, requiresUnit, isCore, displayOrder, showByDefault, helperText and eligibility flags. Add coreOrder for a core entry. Use only reviewed bounds. The first supported unit is the manual-entry default. Missing extracted units remain null.
- Add aliases directly to the same entry. Include exact variants when punctuation or subscripts carry meaning. Run the registry collision suite and add a fixture with an ambiguous counterexample. English, Hindi and Marathi coverage is partial. Have native reviewers confirm regional spellings, abbreviations, script digits and total/available terminology before expanding it.
- For a new unit extend backend/src/shared/units/normalize-unit.js and the Angular SoilUnit type. Keep conversions separate. See [validation](measurement-validation.md). Add new model or engine eligibility only after independent compatibility tests.
