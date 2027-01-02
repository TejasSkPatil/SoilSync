import { DOCUMENT_TEMPLATE_VERSION } from './report.constants.js';

export function buildVersionsFromSnapshot(snapshot) {
  return {
    calculationEngine: snapshot?.provenance?.engineVersion ?? null,
    agriculturalGuideline: snapshot?.provenance?.guidelineId ?? null,
    fertilizerCatalog: snapshot?.agronomy?.guideline?.catalogVersion ?? null,
    mlModel: snapshot?.provenance?.mlModelVersion ?? null,
    geminiPrompt: snapshot?.provenance?.explanationPromptVersion ?? null,
    documentTemplate: DOCUMENT_TEMPLATE_VERSION,
  };
}

export function mapReportToSummary(doc) {
  const farm = doc.snapshot?.farmSummary || {};
  const area = farm.area || {};
  const location = farm.location || {};
  return {
    reportId: doc.reportId,
    title: doc.title,
    favorite: Boolean(doc.favorite),
    reportType: doc.reportType || 'soil_analysis',
    recommendationStatus: doc.recommendationStatus,
    actionable: Boolean(doc.snapshot?.actionable),
    crop: farm.crop || 'Unknown Crop',
    season: farm.season || null,
    areaLabel:
      area.value && area.unit
        ? `${area.value} ${area.unit}`
        : area.acres
          ? `${area.acres} acres`
          : 'Area unspecified',
    locationLabel: [location.district, location.state].filter(Boolean).join(', ') || 'Location unspecified',
    analyzedAt: doc.analyzedAt ? new Date(doc.analyzedAt).toISOString() : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
    schemaVersion: doc.schemaVersion,
  };
}

export function mapReportToDetail(doc) {
  return {
    reportId: doc.reportId,
    title: doc.title,
    favorite: Boolean(doc.favorite),
    reportType: doc.reportType || 'soil_analysis',
    recommendationStatus: doc.recommendationStatus,
    schemaVersion: doc.schemaVersion,
    analyzedAt: doc.analyzedAt ? new Date(doc.analyzedAt).toISOString() : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
    versions: doc.versions || {},
    snapshot: doc.snapshot,
  };
}
