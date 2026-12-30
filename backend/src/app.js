import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { createCorsMiddleware, logger } from './config/index.js';
import { apiLimiter, extractionLimiter } from './middleware/rate-limiter.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { uploadSingleReport } from './middleware/upload.js';
import { attachOwnership } from './modules/ownership/ownership.middleware.js';
import healthRoutes from './modules/health/health.routes.js';
import soilReportRoutes from './modules/soil-report/soil-report.routes.js';
import questionnaireRoutes from './modules/questionnaire/questionnaire.routes.js';
import agronomyRoutes from './modules/agronomy/agronomy.routes.js';
import recommendationRoutes from './modules/recommendations/recommendation.routes.js';
import reportRoutes from './modules/reports/report.routes.js';
import documentRoutes from './modules/documents/document.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import ownershipRoutes from './modules/ownership/ownership.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import { generateRecommendationController } from './modules/recommendations/recommendation.controller.js';
import { validateRequest } from './middleware/validate-request.js';
import { agronomyContextSchema } from './modules/agronomy/agronomy.validation.js';
import { extractReportController } from './modules/soil-report/soil-report.controller.js';

const app = express();

// Request ID & Security headers
app.use(requestIdMiddleware);
app.use(helmet());
app.use(createCorsMiddleware());

// Rate limiting & body parsers
app.use('/api', apiLimiter);
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Safe request logging (never logs headers, body, secrets, or report contents)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl}`, {
      requestId: res.locals.requestId,
      status: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
});

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/soil-reports', soilReportRoutes);
app.use('/api/questionnaire', questionnaireRoutes);
app.use('/api/agronomy', agronomyRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ownership', ownershipRoutes);
app.use('/api/dashboard', dashboardRoutes);
// Backward-compatible alias for /api/analyze
app.post(
  '/api/analyze',
  attachOwnership({ createIfMissing: true, required: false }),
  validateRequest(agronomyContextSchema),
  generateRecommendationController
);
// Backward-compatible alias for /api/extract
app.post('/api/extract', extractionLimiter, uploadSingleReport('report'), extractReportController);

// 404 & global error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
