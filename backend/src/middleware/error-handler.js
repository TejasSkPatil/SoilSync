import { logger } from '../config/index.js';
import { ERROR_CODES, HTTP_STATUS, sendError } from '../shared/index.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: HTTP_STATUS.NOT_FOUND,
    code: ERROR_CODES.NOT_FOUND,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const code =
    err.code ||
    (statusCode === HTTP_STATUS.BAD_REQUEST
      ? ERROR_CODES.BAD_REQUEST
      : ERROR_CODES.INTERNAL_SERVER_ERROR);

  logger.error('Request error', {
    requestId: res.locals?.requestId,
    method: req.method,
    path: req.originalUrl,
    statusCode,
    code,
    message: err.message,
  });

  return sendError(res, {
    statusCode,
    code,
    message:
      statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR
        ? 'An unexpected server error occurred. Please try again later.'
        : err.message,
    ...(err.details !== undefined ? { details: err.details } : {}),
  });
}
