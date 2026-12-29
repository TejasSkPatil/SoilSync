import { envConfig } from '../config/env.js';
import { logger } from '../utils/logger.js';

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
