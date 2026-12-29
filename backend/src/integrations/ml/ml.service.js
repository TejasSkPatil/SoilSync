import { envConfig, logger } from '../../config/index.js';

export async function checkMlServiceHealth(timeoutMs = 3000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${envConfig.mlServiceUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return {
        status: 'unhealthy',
        reachable: false,
        httpStatus: response.status,
        modelAvailable: false,
        message: `ML service returned HTTP ${response.status}`,
      };
    }

    const data = await response.json();
    return {
      status: data.status || 'ok',
      reachable: true,
      modelAvailable: Boolean(data.model_available),
      modelStatus: data.model_status || (data.model_available ? 'loaded' : 'not_trained'),
      service: data.service || 'soilsync-ml',
    };
  } catch (error) {
    const isTimeout = error?.name === 'AbortError';
    logger.warn('ML service health check failed', {
      reason: isTimeout ? 'timeout' : error.message,
    });
    return {
      status: 'unreachable',
      reachable: false,
      modelAvailable: false,
      message: isTimeout ? 'ML service health check timed out' : 'ML service is unreachable',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestMlPrediction(
  featurePayload,
  { timeoutMs = envConfig.mlRequestTimeoutMs, externalSignal } = {}
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeout);
      return {
        predictionStatus: 'model_unavailable',
        modelVersion: null,
        predictedCategory: null,
        candidates: [],
        warnings: ['ML prediction request cancelled.'],
      };
    }
    externalSignal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    const response = await fetch(`${envConfig.mlServiceUrl}/predict`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(featurePayload),
    });

    if (!response.ok) {
      return {
        predictionStatus: 'model_unavailable',
        modelVersion: null,
        predictedCategory: null,
        candidates: [],
        warnings: [`ML service returned HTTP ${response.status}`],
      };
    }

    const data = await response.json();
    return {
      predictionStatus: data.prediction_status || 'model_unavailable',
      modelVersion: data.model_version ?? null,
      predictedCategory: data.predicted_category ?? null,
      candidates: Array.isArray(data.candidates) ? data.candidates : [],
      probabilityType: data.probability_type || 'none',
      warnings: Array.isArray(data.warnings) ? data.warnings : [],
    };
  } catch (error) {
    const isTimeout = error?.name === 'AbortError';
    logger.warn('ML prediction request failed; falling back to agronomy only', {
      reason: isTimeout ? 'timeout' : error.message,
    });
    return {
      predictionStatus: 'model_unavailable',
      modelVersion: null,
      predictedCategory: null,
      candidates: [],
      warnings: [isTimeout ? 'ML prediction request timed out.' : 'ML service is unavailable.'],
    };
  } finally {
    clearTimeout(timeout);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onAbort);
    }
  }
}
