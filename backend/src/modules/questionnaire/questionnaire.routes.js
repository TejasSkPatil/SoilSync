import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  completeQuestionnaireController,
  nextQuestionnaireController,
  optionsQuestionnaireController,
  startQuestionnaireController,
  validateQuestionnaireController,
} from './questionnaire.controller.js';
import { questionnaireRequestSchema } from './questionnaire.validation.js';

const router = Router();

router.get('/options', optionsQuestionnaireController);
router.post('/start', validateRequest(questionnaireRequestSchema), startQuestionnaireController);
router.post('/next', validateRequest(questionnaireRequestSchema), nextQuestionnaireController);
router.post('/validate', validateRequest(questionnaireRequestSchema), validateQuestionnaireController);
router.post('/complete', validateRequest(questionnaireRequestSchema), completeQuestionnaireController);

export default router;
