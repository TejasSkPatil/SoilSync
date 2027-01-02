import crypto from 'node:crypto';
import { AppError, ERROR_CODES, HTTP_STATUS } from '../../../shared/index.js';

const NON_MEASURED_TYPES = new Set(['recommended', 'reference', 'status']);

export function computeSnapshotHash({ sampleId, verificationRevision, verifiedParameters, area }) {
  const canonical = JSON.stringify({
    sampleId: sampleId ?? null,
    verificationRevision: verificationRevision ?? '1',
    area: area ? { value: Number(area.value), unit: area.unit } : null,
    parameters: (verifiedParameters || [])
      .map((p) => ({
        key: p.key,
        value: p.value ?? null,
        unit: p.unit ?? null,
        basis: p.basis ?? null,
        qualifier: p.qualifier ?? null,
      }))
      .sort((a, b) => String(a.key).localeCompare(String(b.key))),
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function createVerifiedSoilSnapshot({
  reportId = null,
  sampleId = 'sample-1',
  sampleIndex = 1,
  ownerId = null,
  verificationRevision = '1',
  verifiedParameters = [],
  missingParameters = [],
  excludedMeasurements = [],
  testingMethod = null,
  area = null,
  confirmed = true,
}) {
  if (!confirmed) {
    throw new AppError(
      'Farmer confirmation of verified soil measurements is required before analysis.',
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.CONSENT_REQUIRED,
    );
  }

  const sanitizedParams = [];
  for (const row of verifiedParameters) {
    if (!row || !row.key) continue;
    if (row.measurementType && NON_MEASURED_TYPES.has(row.measurementType)) continue;
    if (row.value !== null && row.value !== undefined && !Number.isFinite(Number(row.value))) {
      throw new AppError(
        `Invalid numeric measurement for ${row.key}.`,
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODES.INVALID_MEASUREMENT,
      );
    }
    sanitizedParams.push({
      key: row.key,
      value: row.value === null || row.value === undefined ? null : Number(row.value),
      unit: row.unit ?? null,
      basis: row.basis ?? null,
      qualifier: row.qualifier ?? null,
      laboratoryStatus: row.laboratoryStatus ?? null,
      readingId: row.readingId ?? null,
    });
  }

  const snapshotHash = computeSnapshotHash({
    sampleId,
    verificationRevision,
    verifiedParameters: sanitizedParams,
    area,
  });

  return {
    reportId,
    sampleId,
    sampleIndex,
    ownerId,
    verificationRevision: String(verificationRevision),
    snapshotHash,
    verifiedParameters: sanitizedParams,
    missingParameters: [...missingParameters],
    excludedMeasurements: [...excludedMeasurements],
    testingMethod,
    verifiedAt: new Date().toISOString(),
  };
}

export function isRecommendationStale(recommendation, currentSnapshot) {
  if (!recommendation || !currentSnapshot) return true;
  if (recommendation.snapshotHash && currentSnapshot.snapshotHash) {
    return recommendation.snapshotHash !== currentSnapshot.snapshotHash;
  }
  return recommendation.verificationRevision !== currentSnapshot.verificationRevision;
}
