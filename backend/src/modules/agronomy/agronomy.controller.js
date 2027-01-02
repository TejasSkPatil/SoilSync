import { asyncHandler, sendSuccess } from '../../shared/index.js';
import {
  getAgronomyCoverage,
  getFertilizerCatalog,
  validateAgronomyContext,
} from './agronomy.service.js';

export const coverageController = asyncHandler(async (_req, res) => {
  return sendSuccess(res, getAgronomyCoverage());
});

export const fertilizersController = asyncHandler(async (_req, res) => {
  return sendSuccess(res, getFertilizerCatalog());
});

export const validateAgronomyController = asyncHandler(async (req, res) => {
  const data = validateAgronomyContext(req.body.farmingContext);
  return sendSuccess(res, data);
});


