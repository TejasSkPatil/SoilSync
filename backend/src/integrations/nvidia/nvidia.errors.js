import { AppError, ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';

export class NvidiaApiError extends AppError {
  constructor(
    message,
    statusCode = HTTP_STATUS.SERVICE_UNAVAILABLE,
    code = ERROR_CODES.NVIDIA_SERVICE_UNAVAILABLE,
    { retryable = false, retryAfterMs = null, cause = undefined } = {},
  ) {
    super(message, statusCode, code);
    this.name = 'NvidiaApiError';
    this.retryable = retryable;
    this.retryAfterMs = retryAfterMs;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

export function parseRetryAfterMs(headerValue) {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(Math.round(seconds * 1000), 60000);
  }
  const dateMs = Date.parse(headerValue);
  if (Number.isFinite(dateMs)) {
    return Math.min(Math.max(0, dateMs - Date.now()), 60000);
  }
  return null;
}

export function mapHttpErrorToNvidiaError(status, bodyText = '', retryAfterHeader = null) {
  const retryAfterMs = parseRetryAfterMs(retryAfterHeader);
  const snippet = String(bodyText || '').slice(0, 200).toLowerCase();

  if (status === 401 || status === 403) {
    return new NvidiaApiError(
      'NVIDIA API authentication failed.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.NVIDIA_AUTHENTICATION_FAILED,
      { retryable: false },
    );
  }
  if (status === 404 || status === 410 || (snippet.includes('model') && snippet.includes('not found'))) {
    return new NvidiaApiError(
      'Configured NVIDIA model is unavailable.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.NVIDIA_MODEL_UNAVAILABLE,
      { retryable: false },
    );
  }
  if (status === 429) {
    return new NvidiaApiError(
      'NVIDIA extraction service is temporarily busy. Please try again later.',
      HTTP_STATUS.TOO_MANY_REQUESTS,
      ERROR_CODES.NVIDIA_RATE_LIMITED,
      { retryable: true, retryAfterMs },
    );
  }
  if (status === 408 || status === 504) {
    return new NvidiaApiError(
      'NVIDIA extraction request timed out.',
      HTTP_STATUS.GATEWAY_TIMEOUT,
      ERROR_CODES.NVIDIA_TIMEOUT,
      { retryable: true, retryAfterMs },
    );
  }
  if (status >= 500) {
    return new NvidiaApiError(
      'NVIDIA extraction service is temporarily unavailable.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.NVIDIA_SERVICE_UNAVAILABLE,
      { retryable: true, retryAfterMs },
    );
  }
  return new NvidiaApiError(
    'NVIDIA API rejected the extraction request.',
    HTTP_STATUS.BAD_GATEWAY || HTTP_STATUS.SERVICE_UNAVAILABLE,
    ERROR_CODES.NVIDIA_INVALID_RESPONSE,
    { retryable: false },
  );
}
