import {
  ACRE_TO_HECTARE,
  HECTARE_TO_ACRE,
  KG_TO_TONNE,
  QUINTAL_TO_KG,
  TONNE_TO_KG,
} from '../questionnaire.constants.js';

export function convertArea(value, unit) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      originalValue: value ?? null,
      originalUnit: unit ?? null,
      areaHectares: null,
      areaAcres: null,
      conversionStatus: 'unresolved',
    };
  }

  const num = Number(value);
  const normalizedUnit = (unit || '').toLowerCase();

  if (normalizedUnit === 'acre' || normalizedUnit === 'acres') {
    return {
      originalValue: num,
      originalUnit: 'acre',
      areaHectares: num * ACRE_TO_HECTARE,
      areaAcres: num,
      conversionStatus: 'converted',
    };
  }

  if (normalizedUnit === 'hectare' || normalizedUnit === 'hectares' || normalizedUnit === 'ha') {
    return {
      originalValue: num,
      originalUnit: 'hectare',
      areaHectares: num,
      areaAcres: num * HECTARE_TO_ACRE,
      conversionStatus: 'converted',
    };
  }

  return {
    originalValue: num,
    originalUnit: unit ?? null,
    areaHectares: null,
    areaAcres: null,
    conversionStatus: 'unsupported_unit',
  };
}

export function normalizeFertilizerQuantity(entry) {
  const qty = entry?.quantity;
  const unit = (entry?.unit || '').toLowerCase();

  if (qty === null || qty === undefined || Number.isNaN(Number(qty))) {
    return {
      normalizedKg: null,
      conversionStatus: 'unresolved',
    };
  }

  const num = Number(qty);

  if (unit === 'kg') {
    return { normalizedKg: num, conversionStatus: 'converted' };
  }
  if (unit === 'tonnes' || unit === 'tonne') {
    return { normalizedKg: num * TONNE_TO_KG, conversionStatus: 'converted' };
  }
  if (unit === 'quintal' || unit === 'quintals') {
    return { normalizedKg: num * QUINTAL_TO_KG, conversionStatus: 'converted' };
  }
  if (unit === 'bags') {
    const bagWeight = Number(entry?.bagWeightKg);
    if (!Number.isNaN(bagWeight) && bagWeight > 0) {
      return { normalizedKg: num * bagWeight, conversionStatus: 'converted' };
    }
    return { normalizedKg: null, conversionStatus: 'bag_weight_unknown' };
  }

  // Rate-based (kg/acre, kg/hectare) or local units (tractor_loads, carts)
  return {
    normalizedKg: null,
    conversionStatus: 'preserved_original_unit',
  };
}

export function normalizeWeightToTonnes(kgValue) {
  if (kgValue === null || kgValue === undefined) return null;
  return kgValue * KG_TO_TONNE;
}
