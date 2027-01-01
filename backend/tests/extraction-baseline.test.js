import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { envConfig } from '../src/config/index.js';
import { getGeminiClient } from '../src/integrations/gemini/gemini.client.js';

vi.mock('../src/integrations/gemini/gemini.client.js', () => ({ getGeminiClient: vi.fn() }));

const folder = new URL('./fixtures/extraction/', import.meta.url);
const read = (name) => readFileSync(new URL(name, folder));
const cases = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => ({ name, ...JSON.parse(read(name)) }));
const upload = (bytes, filename, contentType) =>
  request(app)
    .post('/api/soil-reports/extract')
    .field('consent', 'true')
    .attach('report', bytes, { filename, contentType });

afterEach(() => vi.resetAllMocks());

describe('Synthetic extraction through HTTP with a mocked SDK', () => {
  it.each(cases)('$name', async ({ provider, expected }) => {
    const generateContent = vi.fn().mockResolvedValue({ text: JSON.stringify(provider) });
    getGeminiClient.mockReturnValue({ models: { generateContent } });
    // The document exercises transport and validation. Each SDK reply isolates a mapping case.
    const { body } = await upload(
      read(expected.file ?? 'report.pdf'),
      'report.pdf',
      'application/pdf',
    ).expect(expected.code ? 422 : 200);
    expect(generateContent).toHaveBeenCalledTimes(1);
    if (expected.code) {
      expect(body.error.code).toBe(expected.code);
      return;
    }
    expect(body.data.extractionStatus).toBe(expected.status);
    expect(body.data.language).toBe(provider.language);
    expect(body.data.samples).toHaveLength(expected.rows.length);
    body.data.samples.forEach((sample, index) => {
      const input = provider.samples[index];
      expect(sample.sampleIndex).toBe(input.sampleIndex);
      expect(sample.sampleLabel).toBe(input.sampleLabel);
      expect(sample.parameters).toMatchObject(expected.rows[index]);
      expect(sample.additionalParameters).toMatchObject(expected.additional?.[index] ?? []);
      const ordered = [...sample.parameters, ...sample.additionalParameters].sort(
        (a, b) => Number(a.readingId.split('-').at(-1)) - Number(b.readingId.split('-').at(-1)),
      );
      expect(ordered.map((p) => p.originalUnit)).toEqual(
        input.parameters.map((p) => p.originalUnit),
      );
      expect(sample.missingParameters).toEqual(
        ['ph', 'nitrogen', 'phosphorus', 'potassium', 'organic_carbon'].filter(
          (key) => !expected.rows[index].some((row) => row.key === key),
        ),
      );
    });
  });

  it('uses detected PNG bytes even when the declared type is PDF', async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: JSON.stringify(cases[0].provider) });
    getGeminiClient.mockReturnValue({ models: { generateContent } });
    const { body } = await upload(read('report.png'), 'report.pdf', 'application/pdf').expect(200);
    expect(body.meta.fileMimeType).toBe('image/png');
    expect(body.data.samples[0].parameters).toMatchObject(cases[0].expected.rows[0]);
  });

  it('rejects an oversized multipart file before provider access', async () => {
    const bytes = Buffer.alloc(envConfig.maxUploadSizeBytes + 1);
    const { body } = await upload(bytes, 'report.pdf', 'application/pdf').expect(413);
    expect(body.error.code).toBe('FILE_TOO_LARGE');
    expect(getGeminiClient).not.toHaveBeenCalled();
  });

  it('normalizes a corrected scientific notation reading and distinguishes restored zero', async () => {
    const parameter = { key: 'nitrogen', originalValue: 0, originalUnit: 'kg/ha' };
    for (const [value, unit, status] of [
      ['1.2e2', 'kg per hectare', 'corrected'],
      [0, 'kg/ha', 'verified'],
    ]) {
      const { body } = await request(app)
        .post('/api/soil-reports/validate')
        .send({ parameters: [{ ...parameter, value, unit }] })
        .expect(200);
      expect(body.data.parameters).toMatchObject([
        { key: 'nitrogen', value: Number(value), unit: 'kg/ha', verificationStatus: status },
      ]);
    }
  });
});

describe('Gemini adapter guarantees', () => {
  it('strips unsolicited provider confidence and evidence while preserving metadata', async () => {
    const provider = structuredClone(cases[0].provider);
    Object.assign(provider.samples[0].parameters[0], {
      evidence: [{ evidenceId: 'invented', pageNumber: 1 }],
      confidence: 0.98,
    });
    const generateContent = vi.fn().mockResolvedValue({ text: JSON.stringify(provider) });
    getGeminiClient.mockReturnValue({ models: { generateContent } });
    const { body } = await upload(read('report.pdf'), 'report.pdf', 'application/pdf').expect(200);
    expect(body.data.processing).toMatchObject({ provider: 'gemini', pageCount: 1 });
    expect(body.data.samples[0].parameters[0]).toMatchObject({
      confidence: null,
      mappingConfidence: null,
      evidence: [],
      source: 'provider_extracted',
    });
  });

  it('rejects malformed JSON safely without retrying a parse error', async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: '{invalid' });
    getGeminiClient.mockReturnValue({ models: { generateContent } });
    const { body } = await upload(read('report.pdf'), 'report.pdf', 'application/pdf').expect(422);
    expect(body.error.code).toBe('INVALID_EXTRACTION_RESPONSE');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});
