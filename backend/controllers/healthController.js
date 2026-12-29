import { envConfig, checkDatabaseHealth } from '../config/index.js';
import { HTTP_STATUS } from '../constants/httpStatus.js';
import { checkMlServiceHealth } from '../services/mlService.js';
import { asyncHandler, sendHealthPayload } from '../utils/index.js';

export const getHealth = asyncHandler(async (_req, res) => {
  return sendHealthPayload(res, HTTP_STATUS.OK, {
    status: 'ok',
    service: 'soilsync-backend',
    environment: envConfig.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

export const getDatabaseHealth = asyncHandler(async (_req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const statusCode = dbHealth.connected
    ? HTTP_STATUS.OK
    : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return sendHealthPayload(res, statusCode, {
    service: 'mongodb',
    ...dbHealth,
  });
});

export const getMlHealth = asyncHandler(async (_req, res) => {
  const mlHealth = await checkMlServiceHealth();
  const statusCode = mlHealth.reachable
    ? HTTP_STATUS.OK
    : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return sendHealthPayload(res, statusCode, {
    service: 'soilsync-ml',
    ...mlHealth,
  });
});
