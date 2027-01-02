export const ACRE_TO_HECTARE = 0.40468564224;
export const HECTARE_TO_ACRE = 1 / ACRE_TO_HECTARE;
export const KG_TO_TONNE = 0.001;
export const TONNE_TO_KG = 1000;
export const QUINTAL_TO_KG = 100;

// Chemical mass-equivalent conversion factors
export const P_TO_P2O5_FACTOR = 2.2914;
export const K_TO_K2O_FACTOR = 1.2046;

export function roundTo(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return null;
  }
  const factor = Math.pow(10, decimals);
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function convertArea(value, unit) {
  if (value === null || value === undefined || Number.isNaN(Number(value)) || !Number.isFinite(Number(value))) {
    return {
      originalValue: value ?? null,
      originalUnit: unit ?? null,
      areaHectares: null,
      areaAcres: null,
      conversionStatus: 'unresolved',
    };
  }

  const num = Number(value);
  const normalizedUnit = (unit || '').toLowerCase().trim();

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

export function convertRatePerHaToPerAcre(kgPerHa) {
  if (kgPerHa === null || kgPerHa === undefined || !Number.isFinite(Number(kgPerHa))) {
    return null;
  }
  return Number(kgPerHa) * ACRE_TO_HECTARE;
}

export function convertRatePerAcreToPerHa(kgPerAcre) {
  if (kgPerAcre === null || kgPerAcre === undefined || !Number.isFinite(Number(kgPerAcre))) {
    return null;
  }
  return Number(kgPerAcre) * HECTARE_TO_ACRE;
}

export function convertElementalToOxide(nutrientKey, value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return null;
  }
  const num = Number(value);
  if (nutrientKey === 'P') return num * P_TO_P2O5_FACTOR;
  if (nutrientKey === 'K') return num * K_TO_K2O_FACTOR;
  return num;
}

export function convertOxideToElemental(oxideKey, value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return null;
  }
  const num = Number(value);
  if (oxideKey === 'P2O5') return num / P_TO_P2O5_FACTOR;
  if (oxideKey === 'K2O') return num / K_TO_K2O_FACTOR;
  return num;
}
