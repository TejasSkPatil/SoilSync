import { envConfig } from '../../config/index.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { isDatabaseConnected } from '../ownership/ownership.service.js';
import {
  REPORT_ERROR_CODES,
  REPORT_SCHEMA_VERSION,
} from './report.constants.js';
import {
  buildVersionsFromSnapshot,
  mapReportToDetail,
  mapReportToSummary,
} from './report.mapper.js';
import {
  createReportDocument,
  deleteReportByOwner,
  findReportByIdempotencyKey,
  findReportByOwnerAndId,
  findReportsByOwnerAndIds,
  listReportsByOwner,
  updateReportMetadataByOwner,
} from './report.repository.js';
import { resolveTrustedAnalysisHandle } from './services/analysis-handle.service.js';
import { buildReportComparison } from './services/report-comparison.service.js';
import { generateReportId, isValidReportIdFormat } from './utilities/report-id.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function ensureDatabaseAvailable() {
  if (!isDatabaseConnected()) {
    throw new AppError(
      'Database is currently unavailable. Your current analysis remains available in memory, and you can retry saving or download a PDF.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      REPORT_ERROR_CODES.DATABASE_UNAVAILABLE
    );
  }
}

export async function saveReportFromTrustedAnalysis({
  ownerId,
  ownerType,
  analysisId,
  title,
  idempotencyKey,
}) {
  // Resolve trusted server-generated snapshot before checking DB so expired/missing analysis errors are accurate
  const snapshot = await resolveTrustedAnalysisHandle({ ownerId, analysisId });

  ensureDatabaseAvailable();

  if (idempotencyKey) {
    const existing = await findReportByIdempotencyKey({ ownerId, idempotencyKey });
    if (existing) {
      return {
        reportId: existing.reportId,
        title: existing.title,
        saved: true,
        favorite: Boolean(existing.favorite),
        duplicate: true,
      };
    }
  }

  const analyzedAt = snapshot?.provenance?.calculatedAt
    ? new Date(snapshot.provenance.calculatedAt)
    : new Date();
  const expiresAt = new Date(Date.now() + envConfig.reportRetentionDays * MS_PER_DAY);
  const versions = buildVersionsFromSnapshot(snapshot);

  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const reportId = generateReportId(analyzedAt);
    try {
      const created = await createReportDocument({
        reportId,
        ownerId,
        ownerType,
        title,
        favorite: false,
        reportType: 'soil_analysis',
        recommendationStatus: snapshot.status,
        schemaVersion: REPORT_SCHEMA_VERSION,
        idempotencyKey: idempotencyKey || undefined,
        snapshot,
        versions,
        analyzedAt,
        expiresAt,
      });

      return {
        reportId: created.reportId,
        title: created.title,
        saved: true,
        favorite: Boolean(created.favorite),
        duplicate: false,
      };
    } catch (error) {
      lastError = error;
      if (error?.code === 11000 && error?.keyPattern?.idempotencyKey && idempotencyKey) {
        const existing = await findReportByIdempotencyKey({ ownerId, idempotencyKey });
        if (existing) {
          return {
            reportId: existing.reportId,
            title: existing.title,
            saved: true,
            favorite: Boolean(existing.favorite),
            duplicate: true,
          };
        }
      }
      if (error?.code === 11000 && error?.keyPattern?.reportId) {
        continue;
      }
      throw error;
    }
  }

  throw lastError || new AppError('Failed to save report.', HTTP_STATUS.INTERNAL_SERVER_ERROR, REPORT_ERROR_CODES.REPORT_SAVE_FAILED);
}

export async function listOwnerReports({ ownerId, query }) {
  ensureDatabaseAvailable();

  const { docs, total } = await listReportsByOwner({
    ownerId,
    ...query,
  });

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    reports: docs.map(mapReportToSummary),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getOwnedReportDetail({ ownerId, reportId }) {
  ensureDatabaseAvailable();

  if (!isValidReportIdFormat(reportId)) {
    throw new AppError(
      'This report is unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  const doc = await findReportByOwnerAndId({ ownerId, reportId });
  if (!doc) {
    throw new AppError(
      'This report is unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  return mapReportToDetail(doc);
}

export async function updateOwnedReportMetadata({ ownerId, reportId, updates }) {
  ensureDatabaseAvailable();

  if (!isValidReportIdFormat(reportId)) {
    throw new AppError(
      'This report is unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  const doc = await updateReportMetadataByOwner({ ownerId, reportId, updates });
  if (!doc) {
    throw new AppError(
      'This report is unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  return mapReportToSummary(doc);
}

export async function deleteOwnedReport({ ownerId, reportId }) {
  ensureDatabaseAvailable();

  if (!isValidReportIdFormat(reportId)) {
    throw new AppError(
      'This report is unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  const deleted = await deleteReportByOwner({ ownerId, reportId });
  if (!deleted) {
    throw new AppError(
      'This report is unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  return { reportId: deleted.reportId, deleted: true };
}

export async function compareOwnedReports({ ownerId, reportIds }) {
  ensureDatabaseAvailable();

  for (const id of reportIds) {
    if (!isValidReportIdFormat(id)) {
      throw new AppError(
        'One or more requested reports are unavailable or you no longer have access.',
        HTTP_STATUS.NOT_FOUND,
        REPORT_ERROR_CODES.REPORT_NOT_FOUND
      );
    }
  }

  const docs = await findReportsByOwnerAndIds({ ownerId, reportIds });
  if (docs.length !== reportIds.length) {
    throw new AppError(
      'One or more requested reports are unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  const docMap = new Map(docs.map((d) => [d.reportId, d]));
  const reportA = docMap.get(reportIds[0]);
  const reportB = docMap.get(reportIds[1]);

  if (!reportA || !reportB) {
    throw new AppError(
      'One or more requested reports are unavailable or you no longer have access.',
      HTTP_STATUS.NOT_FOUND,
      REPORT_ERROR_CODES.REPORT_NOT_FOUND
    );
  }

  return buildReportComparison(reportA, reportB);
}
