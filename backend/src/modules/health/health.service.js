import { envConfig, checkDatabaseHealth } from '../../config/index.js';
import { checkMlServiceHealth } from '../../integrations/ml/ml.service.js';

export function getApiHealthStatus() {
  return {
    status: 'ok',
    service: 'soilsync-backend',
    environment: envConfig.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
  };
}

export async function getDatabaseHealthStatus() {
  return checkDatabaseHealth();
}

export async function getMlHealthStatus() {
  return checkMlServiceHealth();
}
