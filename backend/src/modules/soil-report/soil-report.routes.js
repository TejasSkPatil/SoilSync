import { Router } from 'express';
import { extractionLimiter } from '../../middleware/rate-limiter.js';
import { uploadSingleReport } from '../../middleware/upload.js';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  extractionProviderController,
  extractReportController,
  soilRegistryController,
  validateReportController,
} from './soil-report.controller.js';
import { validateReportPayloadSchema } from './soil-report.validation.js';

const router = Router();

router.get('/provider', extractionProviderController);
router.get('/registry', soilRegistryController);

router.post(
  '/extract',
  extractionLimiter,
  uploadSingleReport('report'),
  extractReportController
);

router.post(
  '/validate',
  validateRequest(validateReportPayloadSchema),
  validateReportController
);

export default router;
