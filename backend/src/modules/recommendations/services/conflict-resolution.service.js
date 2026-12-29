import { getFertilizerByIdOrKey } from '../../agronomy/fertilizers/fertilizer-catalog.js';

export function resolveMlAndAgronomyConflicts({ mlResult, agronomyResult }) {
  const acceptedCandidates = [];
  const rejectedCandidates = [];

  const agronomyProductIds = new Set(
    (agronomyResult?.fertilizerProducts || []).map((p) => p.productId)
  );

  const mlCandidates = [];
  if (mlResult?.predictedCategory) {
    mlCandidates.push(mlResult.predictedCategory);
  }
  for (const c of mlResult?.candidates || []) {
    if (c?.category && !mlCandidates.includes(c.category)) {
      mlCandidates.push(c.category);
    }
  }

  for (const rawLabel of mlCandidates) {
    const catalogProduct = getFertilizerByIdOrKey(rawLabel);
    if (!catalogProduct) {
      rejectedCandidates.push({
        label: rawLabel,
        reason: 'Unknown or unmapped ML fertilizer category.',
      });
      continue;
    }

    if (!agronomyResult?.actionable) {
      rejectedCandidates.push({
        label: rawLabel,
        productId: catalogProduct.id,
        reason: 'Actionable agricultural guideline is required before using ML product ranking.',
      });
      continue;
    }

    if (!agronomyProductIds.has(catalogProduct.id)) {
      rejectedCandidates.push({
        label: rawLabel,
        productId: catalogProduct.id,
        reason: 'Product conflicts with calculated nutrient balance or is not needed.',
      });
      continue;
    }

    acceptedCandidates.push({
      label: rawLabel,
      productId: catalogProduct.id,
      displayName: catalogProduct.name,
      grade: catalogProduct.grade,
    });
  }

  let selectionSource = 'agronomy_only';
  if (!agronomyResult?.actionable) {
    selectionSource = 'requires_review';
  } else if (acceptedCandidates.length > 0) {
    selectionSource = 'agronomy_with_validated_ml_ranking';
  }

  return {
    selectionSource,
    acceptedCandidates,
    rejectedCandidates,
  };
}
