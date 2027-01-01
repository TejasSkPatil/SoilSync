import { envConfig, logger } from '../../config/index.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { ocrDocumentResponseSchema } from './ocr.schema.js';

const MAX_OCR_RESPONSE_BYTES = 5 * 1024 * 1024;

export async function checkOcrServiceHealth(timeoutMs = 2000) {
  if (!envConfig.ocrEnabled) {
    return { enabled: false, reachable: false, status: 'disabled' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${envConfig.ocrServiceUrl}/health`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      return { enabled: true, reachable: false, status: 'unhealthy' };
    }
    const body = await res.json();
    return { enabled: true, reachable: true, status: body.status || 'ok' };
  } catch {
    return { enabled: true, reachable: false, status: 'unreachable' };
  } finally {
    clearTimeout(timer);
  }
}

export async function extractDocument({
  buffer,
  mimeType,
  fileName = 'soil-report',
  language = 'en',
  signal,
  timeoutMs = envConfig.ocrTimeoutMs,
}) {
  if (!envConfig.ocrEnabled) {
    throw new AppError(
      'OCR service is disabled by configuration.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'OCR_DISABLED'
    );
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('Document buffer is empty.', HTTP_STATUS.BAD_REQUEST, 'INVALID_FILE');
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const formData = new FormData();
    const safeMime = mimeType || 'application/octet-stream';
    formData.append('file', new Blob([buffer], { type: safeMime }), fileName);
    formData.append('language', language);

    const response = await fetch(`${envConfig.ocrServiceUrl}/api/v1/documents/extract`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    const text = await response.text();
    if (text.length > MAX_OCR_RESPONSE_BYTES) {
      throw new AppError(
        'OCR service response exceeded maximum allowed size.',
        HTTP_STATUS.BAD_GATEWAY || 502,
        'OCR_RESPONSE_TOO_LARGE'
      );
    }

    let parsedJson;
    try {
      parsedJson = JSON.parse(text);
    } catch {
      throw new AppError(
        'OCR service returned invalid JSON.',
        502,
        'OCR_INVALID_RESPONSE'
      );
    }

    if (!response.ok) {
      const errCode = parsedJson?.error?.code || 'OCR_PROCESSING_ERROR';
      const errMsg = parsedJson?.error?.message || 'OCR document processing failed.';
      throw new AppError(errMsg, response.status, errCode);
    }

    const validated = ocrDocumentResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      logger.warn('OCR response failed schema validation', {
        issues: validated.error.issues.slice(0, 5),
      });
      throw new AppError(
        'OCR service returned an unexpected response structure.',
        502,
        'OCR_INVALID_RESPONSE'
      );
    }

    return validated.data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error?.name === 'AbortError') {
      throw new AppError(
        signal?.aborted ? 'OCR request was cancelled.' : 'OCR service request timed out.',
        HTTP_STATUS.GATEWAY_TIMEOUT,
        'OCR_TIMEOUT'
      );
    }
    throw new AppError(
      'Unable to reach the OCR document service.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'OCR_UNAVAILABLE'
    );
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
