import {
  KG_TO_TONNE,
  QUINTAL_TO_KG,
  TONNE_TO_KG,
  convertArea as sharedConvertArea,
} from '../../../shared/units/unit-converter.js';

export function convertArea(value, unit) {
  return sharedConvertArea(value, unit);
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
