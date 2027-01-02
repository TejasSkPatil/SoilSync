import { convertRatePerAcreToPerHa } from '../../../shared/units/unit-converter.js';

const SUPPORTED_ML_CROPS = new Set(['maize', 'wheat', 'rice', 'soybean', 'cotton']);

export function mapFarmingContextToMlFeatures(farmingContext) {
  const crop = farmingContext?.crop?.type?.toLowerCase() ?? null;
  if (!crop || !SUPPORTED_ML_CROPS.has(crop)) {
    return {
      eligible: false,
      status: 'unsupported_crop',
      features: null,
      warnings: [`Crop "${crop || 'unknown'}" is not supported by the ML model.`],
    };
  }

  const params = farmingContext?.soil?.verifiedParameters || [];
  const getParam = (key) => params.find((p) => p.key === key && p.value !== null && p.value !== undefined);

  const warnings = [];
  const mappedNutrients = {};

  for (const key of ['nitrogen', 'phosphorus', 'potassium']) {
    const p = getParam(key);
    if (!p) {
      mappedNutrients[key] = null;
      continue;
    }
    if (p.unit === 'kg/ha') {
      mappedNutrients[key] = Number(p.value);
    } else if (p.unit === 'kg/acre') {
      mappedNutrients[key] = convertRatePerAcreToPerHa(Number(p.value));
    } else {
      warnings.push(`Cannot map ${key} in unit "${p.unit}" to kg/ha for ML input.`);
      return {
        eligible: false,
        status: 'incompatible_units',
        features: null,
        warnings,
      };
    }
  }

  const phParam = getParam('ph');
  const moistureParam = getParam('soil_moisture');

  const missingCore = ['nitrogen', 'phosphorus', 'potassium'].filter(
    (k) => mappedNutrients[k] === null
  );
  if (missingCore.length > 0 || !phParam) {
    return {
      eligible: false,
      status: 'missing_features',
      features: null,
      warnings: [
        `Missing required ML features: ${[
          ...missingCore,
          ...(!phParam ? ['ph'] : []),
        ].join(', ')}.`,
      ],
    };
  }

  return {
    eligible: true,
    status: 'eligible',
    features: {
      crop_type: crop,
      nitrogen_kg_ha: mappedNutrients.nitrogen,
      phosphorus_kg_ha: mappedNutrients.phosphorus,
      potassium_kg_ha: mappedNutrients.potassium,
      ph: Number(phParam.value),
      soil_texture: farmingContext?.soil?.texture ?? null,
      soil_moisture: moistureParam ? Number(moistureParam.value) : null,
    },
    warnings,
  };
}
