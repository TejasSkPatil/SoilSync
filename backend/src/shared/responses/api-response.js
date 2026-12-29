import { HTTP_STATUS } from '../constants/http-status.js';

export function sendSuccess(res, data, { statusCode = HTTP_STATUS.OK, meta = {} } = {}) {
  const requestId = res.locals?.requestId;
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      ...(requestId ? { requestId } : {}),
      ...meta,
    },
  });
}

export function sendError(
  res,
  { statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, code, message, details }
) {
  const requestId = res.locals?.requestId;
  const errorBody = {
    code,
    message,
  };

  if (details !== undefined) {
    errorBody.details = details;
  }

  return res.status(statusCode).json({
    success: false,
    error: errorBody,
    ...(requestId ? { meta: { requestId } } : {}),
  });
}

export function sendHealthPayload(res, statusCode, payload) {
  return res.status(statusCode).json({
    ...payload,
    timestamp: new Date().toISOString(),
  });
}
