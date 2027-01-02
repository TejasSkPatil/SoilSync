# Adding Chemical Parameters

SoilSync uses `contracts/soil-parameters.json` as the single source of truth for both Node.js backend validation and Angular dynamic verification forms.

## Example: Adding a New Parameter

Add an entry to `contracts/soil-parameters.json`:

```json
{
  "key": "cobalt",
  "displayName": "Cobalt",
  "symbol": "Co",
  "category": "micronutrient",
  "displayOrder": 24,
  "isCore": false,
  "showByDefault": true,
  "isNumeric": true,
  "supportedUnits": ["mg/kg", "ppm"],
  "supportedBases": ["Co"],
  "aliases": ["cobalt", "co", "available cobalt"],
  "helperText": "Trace micronutrient measured in mg/kg or ppm.",
  "min": 0,
  "max": 100
}
```

No Angular HTML form changes are required: `SOIL_PARAMETER_DEFINITIONS` in `frontend/src/app/core/config/soil-parameters.config.ts` and `soil-parameter.registry.js` in the backend pick it up automatically.
