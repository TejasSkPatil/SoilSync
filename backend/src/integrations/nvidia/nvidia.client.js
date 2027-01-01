import crypto from 'node:crypto';
import { envConfig, logger } from '../../config/index.js';
import { ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';
import { NvidiaApiError, mapHttpErrorToNvidiaError } from './nvidia.errors.js';

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const BASE_BACKOFF_MS = 500;

function sleepWithAbort(ms, signal) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function stripReasoningAndCodeFences(rawText) {
  if (typeof rawText !== 'string') return '';
  // Discard hidden reasoning blocks (e.g., <think>...</think>) before JSON parsing.
  let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    cleaned = fenced[1].trim();
  }
  return cleaned;
}

export function validateNvidiaRuntimeConfig(config = envConfig) {
  if (!config.nvidiaApiKey || !String(config.nvidiaApiKey).trim()) {
    throw new NvidiaApiError(
      'NVIDIA_API_KEY is not configured.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.NVIDIA_API_KEY_MISSING,
      { retryable: false },
    );
  }
  if (!config.nvidiaModel || !String(config.nvidiaModel).trim()) {
    throw new NvidiaApiError(
      'NVIDIA_MODEL is not configured.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.NVIDIA_MODEL_UNAVAILABLE,
      { retryable: false },
    );
  }
  if (!config.nvidiaBaseUrl || !String(config.nvidiaBaseUrl).startsWith('https://')) {
    throw new NvidiaApiError(
      'NVIDIA_BASE_URL must be a trusted HTTPS endpoint.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      ERROR_CODES.NVIDIA_SERVICE_UNAVAILABLE,
      { retryable: false },
    );
  }
}

export async function createNvidiaChatCompletion({
  messages,
  responseFormat = { type: 'json_object' },
  model = envConfig.nvidiaModel,
  baseUrl = envConfig.nvidiaBaseUrl,
  apiKey = envConfig.nvidiaApiKey,
  timeoutMs = envConfig.nvidiaTimeoutMs,
  maxRetries = envConfig.nvidiaMaxRetries,
  maxTokens = envConfig.nvidiaMaxOutputTokens,
  temperature = 0,
  signal,
  correlationId = crypto.randomUUID(),
  fetchImpl = fetch,
}) {
  validateNvidiaRuntimeConfig({
    nvidiaApiKey: apiKey,
    nvidiaModel: model,
    nvidiaBaseUrl: baseUrl,
  });

  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const maxAttempts = Math.max(1, (maxRetries ?? 0) + 1);
  const overallStart = performance.now();

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (signal?.aborted) {
      throw new NvidiaApiError(
        'NVIDIA extraction request cancelled.',
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODES.NVIDIA_TIMEOUT,
        { retryable: false },
      );
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const payload = {
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        response_format: responseFormat,
      };

      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'X-Correlation-ID': correlationId,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const bodyText = await response.text();
      if (Buffer.byteLength(bodyText, 'utf8') > MAX_RESPONSE_BYTES) {
        throw new NvidiaApiError(
          'NVIDIA API response exceeded maximum allowed size.',
          HTTP_STATUS.BAD_GATEWAY || HTTP_STATUS.SERVICE_UNAVAILABLE,
          ERROR_CODES.NVIDIA_INVALID_RESPONSE,
          { retryable: false },
        );
      }

      if (!response.ok) {
        throw mapHttpErrorToNvidiaError(
          response.status,
          bodyText,
          response.headers?.get?.('retry-after'),
        );
      }

      let envelope;
      try {
        envelope = JSON.parse(bodyText);
      } catch (err) {
        throw new NvidiaApiError(
          'NVIDIA API returned malformed JSON envelope.',
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ERROR_CODES.NVIDIA_INVALID_RESPONSE,
          { retryable: false, cause: err },
        );
      }

      const rawMessageContent = envelope?.choices?.[0]?.message?.content;
      const cleanedContent = stripReasoningAndCodeFences(rawMessageContent);
      if (!cleanedContent) {
        throw new NvidiaApiError(
          'NVIDIA API returned an empty extraction response.',
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ERROR_CODES.NVIDIA_INVALID_RESPONSE,
          { retryable: false },
        );
      }

      let parsedJson;
      try {
        parsedJson = JSON.parse(cleanedContent);
      } catch (err) {
        throw new NvidiaApiError(
          'NVIDIA model output was not valid JSON.',
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          ERROR_CODES.NVIDIA_INVALID_RESPONSE,
          { retryable: false, cause: err },
        );
      }

      const durationMs = Math.round(performance.now() - overallStart);
      const usage = envelope?.usage
        ? {
            inputTokens: envelope.usage.prompt_tokens ?? null,
            outputTokens: envelope.usage.completion_tokens ?? null,
            totalTokens: envelope.usage.total_tokens ?? null,
          }
        : null;

      logger.info('NVIDIA extraction completion succeeded', {
        correlationId,
        model: envelope?.model || model,
        durationMs,
        attempt,
        usage,
      });

      return {
        parsedJson,
        model: envelope?.model || model,
        usage,
        durationMs,
        correlationId,
      };
    } catch (error) {
      if (signal?.aborted) {
        throw new NvidiaApiError(
          'NVIDIA extraction request cancelled.',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.NVIDIA_TIMEOUT,
          { retryable: false, cause: error },
        );
      }

      const mapped =
        error instanceof NvidiaApiError
          ? error
          : error?.name === 'AbortError' || error?.name === 'TimeoutError'
            ? new NvidiaApiError(
                'NVIDIA extraction request timed out.',
                HTTP_STATUS.GATEWAY_TIMEOUT,
                ERROR_CODES.NVIDIA_TIMEOUT,
                { retryable: true, cause: error },
              )
            : new NvidiaApiError(
                'NVIDIA extraction service is temporarily unavailable.',
                HTTP_STATUS.SERVICE_UNAVAILABLE,
                ERROR_CODES.NVIDIA_SERVICE_UNAVAILABLE,
                { retryable: true, cause: error },
              );

      const canRetry = mapped.retryable && attempt < maxAttempts;
      logger.warn('NVIDIA extraction request attempt failed', {
        correlationId,
        attempt,
        maxAttempts,
        code: mapped.code,
        retryable: canRetry,
      });

      if (!canRetry) {
        throw mapped;
      }

      const jitter = Math.floor(Math.random() * 200);
      const backoffMs = mapped.retryAfterMs ?? BASE_BACKOFF_MS * 2 ** (attempt - 1) + jitter;
      await sleepWithAbort(backoffMs, signal);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }
}
