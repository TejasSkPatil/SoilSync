import { describe, expect, it } from 'vitest';
import { envConfig } from '../../src/config/index.js';
import { nvidiaExtractionProvider } from '../../src/integrations/nvidia/nvidia.provider.js';
import { runExtraction } from '../../src/modules/soil-report/extraction/extraction-orchestrator.js';
import { createCriticalAcceptanceOcrDocument } from '../fixtures/nvidia/ocr-sample-reports.js';

describe.runIf(process.env.RUN_LIVE_NVIDIA_TESTS === 'true')('Live NVIDIA Nemotron API Integration (Opt-in)', () => {
  it('extracts evidence-backed readings from a synthetic OCR document', async () => {
    // Use the same response format, schema checks and evidence adapter as an upload.
    // Fixture data bypasses the OCR service and never includes a farmer document.
    const { extraction, meta } = await runExtraction({
      document: { mimeType: 'application/pdf', pageCount: 1 },
      context: { ocrDocument: createCriticalAcceptanceOcrDocument() },
    }, nvidiaExtractionProvider);

    expect(meta.durationMs).toBeGreaterThan(0);
    expect(meta.provider).toBe('nvidia');
    const readings = extraction.samples.flatMap(sample => sample.parameters);
    expect(readings.length).toBeGreaterThan(0);
    expect(readings.some(row => row.key === 'ph' && row.value === 7.2 && row.evidence.length > 0)).toBe(true);
    expect(readings.some(row => /\bdap\b/i.test(row.originalLabel))).toBe(false);
  }, envConfig.nvidiaTimeoutMs * (envConfig.nvidiaMaxRetries + 1) + 10000);
});
