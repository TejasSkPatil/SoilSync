import { envConfig, logger } from '../../../config/index.js';
import { isDatabaseConnected } from '../../ownership/ownership.service.js';
import { AnalysisHandleModel } from '../models/analysis-handle.model.js';
import { REPORT_ERROR_CODES } from '../report.constants.js';
import { generateAnalysisId } from '../utilities/report-id.js';
import { AppError, HTTP_STATUS } from '../../../shared/index.js';

const MS_PER_HOUR = 60 * 60 * 1000;
const MAX_IN_MEMORY_HANDLES = 2000;

// In-memory store allows PDF generation and retry-save when DB was temporarily unavailable
const memoryHandles = new Map();

function pruneExpiredMemoryHandles() {
  const now = Date.now();
  for (const [key, entry] of memoryHandles.entries()) {
    if (entry.expiresAt.getTime() <= now) {
      memoryHandles.delete(key);
    }
  }
  while (memoryHandles.size > MAX_IN_MEMORY_HANDLES) {
    const firstKey = memoryHandles.keys().next().value;
    if (!firstKey) break;
    memoryHandles.delete(firstKey);
  }
}

export async function storeTrustedAnalysisHandle({ ownerId, recommendation }) {
  const analysisId = generateAnalysisId();
  const expiresAt = new Date(Date.now() + envConfig.analysisHandleTtlHours * MS_PER_HOUR);

  pruneExpiredMemoryHandles();
  memoryHandles.set(analysisId, {
    analysisId,
    ownerId,
    recommendation,
    expiresAt,
  });

  if (isDatabaseConnected()) {
    try {
      await AnalysisHandleModel.create({
        analysisId,
        ownerId,
        recommendation,
        expiresAt,
      });
    } catch (error) {
      logger.warn('Failed to persist analysis handle to MongoDB; retained in memory', {
        error: error.message,
      });
    }
  }

  return {
    analysisId,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function resolveTrustedAnalysisHandle({ ownerId, analysisId }) {
  if (!ownerId || !analysisId) {
    throw new AppError(
      'Analysis reference is missing or invalid.',
      HTTP_STATUS.BAD_REQUEST,
      REPORT_ERROR_CODES.ANALYSIS_NOT_FOUND
    );
  }

  const now = new Date();
  const memEntry = memoryHandles.get(analysisId);
  if (memEntry) {
    if (memEntry.ownerId !== ownerId) {
      throw new AppError(
        'This analysis is unavailable or you no longer have access.',
        HTTP_STATUS.NOT_FOUND,
        REPORT_ERROR_CODES.ANALYSIS_NOT_FOUND
      );
    }
    if (memEntry.expiresAt <= now) {
      memoryHandles.delete(analysisId);
      throw new AppError(
        'This analysis session has expired. Please run the analysis again.',
        HTTP_STATUS.GONE,
        REPORT_ERROR_CODES.ANALYSIS_EXPIRED
      );
    }
    return memEntry.recommendation;
  }

  if (isDatabaseConnected()) {
    const doc = await AnalysisHandleModel.findOne({ analysisId }).lean();
    if (!doc || doc.ownerId !== ownerId) {
      throw new AppError(
        'This analysis is unavailable or you no longer have access.',
        HTTP_STATUS.NOT_FOUND,
        REPORT_ERROR_CODES.ANALYSIS_NOT_FOUND
      );
    }
    if (doc.expiresAt <= now) {
      throw new AppError(
        'This analysis session has expired. Please run the analysis again.',
        HTTP_STATUS.GONE,
        REPORT_ERROR_CODES.ANALYSIS_EXPIRED
      );
    }
    return doc.recommendation;
  }

  throw new AppError(
    'This analysis is unavailable or has expired.',
    HTTP_STATUS.NOT_FOUND,
    REPORT_ERROR_CODES.ANALYSIS_NOT_FOUND
  );
}

export function clearMemoryHandlesForTest() {
  memoryHandles.clear();
}
