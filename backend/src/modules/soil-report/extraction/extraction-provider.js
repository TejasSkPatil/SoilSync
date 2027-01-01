import { geminiExtractionProvider } from '../../../integrations/gemini/gemini-extraction.provider.js';
import { nvidiaExtractionProvider } from '../../../integrations/nvidia/nvidia.provider.js';
import { AppError, ERROR_CODES, HTTP_STATUS } from '../../../shared/index.js';

/**
 * @typedef {{buffer: Buffer, mimeType: string, pageCount: number|null}} ValidatedDocument
 * @typedef {{document: ValidatedDocument, context: object, signal?: AbortSignal}} ExtractionInput
 * @typedef {import('zod').input<typeof import('../soil-report.schema.js').providerResultSchema>} ProviderResult
 * @typedef {{name: string, displayName: string, extract: (input: ExtractionInput) => Promise<ProviderResult>}} ExtractionProvider
 */

/** @returns {ExtractionProvider} */
export function resolveExtractionProvider(name) {
  if (name === geminiExtractionProvider.name) return geminiExtractionProvider;
  if (name === nvidiaExtractionProvider.name) return nvidiaExtractionProvider;
  throw new AppError(
    'Unsupported extraction provider.',
    HTTP_STATUS.SERVICE_UNAVAILABLE,
    ERROR_CODES.UNSUPPORTED_EXTRACTION_PROVIDER,
  );
}
