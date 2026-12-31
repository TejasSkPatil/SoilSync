import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import { chatRequestSchema } from './services/result-chat.service.js';
import { chatLimiter } from '../../middleware/rate-limiter.js';
import { attachOwnership, requireCsrfProtection } from '../ownership/ownership.middleware.js';
import { agronomyContextSchema } from '../agronomy/agronomy.validation.js';
import {
  resultChatController,
  capabilitiesRecommendationController,
  coverageRecommendationController,
  generateRecommendationController,
  validateRecommendationController,
} from './recommendation.controller.js';

const router = Router();

router.post('/chat', chatLimiter, requireCsrfProtection, validateRequest(chatRequestSchema),
  attachOwnership({ required: true }), resultChatController);

router.get('/coverage', coverageRecommendationController);
router.get('/capabilities', capabilitiesRecommendationController);
router.post('/validate', validateRequest(agronomyContextSchema), validateRecommendationController);
export const generateHandlers = [
  chatLimiter,
  attachOwnership({ createIfMissing: true, required: false }),
  validateRequest(agronomyContextSchema),
  generateRecommendationController,
];
router.post('/generate', ...generateHandlers);

export default router;
