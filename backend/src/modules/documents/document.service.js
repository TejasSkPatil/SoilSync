import { getOwnedReportDetail } from '../reports/report.service.js';
import { resolveTrustedAnalysisHandle } from '../reports/services/analysis-handle.service.js';
import { buildSafePdfFilename } from '../reports/utilities/report-filename.js';
import { buildVersionsFromSnapshot } from '../reports/report.mapper.js';
import { generateSoilReportPdfBuffer } from './providers/pdf.provider.js';

export async function generateSavedReportPdf({ ownerId, reportId }) {
  const report = await getOwnedReportDetail({ ownerId, reportId });
  const buffer = await generateSoilReportPdfBuffer({
    reportId: report.reportId,
    title: report.title,
    analyzedAt: report.analyzedAt,
    snapshot: report.snapshot,
    versions: report.versions,
    isDemo: false,
  });

  const filename = buildSafePdfFilename({
    crop: report.snapshot?.farmSummary?.crop,
    reportId: report.reportId,
    analyzedAt: report.analyzedAt,
  });

  return { buffer, filename };
}

export async function generateAnalysisPdf({ ownerId, analysisId }) {
  const snapshot = await resolveTrustedAnalysisHandle({ ownerId, analysisId });
  const crop = snapshot?.farmSummary?.crop || 'Soil';
  const analyzedAt = snapshot?.provenance?.calculatedAt || new Date().toISOString();
  const title = `${crop} Soil Analysis`;

  const buffer = await generateSoilReportPdfBuffer({
    reportId: analysisId,
    title,
    analyzedAt,
    snapshot,
    versions: buildVersionsFromSnapshot(snapshot),
    isDemo: false,
  });

  const filename = buildSafePdfFilename({
    crop,
    reportId: analysisId,
    analyzedAt,
  });

  return { buffer, filename };
}
