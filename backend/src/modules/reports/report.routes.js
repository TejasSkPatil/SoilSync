import { Router } from 'express';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  attachOwnership,
  requireCsrfProtection,
} from '../ownership/ownership.middleware.js';
import { REPORT_ERROR_CODES } from './report.constants.js';
import {
  compareReportsController,
  createReportController,
  deleteReportController,
  downloadReportPdfController,
  getReportByIdController,
  listReportsController,
  previewReportPdfController,
  updateReportMetadataController,
} from './report.controller.js';
import {
  compareReportsSchema,
  createReportSchema,
  listReportsQuerySchema,
  updateReportMetadataSchema,
} from './report.validation.js';

const router = Router();

function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        new AppError(
          'Invalid report query parameters.',
          HTTP_STATUS.BAD_REQUEST,
          REPORT_ERROR_CODES.INVALID_REPORT_FILTER,
          parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
        )
      );
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}

router.post(
  '/',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: true, required: true }),
  validateRequest(createReportSchema),
  createReportController
);

router.get(
  '/',
  attachOwnership({ createIfMissing: false, required: false }),
  validateQuery(listReportsQuerySchema),
  (req, res, next) => {
    // If no session cookie yet, return empty list cleanly without creating a DB session on read
    if (!req.owner) {
      return res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
          reports: [],
          pagination: {
            page: req.validatedQuery.page,
            limit: req.validatedQuery.limit,
            total: 0,
            totalPages: 0,
          },
        },
        meta: { requestId: res.locals.requestId },
      });
    }
    return listReportsController(req, res, next);
  }
);

router.post(
  '/compare',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: true }),
  validateRequest(compareReportsSchema),
  compareReportsController
);

router.get(
  '/:reportId',
  attachOwnership({ createIfMissing: false, required: true }),
  getReportByIdController
);

router.patch(
  '/:reportId',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: true }),
  validateRequest(updateReportMetadataSchema),
  updateReportMetadataController
);

router.delete(
  '/:reportId',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: true }),
  deleteReportController
);

router.get(
  '/:reportId/pdf',
  attachOwnership({ createIfMissing: false, required: true }),
  downloadReportPdfController
);

router.get(
  '/:reportId/pdf/preview',
  attachOwnership({ createIfMissing: false, required: true }),
  previewReportPdfController
);

export default router;
