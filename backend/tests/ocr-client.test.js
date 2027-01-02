import { afterEach, describe, expect, it, vi } from 'vitest';
import { envConfig } from '../src/config/environment.js';
import { checkOcrServiceHealth, extractDocument } from '../src/integrations/ocr/ocr.service.js';

describe('Phase 12.3 Node.js OCR Integration Client', () => {
  const originalFetch = globalThis.fetch;
  const originalEnabled = envConfig.ocrEnabled;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    envConfig.ocrEnabled = originalEnabled;
    vi.restoreAllMocks();
  });

  it('rejects extraction cleanly when OCR_ENABLED is false', async () => {
    envConfig.ocrEnabled = false;
    await expect(
      extractDocument({
        buffer: Buffer.from('%PDF-1.4 test'),
        mimeType: 'application/pdf',
        fileName: 'test.pdf',
      })
    ).rejects.toMatchObject({
      code: 'OCR_DISABLED',
      statusCode: 503,
    });

    const health = await checkOcrServiceHealth();
    expect(health.enabled).toBe(false);
  });

  it('validates and returns structured OCR document response when enabled', async () => {
    envConfig.ocrEnabled = true;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          schemaVersion: '1.0',
          documentType: 'digital_pdf',
          pageCount: 1,
          status: 'success',
          pages: [
            {
              pageNumber: 1,
              processingMethod: 'native_pdf',
              width: 595,
              height: 842,
              rotation: 0,
              textBlocks: [
                {
                  id: 'page-1-block-001',
                  text: 'Available Nitrogen 245 kg/ha',
                  confidence: null,
                  boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.04 },
                },
              ],
              tables: [],
              warnings: [],
            },
          ],
          warnings: [],
          processingMetadata: {
            durationMs: 12,
            ocrPages: 0,
            nativePages: 1,
            engine: 'pdfplumber',
            language: 'en',
          },
        }),
    });

    const result = await extractDocument({
      buffer: Buffer.from('%PDF-1.4 test'),
      mimeType: 'application/pdf',
      fileName: 'test.pdf',
    });

    expect(result.documentType).toBe('digital_pdf');
    expect(result.pages[0].textBlocks[0].id).toBe('page-1-block-001');
  });

  it('handles cancellation via AbortSignal', async () => {
    envConfig.ocrEnabled = true;
    const ac = new AbortController();
    ac.abort();

    globalThis.fetch = vi.fn().mockImplementation((_url, init) => {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      return Promise.reject(err);
    });

    await expect(
      extractDocument({
        buffer: Buffer.from('%PDF-1.4 test'),
        mimeType: 'application/pdf',
        fileName: 'test.pdf',
        signal: ac.signal,
      })
    ).rejects.toMatchObject({
      code: 'OCR_TIMEOUT',
      statusCode: 504,
    });
  });
});
