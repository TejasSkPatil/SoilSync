import crypto from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateReportId(date = new Date()) {
  const year = date.getUTCFullYear();
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < 8; i += 1) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `SS-${year}-${suffix}`;
}

export function generateAnalysisId() {
  return `ANL-${crypto.randomBytes(12).toString('hex').toUpperCase()}`;
}

export function isValidReportIdFormat(reportId) {
  return typeof reportId === 'string' && /^SS-\d{4}-[A-Z0-9]{6,16}$/.test(reportId);
}
