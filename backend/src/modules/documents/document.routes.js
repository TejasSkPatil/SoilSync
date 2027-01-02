import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  attachOwnership,
  requireCsrfProtection,
} from '../ownership/ownership.middleware.js';
import { analysisPdfSchema } from '../reports/report.validation.js';
import { generateAnalysisPdfController } from './document.controller.js';

const router = Router();

router.post(
  '/analysis-pdf',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: true }),
  validateRequest(analysisPdfSchema),
  generateAnalysisPdfController
);

export default router;
