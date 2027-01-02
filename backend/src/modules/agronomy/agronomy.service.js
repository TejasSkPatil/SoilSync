import { getPublicFertilizerCatalog } from './fertilizers/fertilizer-catalog.js';

export function getAgronomyCoverage() {
  return { provider: 'gemini', coverage: [] };
}

export function getFertilizerCatalog() {
  return { fertilizers: getPublicFertilizerCatalog() };
}

export function validateAgronomyContext(farmingContext) {
  return {
    status: 'ready',
    provider: 'gemini',
    measurementCount: farmingContext.soil.verifiedParameters.length,
  };
}
