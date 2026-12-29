import { getPublicFertilizerCatalog } from './fertilizers/fertilizer-catalog.js';
import { getCoverageMatrix, getGuidelineById } from './guidelines/guideline-registry.js';
import { runAgronomicCalculation } from './engine/calculation-engine.js';

export function getAgronomyCoverage() {
  return {
    coverage: getCoverageMatrix(),
  };
}

export function getFertilizerCatalog() {
  return {
    fertilizers: getPublicFertilizerCatalog(),
  };
}

export function getPublicGuideline(id) {
  const g = getGuidelineById(id);
  if (!g) return null;
  return {
    id: g.id,
    version: g.version,
    status: g.status,
    reviewStatus: g.reviewStatus,
    crop: g.crop,
    state: g.state,
    seasons: g.seasons,
    methodology: g.methodology,
    nutrientBasis: g.nutrientBasis,
    sourceReferences: g.sourceReferences,
  };
}

export function validateAgronomyContext(farmingContext) {
  const result = runAgronomicCalculation(farmingContext);
  return {
    status: result.status,
    actionable: result.actionable,
    guideline: result.guideline,
    warnings: result.warnings,
    soilInterpretation: result.soilInterpretation,
  };
}

export function calculateAgronomyRecommendations({ farmingContext, bagWeightKg }) {
  return runAgronomicCalculation(farmingContext, { bagWeightKg });
}
