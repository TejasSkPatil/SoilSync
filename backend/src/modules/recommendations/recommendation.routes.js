import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import { agronomyContextSchema } from '../agronomy/agronomy.validation.js';
import {
  capabilitiesRecommendationController,
  coverageRecommendationController,
  generateRecommendationController,
  validateRecommendationController,
} from './recommendation.controller.js';

const router = Router();

router.get('/coverage', coverageRecommendationController);
router.get('/capabilities', capabilitiesRecommendationController);
router.post('/validate', validateRequest(agronomyContextSchema), validateRecommendationController);
router.post('/generate', validateRequest(agronomyContextSchema), generateRecommendationController);

export default router;
