import { ICAR_SHC_THRESHOLDS } from '../guidelines/guideline-registry.js';
import { convertRatePerAcreToPerHa } from '../../../shared/units/unit-converter.js';

function classifyRange(val, { lowMax, mediumMax }) {
  if (val < lowMax) return 'Low';
  if (val <= mediumMax) return 'Medium';
  return 'High';
}

export function interpretSoilParameters(verifiedParameters = []) {
  const warnings = [];
  const interpretations = [];

  for (const param of verifiedParameters) {
    const val = param.value !== null && param.value !== undefined && param.value !== ''
      ? Number(param.value)
      : null;

    let classification = 'Unknown';
    let source = null;
    let normalizedKgHa = null;

    if (val === null || Number.isNaN(val)) {
      interpretations.push({
        key: param.key,
        value: null,
        unit: param.unit ?? null,
        classification: 'Unknown',
        laboratoryStatus: param.laboratoryStatus ?? null,
        classificationSource: null,
      });
      continue;
    }

    if (param.key === 'ph') {
      if (val < ICAR_SHC_THRESHOLDS.ph.acidicMax) classification = 'Acidic';
      else if (val <= ICAR_SHC_THRESHOLDS.ph.neutralMax) classification = 'Neutral';
      else classification = 'Alkaline';
      source = ICAR_SHC_THRESHOLDS.source;
    } else if (param.key === 'organic_carbon' && param.unit === '%') {
      classification = classifyRange(val, ICAR_SHC_THRESHOLDS.organic_carbon_pct);
      source = ICAR_SHC_THRESHOLDS.source;
    } else if (['nitrogen', 'phosphorus', 'potassium'].includes(param.key)) {
      if (param.unit === 'kg/ha') {
        normalizedKgHa = val;
      } else if (param.unit === 'kg/acre') {
        normalizedKgHa = convertRatePerAcreToPerHa(val);
      } else if (param.unit === 'ppm' || param.unit === 'mg/kg') {
        warnings.push(
          `${param.key} is reported in ${param.unit}; ppm-to-kg/ha conversion requires sampling depth and bulk density.`
        );
        classification = 'Needs Review';
      }

      if (normalizedKgHa !== null) {
        if (param.key === 'nitrogen') {
          classification = classifyRange(normalizedKgHa, ICAR_SHC_THRESHOLDS.nitrogen_kg_ha);
        } else if (param.key === 'phosphorus') {
          classification = classifyRange(normalizedKgHa, ICAR_SHC_THRESHOLDS.phosphorus_p2o5_kg_ha);
        } else if (param.key === 'potassium') {
          classification = classifyRange(normalizedKgHa, ICAR_SHC_THRESHOLDS.potassium_k2o_kg_ha);
        }
        source = ICAR_SHC_THRESHOLDS.source;
      }
    }

    interpretations.push({
      key: param.key,
      value: val,
      unit: param.unit ?? null,
      normalizedKgHa,
      classification,
      laboratoryStatus: param.laboratoryStatus ?? null,
      classificationSource: source,
    });
  }

  return { interpretations, warnings };
}
