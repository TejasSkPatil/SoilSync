import { HTTP_STATUS, asyncHandler, sendHealthPayload } from '../../shared/index.js';
import { envConfig } from '../../config/index.js';
import { checkOcrServiceHealth } from '../../integrations/ocr/ocr.service.js';
import {
  getApiHealthStatus,
  getDatabaseHealthStatus,
  getMlHealthStatus,
} from './health.service.js';

export const getHealth = asyncHandler(async (_req, res) => {
  return sendHealthPayload(res, HTTP_STATUS.OK, getApiHealthStatus());
});

export const getLiveHealth = asyncHandler(async (_req, res) => {
  return sendHealthPayload(res, HTTP_STATUS.OK, {
    status: 'alive',
    service: 'soilsync-backend',
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

export const getReadyHealth = asyncHandler(async (_req, res) => {
  const [dbHealth, ocrHealth] = await Promise.all([
    getDatabaseHealthStatus(),
    envConfig.ocrEnabled
      ? checkOcrServiceHealth(1500)
      : Promise.resolve({ enabled: false, reachable: false, status: 'disabled' }),
  ]);
  return sendHealthPayload(res, HTTP_STATUS.OK, {
    status: 'ready',
    service: 'soilsync-backend',
    databaseConnected: Boolean(dbHealth.connected),
    databaseStatus: dbHealth.status,
    extractionProvider: envConfig.soilExtractionProvider,
    ocrStatus: ocrHealth.status,
  });
});

export const getOcrHealth = asyncHandler(async (_req, res) => {
  const ocrHealth = await checkOcrServiceHealth(1500);
  const statusCode =
    !ocrHealth.enabled || ocrHealth.reachable ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;
  return sendHealthPayload(res, statusCode, {
    service: 'soilsync-ocr',
    ...ocrHealth,
  });
});

export const getDatabaseHealth = asyncHandler(async (_req, res) => {
  const dbHealth = await getDatabaseHealthStatus();
  const statusCode = dbHealth.connected
    ? HTTP_STATUS.OK
    : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return sendHealthPayload(res, statusCode, {
    service: 'mongodb',
    ...dbHealth,
  });
});

export const getMlHealth = asyncHandler(async (_req, res) => {
  const mlHealth = await getMlHealthStatus();
  const statusCode = mlHealth.reachable
    ? HTTP_STATUS.OK
    : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return sendHealthPayload(res, statusCode, {
    service: 'soilsync-ml',
    ...mlHealth,
  });
});
