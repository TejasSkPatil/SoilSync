import { logger } from '../../config/index.js';
import { ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';
import { getGeminiClient } from './gemini.client.js';
import { GEMINI_CONFIG } from './gemini.config.js';
import {
  GeminiIntegrationError,
  isRetryableGeminiError,
  mapGeminiError,
} from './gemini.errors.js';
import {
  SOIL_EXTRACTION_PROMPT,
  SOIL_EXTRACTION_PROMPT_VERSION,
} from './prompts/soil-extraction.prompt.js';
import {
  SOIL_EXTRACTION_RESPONSE_SCHEMA,
  SOIL_EXTRACTION_SCHEMA_VERSION,
} from './schemas/soil-extraction.schema.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function computeBackoffMs(attempt) {
  const base = 400 * Math.pow(2, attempt);
  const jitter = Math.floor(Math.random() * 200);
  return base + jitter;
}

export async function generateStructuredContent({
  contents,
  responseSchema,
  model = GEMINI_CONFIG.model,
  timeoutMs = GEMINI_CONFIG.timeoutMs,
  maxRetries = GEMINI_CONFIG.maxRetries,
  temperature = GEMINI_CONFIG.temperature,
  externalSignal,
}) {
  const client = getGeminiClient();
  if (!client) {
    throw new GeminiIntegrationError({
      code: ERROR_CODES.AI_SERVICE_UNAVAILABLE,
      message: 'AI report reading is temporarily unavailable. You can still enter your soil values manually.',
      statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
      retryable: false,
    });
  }

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onExternalAbort = () => controller.abort();

    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timer);
        throw new GeminiIntegrationError({
          code: ERROR_CODES.EXTRACTION_TIMEOUT,
          message: 'Extraction request was cancelled.',
          statusCode: HTTP_STATUS.BAD_REQUEST,
          retryable: false,
        });
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          temperature,
          responseMimeType: 'application/json',
          responseSchema,
          abortSignal: controller.signal,
        },
      });

      const candidateFinishReason = response?.candidates?.[0]?.finishReason;
      if (candidateFinishReason === 'SAFETY' || candidateFinishReason === 'RECITATION') {
        throw new GeminiIntegrationError({
          code: ERROR_CODES.UNREADABLE_REPORT,
          message: 'The uploaded document could not be processed safely. Please upload a clearer soil report or enter values manually.',
          statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
          retryable: false,
        });
      }

      const rawText = typeof response?.text === 'string' ? response.text.trim() : '';
      if (!rawText) {
        throw new GeminiIntegrationError({
          code: ERROR_CODES.INVALID_EXTRACTION_RESPONSE,
          message: 'The AI service returned an empty response. Please try again or enter values manually.',
          statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
          retryable: true,
        });
      }

      return JSON.parse(rawText);
    } catch (error) {
      lastError = mapGeminiError(error);
      const canRetry =
        attempt < maxRetries &&
        !externalSignal?.aborted &&
        isRetryableGeminiError(lastError);

      if (!canRetry) {
        throw lastError;
      }

      const delayMs = computeBackoffMs(attempt);
      logger.warn('Retrying Gemini request after transient error', {
        attempt: attempt + 1,
        code: lastError.code,
        delayMs,
      });
      await sleep(delayMs);
    } finally {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  throw lastError;
}

export async function extractSoilReportFromBuffer({ buffer, mimeType, signal }) {
  const base64Data = buffer.toString('base64');

  const rawResult = await generateStructuredContent({
    contents: [
      {
        role: 'user',
        parts: [
          { text: SOIL_EXTRACTION_PROMPT },
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    responseSchema: SOIL_EXTRACTION_RESPONSE_SCHEMA,
    externalSignal: signal,
  });

  return {
    rawResult,
    meta: {
      model: GEMINI_CONFIG.model,
      promptVersion: SOIL_EXTRACTION_PROMPT_VERSION,
      schemaVersion: SOIL_EXTRACTION_SCHEMA_VERSION,
    },
  };
}

export async function testGeminiConnectivity() {
  const client = getGeminiClient();
  const model = GEMINI_CONFIG.model;

  if (!client) {
    return {
      configured: false,
      connected: false,
      model,
      message: 'Gemini API key is not configured',
    };
  }

  try {
    const response = await client.models.generateContent({
      model,
      contents: 'Reply with OK.',
    });

    const text = typeof response?.text === 'string' ? response.text.trim() : '';
    return {
      configured: true,
      connected: Boolean(text),
      model,
      message: text ? 'Gemini API connectivity verified' : 'Gemini API returned empty response',
    };
  } catch (error) {
    const mapped = mapGeminiError(error);
    logger.warn('Gemini connectivity check failed', { code: mapped.code, model });
    return {
      configured: true,
      connected: false,
      model,
      errorCode: mapped.code,
      message: mapped.message,
    };
  }
}
