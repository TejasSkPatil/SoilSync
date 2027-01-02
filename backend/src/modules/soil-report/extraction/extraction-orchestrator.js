import { envConfig } from '../../../config/index.js';
import { AppError, ERROR_CODES as codes, HTTP_STATUS as http } from '../../../shared/index.js';
import { providerResultSchema } from '../soil-report.schema.js';
import { mapExtractionResult } from '../soil-report.mapper.js';
import { resolveExtractionProvider } from './extraction-provider.js';

function providerFailure(error, signal) {
  if (signal?.aborted)
    return new AppError('Extraction cancelled.', http.BAD_REQUEST, codes.EXTRACTION_TIMEOUT);
  if (
    error?.code === codes.EXTRACTION_TIMEOUT ||
    error?.code === codes.NVIDIA_TIMEOUT ||
    ['AbortError', 'TimeoutError'].includes(error?.name)
  ) {
    return new AppError(
      'Extraction timed out.',
      http.GATEWAY_TIMEOUT,
      error?.code === codes.NVIDIA_TIMEOUT ? codes.NVIDIA_TIMEOUT : codes.EXTRACTION_TIMEOUT,
    );
  }
  if (
    [
      codes.NVIDIA_API_KEY_MISSING,
      codes.NVIDIA_MODEL_UNAVAILABLE,
      codes.NVIDIA_AUTHENTICATION_FAILED,
      codes.NVIDIA_RATE_LIMITED,
      codes.NVIDIA_INVALID_RESPONSE,
      codes.NVIDIA_SERVICE_UNAVAILABLE,
      codes.INVALID_SOURCE_REFERENCE,
      codes.OCR_SERVICE_UNAVAILABLE,
      codes.DOCUMENT_CONTEXT_TOO_LARGE,
    ].includes(error?.code)
  ) {
    return error;
  }
  if (error?.code === codes.UNREADABLE_REPORT)
    return new AppError(
      'The report could not be read safely.',
      http.UNPROCESSABLE_ENTITY,
      codes.UNREADABLE_REPORT,
    );
  if (error?.code === codes.AI_RATE_LIMITED)
    return new AppError(
      'Report reading is busy. Try again later.',
      http.TOO_MANY_REQUESTS,
      codes.AI_RATE_LIMITED,
    );
  if (error?.code === codes.INVALID_EXTRACTION_RESPONSE || error instanceof SyntaxError)
    return invalidResult();
  return new AppError(
    'Report reading is temporarily unavailable.',
    http.SERVICE_UNAVAILABLE,
    codes.AI_SERVICE_UNAVAILABLE,
  );
}

function invalidResult(evidence = false) {
  return new AppError(
    'Invalid report reading. Try a clearer report or enter values manually.',
    http.UNPROCESSABLE_ENTITY,
    evidence ? codes.INVALID_SOURCE_EVIDENCE : codes.INVALID_EXTRACTION_RESPONSE,
  );
}

function checkPages(samples, pageCount) {
  const ids = new Set();
  for (const sample of samples) {
    for (const row of sample.parameters) {
      if (row.sourcePage > pageCount) throw invalidResult(true);
      for (const cell of row.evidence) {
        if (cell.pageNumber > pageCount || ids.has(cell.evidenceId)) throw invalidResult(true);
        ids.add(cell.evidenceId);
      }
    }
  }
}

export async function runExtraction(
  { document, context = {}, signal },
  provider = resolveExtractionProvider(envConfig.soilExtractionProvider),
) {
  const started = performance.now();
  let result;
  try {
    signal?.throwIfAborted();
    result = await provider.extract({ document, context, signal });
    signal?.throwIfAborted();
  } catch (error) {
    throw providerFailure(error, signal);
  }
  const parsed = providerResultSchema.safeParse(result);
  if (!parsed.success)
    throw invalidResult(parsed.error.issues.some((i) => i.path.includes('evidence')));
  const { data, metadata, warnings } = parsed.data;
  if (data.documentType === 'unsupported_document') {
    throw new AppError(
      'This document does not appear to be a soil testing report.',
      http.UNPROCESSABLE_ENTITY,
      codes.UNSUPPORTED_DOCUMENT,
    );
  }
  checkPages(data.samples, document.pageCount ?? 1);
  const extraction = mapExtractionResult(data, warnings);
  const meta = {
    promptVersion: metadata?.promptVersion,
    schemaVersion: metadata?.schemaVersion,
    provider: provider.name,
    fileMimeType: document.mimeType,
    pageCount: document.pageCount,
    durationMs: Math.round(performance.now() - started),
  };
  return { extraction: { ...extraction, processing: meta }, meta };
}
