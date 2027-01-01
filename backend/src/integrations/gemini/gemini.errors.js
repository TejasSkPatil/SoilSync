import { ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';

export class GeminiIntegrationError extends Error {
  constructor({ code, message, statusCode, retryable = false }) {
    super(message);
    this.name = 'GeminiIntegrationError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}

export function mapGeminiError(error) {
  if (error instanceof GeminiIntegrationError) {
    return error;
  }

  if (error instanceof SyntaxError) {
    return new GeminiIntegrationError({
      code: ERROR_CODES.INVALID_EXTRACTION_RESPONSE,
      message: 'Invalid structured response.',
      statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
  }

  const message = (error?.message || '').toLowerCase();
  const status = error?.status || error?.statusCode;

  if (error?.name === 'AbortError' || message.includes('timeout') || message.includes('aborted')) {
    return new GeminiIntegrationError({
      code: ERROR_CODES.EXTRACTION_TIMEOUT,
      message: 'The AI report reading timed out. Please try again or enter your values manually.',
      statusCode: HTTP_STATUS.GATEWAY_TIMEOUT,
      retryable: true,
    });
  }

  if (status === 401 || status === 403 || message.includes('api key') || message.includes('permission')) {
    return new GeminiIntegrationError({
      code: ERROR_CODES.AI_SERVICE_UNAVAILABLE,
      message: 'AI report reading is temporarily unavailable. You can still enter your soil values manually.',
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      retryable: false,
    });
  }

  if (status === 429 || message.includes('quota') || message.includes('rate limit') || message.includes('resource_exhausted')) {
    return new GeminiIntegrationError({
      code: ERROR_CODES.AI_RATE_LIMITED,
      message: 'AI report reading is currently busy. Please wait a moment and try again, or enter values manually.',
      statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
      retryable: true,
    });
  }

  if (status >= 500 || message.includes('fetch') || message.includes('network') || message.includes('enotfound')) {
    return new GeminiIntegrationError({
      code: ERROR_CODES.AI_SERVICE_UNAVAILABLE,
      message: 'AI report reading is temporarily unavailable. You can still enter your soil values manually.',
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      retryable: true,
    });
  }

  return new GeminiIntegrationError({
    code: ERROR_CODES.AI_SERVICE_UNAVAILABLE,
    message: 'AI report reading is temporarily unavailable. You can still enter your soil values manually.',
    statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
    retryable: false,
  });
}

export function isRetryableGeminiError(error) {
  return mapGeminiError(error).retryable;
}
