import { HTTP_STATUS, asyncHandler, sendHealthPayload } from '../../shared/index.js';
import {
  getApiHealthStatus,
  getDatabaseHealthStatus,
  getMlHealthStatus,
} from './health.service.js';

export const getHealth = asyncHandler(async (_req, res) => {
  return sendHealthPayload(res, HTTP_STATUS.OK, getApiHealthStatus());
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
