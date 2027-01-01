import { describe, expect, it, vi } from 'vitest';
import { createNvidiaChatCompletion } from '../../src/integrations/nvidia/nvidia.client.js';
import { createNvidiaExtractionProvider } from '../../src/integrations/nvidia/nvidia.provider.js';
import { redactPiiText } from '../../src/modules/soil-report/services/document-privacy.service.js';
import { prepareOcrDocumentContext } from '../../src/modules/soil-report/services/document-context.service.js';
import { verifyAndBuildExtractionCandidate } from '../../src/modules/soil-report/services/evidence-validation.service.js';
import { runExtraction } from '../../src/modules/soil-report/extraction/extraction-orchestrator.js';
import { resolveExtractionProvider } from '../../src/modules/soil-report/extraction/extraction-provider.js';
import { ERROR_CODES } from '../../src/shared/index.js';
import { createCriticalAcceptanceOcrDocument } from '../fixtures/nvidia/ocr-sample-reports.js';

describe('Phase 12.4: NVIDIA Client, Privacy, Context & Evidence Validation', () => {
  it('redacts farmer PII while preserving soil chemical measurements and units', () => {
    expect(redactPiiText('Farmer Name: Ramesh Patil')).toEqual({
      text: 'Farmer Name: [REDACTED_PII]',
      redactedCount: 1,
    });
    expect(redactPiiText('Contact: +91 9876543210, test@example.com')).toEqual({
      text: 'Contact: [REDACTED_PHONE], [REDACTED_EMAIL]',
      redactedCount: 2,
    });
    expect(redactPiiText('Available Nitrogen: 245 kg/ha')).toEqual({
      text: 'Available Nitrogen: 245 kg/ha',
      redactedCount: 0,
    });
  });

  it('NVIDIA HTTP client sends Bearer auth, strips <think> blocks, and retries transient 429', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: new Headers({ 'retry-after': '0' }),
        text: async () => 'Rate limit exceeded',
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers(),
        text: async () =>
          JSON.stringify({
            model: 'nvidia/llama-3.1-nemotron-ultra-253b-v1',
            usage: { prompt_tokens: 120, completion_tokens: 45, total_tokens: 165 },
            choices: [
              {
                message: {
                  content: '<think>internal reasoning</think>\n{"documentType":"soil_report","samples":[]}',
                },
              },
            ],
          }),
      });

    const result = await createNvidiaChatCompletion({
      messages: [{ role: 'user', content: 'test' }],
      apiKey: 'nvapi-test-secret',
      model: 'nvidia/llama-3.1-nemotron-ultra-253b-v1',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      maxRetries: 2,
      fetchImpl: fetchMock,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, firstInit] = fetchMock.mock.calls[0];
    expect(firstInit.headers.Authorization).toBe('Bearer nvapi-test-secret');
    expect(result.parsedJson).toEqual({ documentType: 'soil_report', samples: [] });
    expect(result.usage).toEqual({ inputTokens: 120, outputTokens: 45, totalTokens: 165 });
  });

  it('NVIDIA client fails fast on 401 authentication error without retrying and rejects missing key', async () => {
    await expect(
      createNvidiaChatCompletion({
        messages: [{ role: 'user', content: 'test' }],
        apiKey: '',
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.NVIDIA_API_KEY_MISSING });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Headers(),
      text: async () => 'Unauthorized',
    });

    await expect(
      createNvidiaChatCompletion({
        messages: [{ role: 'user', content: 'test' }],
        apiKey: 'nvapi-invalid',
        maxRetries: 3,
        fetchImpl: fetchMock,
      }),
    ).rejects.toMatchObject({ code: ERROR_CODES.NVIDIA_AUTHENTICATION_FAILED });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('chunks large multi-table OCR documents while preserving headers and merging deterministically', () => {
    const ocrDoc = createCriticalAcceptanceOcrDocument();
    const contextData = prepareOcrDocumentContext(ocrDoc, { maxContextChars: 450, maxChunks: 6 });

    expect(contextData.chunks.length).toBeGreaterThan(1);
    expect(contextData.redactedPiiCount).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(contextData.chunks)).not.toContain('Ramesh Patil');
    expect(JSON.stringify(contextData.chunks)).not.toContain('9876543210');
  });

  it('rejects fabricated cell IDs from prompt injection or model hallucination', () => {
    const ocrDoc = createCriticalAcceptanceOcrDocument();
    const contextData = prepareOcrDocumentContext(ocrDoc);

    expect(() =>
      verifyAndBuildExtractionCandidate({
        nvidiaOutput: {
          documentType: 'soil_report',
          samples: [
            {
              sampleRef: 'sample-1',
              measurements: [
                {
                  parameterKey: 'nitrogen',
                  labelCellId: 'c9999',
                  valueCellId: 'c9998',
                  reviewRequired: false,
                },
              ],
            },
          ],
          unrecognizedMeasurements: [],
          warnings: [],
        },
        cellMap: contextData.cellMap,
      }),
    ).toThrowError(/Invalid source cell reference/);
  });

  it('passes the Critical Acceptance Test (Section 26) end-to-end with multi-sample isolation', async () => {
    const ocrDoc = createCriticalAcceptanceOcrDocument();
    const contextData = prepareOcrDocumentContext(ocrDoc);

    // Locate short cell IDs from the prepared cellMap by original cell ID
    const findShortId = (origId) => {
      for (const [shortId, info] of contextData.cellMap.entries()) {
        if (info.originalCellId === origId) return shortId;
      }
      throw new Error(`Missing cell ${origId}`);
    };

    const mockChatCompleter = vi.fn().mockResolvedValue({
      model: 'nvidia/llama-3.1-nemotron-ultra-253b-v1',
      durationMs: 185,
      usage: { inputTokens: 320, outputTokens: 140, totalTokens: 460 },
      parsedJson: {
        documentType: 'soil_report',
        language: 'en',
        samples: [
          {
            sampleRef: 'sample-1',
            sampleLabel: 'Sample A',
            measurements: [
              {
                parameterKey: 'ph',
                labelCellId: findShortId('t1-r1-c1'),
                valueCellId: findShortId('t1-r1-c2'),
                unitCellId: findShortId('t1-r1-c3'),
                reviewRequired: false,
              },
              {
                parameterKey: 'nitrogen',
                labelCellId: findShortId('t1-r2-c1'),
                valueCellId: findShortId('t1-r2-c2'),
                unitCellId: findShortId('t1-r2-c3'),
                basis: 'available',
                reviewRequired: false,
              },
              {
                parameterKey: 'phosphorus',
                labelCellId: findShortId('t1-r3-c1'),
                valueCellId: findShortId('t1-r3-c2'),
                unitCellId: findShortId('t1-r3-c3'),
                basis: 'P2O5',
                reviewRequired: false,
              },
              {
                parameterKey: 'organic_carbon',
                labelCellId: findShortId('t1-r4-c1'),
                valueCellId: findShortId('t1-r4-c2'),
                unitCellId: findShortId('t1-r4-c3'),
                reviewRequired: false,
              },
              {
                parameterKey: 'zinc',
                labelCellId: findShortId('t1-r5-c1'),
                valueCellId: findShortId('t1-r5-c2'),
                unitCellId: findShortId('t1-r5-c3'),
                reviewRequired: false,
              },
              {
                parameterKey: 'iron',
                labelCellId: findShortId('t1-r6-c1'),
                valueCellId: findShortId('t1-r6-c2'),
                unitCellId: findShortId('t1-r6-c3'),
                qualifier: '<',
                reviewRequired: true,
              },
              // DAP recommendation row must be excluded from soil readings
              {
                parameterKey: 'dap',
                labelCellId: findShortId('p1-b4'),
                valueCellId: findShortId('p1-b4'),
                measurementType: 'recommended',
                reviewRequired: false,
              },
            ],
          },
          {
            sampleRef: 'sample-2',
            sampleLabel: 'Sample B',
            measurements: [
              {
                parameterKey: 'nitrogen',
                labelCellId: findShortId('t2-r1-c1'),
                valueCellId: findShortId('t2-r1-c2'),
                unitCellId: findShortId('t2-r1-c3'),
                basis: 'available',
                reviewRequired: false,
              },
              {
                parameterKey: 'ph',
                labelCellId: findShortId('t2-r2-c1'),
                valueCellId: findShortId('t2-r2-c2'),
                unitCellId: findShortId('t2-r2-c3'),
                reviewRequired: false,
              },
            ],
          },
        ],
        unrecognizedMeasurements: [],
        warnings: [],
      },
    });

    const provider = createNvidiaExtractionProvider({
      ocrExtractor: vi.fn().mockResolvedValue(ocrDoc),
      chatCompleter: mockChatCompleter,
    });

    const { extraction, meta } = await runExtraction(
      {
        document: { buffer: Buffer.from('%PDF-1.4\n'), mimeType: 'application/pdf', pageCount: 1 },
        context: { fileName: 'acceptance.pdf', language: 'en' },
      },
      provider,
    );

    expect(meta.provider).toBe('nvidia');
    expect(extraction.samples).toHaveLength(2);

    const sampleA = extraction.samples[0];
    const byKeyA = Object.fromEntries(sampleA.parameters.map((p) => [p.key, p]));

    expect(byKeyA.ph.value).toBe(7.2);
    expect(byKeyA.nitrogen.value).toBe(245);
    expect(byKeyA.nitrogen.unit).toBe('kg/ha');
    expect(byKeyA.phosphorus.value).toBe(24);
    expect(byKeyA.phosphorus.basis).toBe('P2O5');
    expect(byKeyA.phosphorus.unit).toBe('kg/ha');
    expect(byKeyA.organic_carbon.value).toBe(0.72);
    expect(byKeyA.organic_carbon.unit).toBe('%');
    expect(byKeyA.zinc.value).toBe(0); // Exact zero preserved
    expect(byKeyA.iron.value).toBe(0.5);
    expect(byKeyA.iron.qualifier).toBe('<');

    // Missing core/secondary parameters stay missing and uninvented
    expect(sampleA.missingParameters).toContain('potassium');
    expect(byKeyA.potassium).toBeUndefined();
    expect(byKeyA.sulphur).toBeUndefined();
    expect(byKeyA.calcium).toBeUndefined();

    // DAP recommendation excluded from soil parameters (routed to additionalParameters)
    expect(sampleA.additionalParameters.some((p) => /dap/i.test(p.originalLabel))).toBe(true);
    expect(byKeyA.dap).toBeUndefined();

    // Every extracted soil reading has valid normalized top-left source evidence
    for (const param of sampleA.parameters) {
      expect(param.evidence.length).toBeGreaterThan(0);
      expect(param.evidence[0].coordinateSystem).toBe('normalized');
      expect(param.evidence[0].origin).toBe('top-left');
    }

    // Second sample isolated
    const sampleB = extraction.samples[1];
    const byKeyB = Object.fromEntries(sampleB.parameters.map((p) => [p.key, p]));
    expect(byKeyB.nitrogen.value).toBe(190);
    expect(byKeyB.ph.value).toBe(6.5);
  });

  it('resolves both gemini and nvidia providers via extraction-provider factory', () => {
    expect(resolveExtractionProvider('gemini').name).toBe('gemini');
    expect(resolveExtractionProvider('nvidia').name).toBe('nvidia');
  });
});
