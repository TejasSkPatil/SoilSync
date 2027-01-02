import { AppError, ERROR_CODES, HTTP_STATUS } from '../../../shared/index.js';

export function validateRecommendationOutput({
  verifiedSnapshot,
  agronomyPlan,
  explanation,
}) {
  if (!verifiedSnapshot || !verifiedSnapshot.snapshotHash) {
    throw new AppError(
      'A verified soil input snapshot is required.',
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
    );
  }

  const approvedIds = new Set((agronomyPlan?.fertilizers || []).map((f) => f.productId));
  const warnings = [...(agronomyPlan?.warnings || [])];

  for (const fert of agronomyPlan?.fertilizers || []) {
    if (
      !Number.isFinite(fert.kgPerHectare) ||
      fert.kgPerHectare < 0 ||
      !Number.isFinite(fert.totalFieldKg) ||
      fert.totalFieldKg < 0
    ) {
      throw new AppError(
        `Invalid negative or non-finite fertilizer quantity for ${fert.productId}.`,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        ERROR_CODES.INVALID_MEASUREMENT,
      );
    }
  }

  if (explanation?.productExplanations) {
    for (const item of explanation.productExplanations) {
      if (!approvedIds.has(item.productId)) {
        throw new AppError(
          `Unauthorized fertilizer product referenced by explanation: ${item.productId}`,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ERROR_CODES.VALIDATION_ERROR,
        );
      }
      const combinedText = `${item.reason || ''} ${item.benefit || ''} ${(item.precautions || []).join(' ')}`;
      if (/\b\d+(?:\.\d+)?\s*(?:kg\/ha|kg\/acre|kg|bags?)\b/i.test(combinedText)) {
        throw new AppError(
          'AI explanation attempted to introduce an unauthorized fertilizer quantity.',
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ERROR_CODES.VALIDATION_ERROR,
        );
      }
    }
  }

  return {
    valid: true,
    warnings,
  };
}
