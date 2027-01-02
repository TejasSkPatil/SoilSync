import { generateHandlers } from '../recommendations/recommendation.routes.js';
import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  coverageController,
  fertilizersController,
  validateAgronomyController,
} from './agronomy.controller.js';
import { agronomyContextSchema } from './agronomy.validation.js';

const router = Router();

router.get('/coverage', coverageController);
router.get('/fertilizers', fertilizersController);
router.post('/validate', validateRequest(agronomyContextSchema), validateAgronomyController);
router.post('/calculate', ...generateHandlers);

export default router;
