import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  calculateAgronomyController,
  coverageController,
  fertilizersController,
  guidelineController,
  validateAgronomyController,
} from './agronomy.controller.js';
import { agronomyContextSchema } from './agronomy.validation.js';

const router = Router();

router.get('/coverage', coverageController);
router.get('/fertilizers', fertilizersController);
router.get('/guidelines/:id', guidelineController);
router.post('/validate', validateRequest(agronomyContextSchema), validateAgronomyController);
router.post('/calculate', validateRequest(agronomyContextSchema), calculateAgronomyController);

export default router;
