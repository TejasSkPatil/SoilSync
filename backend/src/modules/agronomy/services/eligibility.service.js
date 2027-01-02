import { FERTILIZER_PRODUCTS } from '../fertilizers/fertilizer-catalog.js';

export function evaluateProductEligibility({
  cropType,
  remainingNutrientsKgHa = {},
  irrigationMethod = null,
  missingNutrients = [],
  incompatibleBases = [],
  fertilizerCatalog = FERTILIZER_PRODUCTS,
}) {
  const eligibleProducts = [];
  const excludedProducts = [];
  const missingSet = new Set(missingNutrients);
  const incompatibleSet = new Set(incompatibleBases);

  if (!cropType) {
    for (const product of fertilizerCatalog) {
      excludedProducts.push({
        productId: product.id,
        reasonCode: 'UNSUPPORTED_CROP_CONTEXT',
      });
    }
    return { eligibleProducts, excludedProducts };
  }

  for (const product of fertilizerCatalog) {
    if (product.reviewStatus !== 'approved') {
      excludedProducts.push({
        productId: product.id,
        reasonCode: 'PENDING_PRODUCT_REVIEW',
      });
      continue;
    }

    const suppliesN = (product.compositionPercent?.N || 0) > 0;
    const suppliesP = (product.compositionPercent?.P2O5 || 0) > 0;
    const suppliesK = (product.compositionPercent?.K2O || 0) > 0;

    if (suppliesP && incompatibleSet.has('phosphorus')) {
      excludedProducts.push({
        productId: product.id,
        reasonCode: 'INCOMPATIBLE_CHEMICAL_BASIS',
      });
      continue;
    }

    if (
      (suppliesN && missingSet.has('nitrogen') && !(remainingNutrientsKgHa.N > 0)) ||
      (suppliesP && missingSet.has('phosphorus') && !(remainingNutrientsKgHa.P2O5 > 0)) ||
      (suppliesK && missingSet.has('potassium') && !(remainingNutrientsKgHa.K2O > 0))
    ) {
      excludedProducts.push({
        productId: product.id,
        reasonCode: 'MISSING_SOIL_MEASUREMENT',
      });
      continue;
    }

    const needed =
      (suppliesN && (remainingNutrientsKgHa.N || 0) > 0) ||
      (suppliesP && (remainingNutrientsKgHa.P2O5 || 0) > 0) ||
      (suppliesK && (remainingNutrientsKgHa.K2O || 0) > 0);

    if (!needed) {
      excludedProducts.push({
        productId: product.id,
        reasonCode: 'NUTRIENT_NOT_REQUIRED',
      });
      continue;
    }

    if (
      product.formulation === 'water_soluble' &&
      irrigationMethod &&
      !['drip', 'sprinkler', 'fertigation'].includes(String(irrigationMethod).toLowerCase())
    ) {
      excludedProducts.push({
        productId: product.id,
        reasonCode: 'INCOMPATIBLE_IRRIGATION_METHOD',
      });
      continue;
    }

    eligibleProducts.push(product);
  }

  return { eligibleProducts, excludedProducts };
}
