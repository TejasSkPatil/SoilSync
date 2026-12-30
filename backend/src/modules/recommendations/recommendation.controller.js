import { envConfig } from '../../config/index.js';
import { checkMlServiceHealth } from '../../integrations/ml/ml.service.js';
import { HTTP_STATUS, asyncHandler, sendSuccess } from '../../shared/index.js';
import { getAgronomyCoverage, validateAgronomyContext } from '../agronomy/agronomy.service.js';
import { storeTrustedAnalysisHandle } from '../reports/services/analysis-handle.service.js';
import { generateUnifiedRecommendation } from './recommendation-orchestrator.js';

export const generateRecommendationController = asyncHandler(async (req, res) => {
  const abortController = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  };
  res.on('close', onClose);

  try {
    const result = await generateUnifiedRecommendation(req.body.farmingContext, {
      bagWeightKg: req.body.bagWeightKg ?? null,
      signal: abortController.signal,
      requestId: res.locals.requestId,
    });

    let analysisId = null;
    if (req.owner?.ownerId) {
      const handle = await storeTrustedAnalysisHandle({
        ownerId: req.owner.ownerId,
        recommendation: result,
      });
      analysisId = handle.analysisId;
    }

    return sendSuccess(
      res,
      analysisId ? { ...result, analysisId } : result,
      {
        statusCode: HTTP_STATUS.OK,
        meta: { schemaVersion: '1.0' },
      }
    );
  } finally {
    res.off('close', onClose);
  }
});

export const validateRecommendationController = asyncHandler(async (req, res) => {
  const data = validateAgronomyContext(req.body.farmingContext);
  return sendSuccess(res, data);
});

export const coverageRecommendationController = asyncHandler(async (_req, res) => {
  return sendSuccess(res, getAgronomyCoverage());
});

export const capabilitiesRecommendationController = asyncHandler(async (_req, res) => {
  const mlHealth = envConfig.enableMlAssistance
    ? await checkMlServiceHealth(1500)
    : { reachable: false, modelAvailable: false };

  return sendSuccess(res, {
    agronomicCalculationAvailable: true,
    mlServiceReachable: mlHealth.reachable,
    mlModelAvailable: mlHealth.modelAvailable,
    aiExplanationsConfigured: envConfig.enableAiExplanations && envConfig.hasGeminiKey,
    weatherAssistanceEnabled: envConfig.enableWeatherAssistance,
  });
});
