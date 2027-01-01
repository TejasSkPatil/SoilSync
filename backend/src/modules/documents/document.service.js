import { getOwnedReportDetail } from '../reports/report.service.js';
import { resolveTrustedAnalysisHandle } from '../reports/services/analysis-handle.service.js';
import { buildSafePdfFilename } from '../reports/utilities/report-filename.js';
import { buildVersionsFromSnapshot } from '../reports/report.mapper.js';
import { resolveLanguageCode } from '../../shared/localization/language.config.js';
import { getPdfLabels } from '../../shared/localization/pdf-labels.js';
import { generateSoilReportPdfBuffer } from './providers/pdf.provider.js';

export async function generateSavedReportPdf({ ownerId, reportId, language = 'en' }) {
  const lang = resolveLanguageCode(language);
  const report = await getOwnedReportDetail({ ownerId, reportId });
  const buffer = await generateSoilReportPdfBuffer({
    reportId: report.reportId,
    title: report.title,
    analyzedAt: report.analyzedAt,
    snapshot: report.snapshot,
    versions: report.versions,
    language: lang,
    labels: getPdfLabels(lang),
    isDemo: false,
  });

  const filename = buildSafePdfFilename({
    crop: report.snapshot?.farmSummary?.crop,
    reportId: report.reportId,
    analyzedAt: report.analyzedAt,
  });

  return { buffer, filename };
}

export async function generateAnalysisPdf({ ownerId, analysisId, language = 'en' }) {
  const lang = resolveLanguageCode(language);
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
    language: lang,
    labels: getPdfLabels(lang),
    isDemo: false,
  });

  const filename = buildSafePdfFilename({
    crop,
    reportId: analysisId,
    analyzedAt,
  });

  return { buffer, filename };
}
