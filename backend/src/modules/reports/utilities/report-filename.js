function sanitizeFilenameSegment(value, fallback = 'Report') {
  if (!value || typeof value !== 'string') return fallback;
  const cleaned = value
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

export function buildSafePdfFilename({ crop, reportId, analyzedAt } = {}) {
  const safeCrop = sanitizeFilenameSegment(crop, 'Soil');
  const safeId = sanitizeFilenameSegment(reportId, 'Analysis');
  let safeDate = 'undated';
  if (analyzedAt) {
    const parsed = new Date(analyzedAt);
    if (!Number.isNaN(parsed.getTime())) {
      safeDate = parsed.toISOString().slice(0, 10);
    }
  }
  return `SoilSync_${safeCrop}_${safeId}_${safeDate}.pdf`;
}
