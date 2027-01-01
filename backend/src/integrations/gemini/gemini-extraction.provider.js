import { extractSoilReportFromBuffer } from './gemini.service.js';

// The existing prompt already produces candidate fields. It has no evidence or
// confidence channel, so unsolicited coordinates and scores must never survive.
export const geminiExtractionProvider = {
  name: 'gemini',
  displayName: 'Google Gemini',
  async extract({ document, signal }) {
    const { rawResult: data, meta: metadata } = await extractSoilReportFromBuffer({
      buffer: document.buffer,
      mimeType: document.mimeType,
      signal,
    });
    if (Array.isArray(data?.samples)) {
      for (const sample of data.samples) {
        if (!Array.isArray(sample?.parameters)) continue;
        for (const row of sample.parameters) {
          if (row && typeof row === 'object') {
            delete row.evidence;
            delete row.confidence;
          }
        }
      }
    }
    return { data, metadata, warnings: [] };
  },
};
