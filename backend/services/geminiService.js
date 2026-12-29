import { getGeminiClient, getGeminiModelName } from '../config/gemini.js';
import { logger } from '../utils/logger.js';

export function classifyGeminiError(error) {
  const message = (error?.message || '').toLowerCase();
  const status = error?.status || error?.statusCode;

  if (status === 401 || status === 403 || message.includes('api key') || message.includes('permission')) {
    return { code: 'AUTH_ERROR', message: 'Gemini API authentication failed' };
  }
  if (status === 429 || message.includes('quota') || message.includes('rate limit')) {
    return { code: 'QUOTA_EXCEEDED', message: 'Gemini API quota or rate limit exceeded' };
  }
  if (message.includes('fetch') || message.includes('network') || message.includes('enotfound') || message.includes('timeout')) {
    return { code: 'NETWORK_ERROR', message: 'Network error communicating with Gemini API' };
  }
  return { code: 'GEMINI_ERROR', message: 'Gemini API request failed' };
}

export async function testGeminiConnectivity() {
  const client = getGeminiClient();
  const model = getGeminiModelName();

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
    const classified = classifyGeminiError(error);
    logger.warn('Gemini connectivity check failed', { code: classified.code, model });
    return {
      configured: true,
      connected: false,
      model,
      errorCode: classified.code,
      message: classified.message,
    };
  }
}
