import { HTTP_STATUS } from '../constants/httpStatus.js';

export function sendError(res, { statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, code, message, details }) {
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
  });
}

export function sendHealthPayload(res, statusCode, payload) {
  return res.status(statusCode).json({
    ...payload,
    timestamp: new Date().toISOString(),
  });
}
