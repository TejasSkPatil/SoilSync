import { ERROR_CODES, HTTP_STATUS, asyncHandler, sendError, sendSuccess } from '../../shared/index.js';
import {
  calculateAgronomyRecommendations,
  getAgronomyCoverage,
  getFertilizerCatalog,
  getPublicGuideline,
  validateAgronomyContext,
} from './agronomy.service.js';

export const coverageController = asyncHandler(async (_req, res) => {
  return sendSuccess(res, getAgronomyCoverage());
});

export const fertilizersController = asyncHandler(async (_req, res) => {
  return sendSuccess(res, getFertilizerCatalog());
});

export const guidelineController = asyncHandler(async (req, res) => {
  const guideline = getPublicGuideline(req.params.id);
  if (!guideline) {
    return sendError(res, {
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
      message: `Guideline "${req.params.id}" not found.`,
    });
  }
  return sendSuccess(res, guideline);
});

export const validateAgronomyController = asyncHandler(async (req, res) => {
  const data = validateAgronomyContext(req.body.farmingContext);
  return sendSuccess(res, data);
});

export const calculateAgronomyController = asyncHandler(async (req, res) => {
  const result = calculateAgronomyRecommendations({
    farmingContext: req.body.farmingContext,
    bagWeightKg: req.body.bagWeightKg ?? null,
  });
  return sendSuccess(res, result, { meta: result.meta });
});
