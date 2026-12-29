import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { PDFDocument } from 'pdf-lib';
import app from '../src/app.js';
import * as geminiClientModule from '../src/integrations/gemini/gemini.client.js';
import {
  normalizeUnit,
  resolveSoilParameterDefinition,
} from '../src/modules/soil-report/soil-report.constants.js';
import { mapGeminiExtractionToResponse } from '../src/modules/soil-report/soil-report.mapper.js';
import { validateMeasurementValue } from '../src/modules/soil-report/soil-report.validation.js';

async function createSyntheticPdfBuffer(pageCount = 1) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 400]);
    page.drawText(`Synthetic Soil Report Fixture Page ${i + 1}`, { x: 40, y: 340, size: 14 });
  }
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

// Minimal valid 1x1 PNG buffer
const SYNTHETIC_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

describe('Soil Parameter Dictionary, Units & Validation', () => {
  it('resolves aliases including English and regional labels', () => {
    expect(resolveSoilParameterDefinition(null, 'Available Nitrogen')?.key).toBe('nitrogen');
    expect(resolveSoilParameterDefinition(null, 'O.C.')?.key).toBe('organic_carbon');
    expect(resolveSoilParameterDefinition(null, 'E.C.')?.key).toBe('electrical_conductivity');
    expect(resolveSoilParameterDefinition(null, 'नत्र')?.key).toBe('nitrogen');
  });

  it('normalizes equivalent units and preserves unknown units for review', () => {
    expect(normalizeUnit('Kg/Ha')).toEqual({ unit: 'kg/ha', isKnown: true });
    expect(normalizeUnit('kg per hectare')).toEqual({ unit: 'kg/ha', isKnown: true });
    expect(normalizeUnit('percent')).toEqual({ unit: '%', isKnown: true });
    expect(normalizeUnit('custom_unit')).toEqual({ unit: 'custom_unit', isKnown: false });
  });

  it('enforces physical bounds and keeps zero distinct from missing', () => {
    expect(validateMeasurementValue('ph', 15, 'pH').valid).toBe(false);
    expect(validateMeasurementValue('ph', -1, 'pH').valid).toBe(false);
    expect(validateMeasurementValue('ph', 6.8, 'pH').valid).toBe(true);
    expect(validateMeasurementValue('nitrogen', -5, 'kg/ha').valid).toBe(false);

    const zeroCheck = validateMeasurementValue('nitrogen', 0, 'kg/ha');
    expect(zeroCheck.valid).toBe(true);
    expect(zeroCheck.warnings.length).toBeGreaterThan(0);

    const missingCheck = validateMeasurementValue('nitrogen', null, 'kg/ha');
    expect(missingCheck.valid).toBe(true);
    expect(missingCheck.warnings.length).toBe(0);
  });

  it('maps multiple soil samples independently and flags duplicates/missing parameters', () => {
    const mapped = mapGeminiExtractionToResponse({
      documentType: 'soil_test_report',
      language: 'en',
      reportMetadata: { laboratoryName: 'Synthetic Agri Lab' },
      samples: [
        {
          sampleIndex: 1,
          sampleLabel: 'Plot A',
          parameters: [
            {
              key: 'nitrogen',
              originalLabel: 'Av. N',
              rawValue: '180',
              numericValue: 180,
              originalUnit: 'Kg/Ha',
              sourcePage: 1,
            },
          ],
        },
        {
          sampleIndex: 2,
          sampleLabel: 'Plot B',
          parameters: [
            {
              key: 'ph',
              originalLabel: 'Soil pH',
              rawValue: '7.1',
              numericValue: 7.1,
              sourcePage: 2,
            },
          ],
        },
      ],
    });

    expect(mapped.samples).toHaveLength(2);
    expect(mapped.samples[0].parameters[0].unit).toBe('kg/ha');
    expect(mapped.samples[0].missingParameters).toContain('phosphorus');
    expect(mapped.samples[1].parameters[0].value).toBe(7.1);
    expect(mapped.extractionStatus).toBe('needs_review');
  });
});

describe('POST /api/soil-reports/extract Integration Tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects missing consent', async () => {
    const pdf = await createSyntheticPdfBuffer(1);
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .attach('report', pdf, 'soil.pdf');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CONSENT_REQUIRED');
  });

  it('rejects missing file', async () => {
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('FILE_REQUIRED');
  });

  it('rejects empty file', async () => {
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', Buffer.alloc(0), 'empty.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EMPTY_FILE');
  });

  it('rejects disguised non-PDF text file via magic bytes', async () => {
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', Buffer.from('not a real pdf'), 'fake.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  it('rejects corrupted PDF bytes', async () => {
    const corruptedPdf = Buffer.from('%PDF-1.4\n%%corrupted-body-bytes');
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', corruptedPdf, 'corrupted.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CORRUPTED_FILE');
  });

  it('rejects PDF exceeding MAX_PDF_PAGES', async () => {
    const bigPdf = await createSyntheticPdfBuffer(12);
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', bigPdf, 'many-pages.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PDF_PAGE_LIMIT_EXCEEDED');
  });

  it('extracts valid PDF using mocked Gemini response', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            documentType: 'soil_test_report',
            language: 'en',
            reportMetadata: { laboratoryName: 'Synthetic Lab', samplingDepth: '0-15 cm' },
            samples: [
              {
                sampleIndex: 1,
                parameters: [
                  {
                    key: 'nitrogen',
                    originalLabel: 'Available Nitrogen',
                    rawValue: '195',
                    numericValue: 195,
                    originalUnit: 'Kg/Ha',
                    sourcePage: 1,
                  },
                  {
                    key: 'ph',
                    originalLabel: 'pH',
                    rawValue: '6.8',
                    numericValue: 6.8,
                    sourcePage: 1,
                  },
                ],
              },
            ],
          }),
        }),
      },
    });

    const pdf = await createSyntheticPdfBuffer(1);
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', pdf, 'synthetic-soil.pdf');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.samples[0].parameters[0].unit).toBe('kg/ha');
    expect(res.body.meta.requestId).toBeDefined();
  });

  it('extracts valid PNG image using mocked Gemini response', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            documentType: 'soil_health_card',
            language: 'en',
            samples: [
              {
                sampleIndex: 1,
                parameters: [
                  {
                    key: 'zinc',
                    originalLabel: 'Zn',
                    rawValue: '< 0.5',
                    numericValue: 0.5,
                    originalUnit: 'ppm',
                    qualifier: '<',
                    sourcePage: 1,
                  },
                ],
              },
            ],
          }),
        }),
      },
    });

    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', SYNTHETIC_PNG_BUFFER, 'soil-card.png');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.samples[0].parameters[0].qualifier).toBe('<');
  });

  it('returns 422 UNSUPPORTED_DOCUMENT for non-soil document', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            documentType: 'unsupported_document',
            samples: [],
          }),
        }),
      },
    });

    const pdf = await createSyntheticPdfBuffer(1);
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', pdf, 'invoice.pdf');

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('UNSUPPORTED_DOCUMENT');
  });

  it('returns 422 INVALID_EXTRACTION_RESPONSE when Gemini returns malformed schema', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({ unexpected: 'shape' }),
        }),
      },
    });

    const pdf = await createSyntheticPdfBuffer(1);
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', pdf, 'bad-json.pdf');

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_EXTRACTION_RESPONSE');
  });

  it('returns 429 AI_RATE_LIMITED when Gemini returns quota error', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockRejectedValue({ status: 429, message: 'Quota exceeded' }),
      },
    });

    const pdf = await createSyntheticPdfBuffer(1);
    const res = await request(app)
      .post('/api/soil-reports/extract')
      .field('consent', 'true')
      .attach('report', pdf, 'rate-limit.pdf');

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('AI_RATE_LIMITED');
  });
});

describe('POST /api/soil-reports/validate Integration Tests', () => {
  it('validates and normalizes reviewed measurements', async () => {
    const res = await request(app)
      .post('/api/soil-reports/validate')
      .send({
        parameters: [
          {
            key: 'nitrogen',
            value: 200,
            unit: 'Kg/Ha',
            originalValue: 180,
            originalUnit: 'Kg/Ha',
          },
          { key: 'ph', value: 6.8, unit: 'pH' },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.parameters[0].unit).toBe('kg/ha');
    expect(res.body.data.parameters[0].verificationStatus).toBe('corrected');
  });

  it('rejects invalid pH values outside 0-14', async () => {
    const res = await request(app)
      .post('/api/soil-reports/validate')
      .send({
        parameters: [{ key: 'ph', value: 16.5, unit: 'pH' }],
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_MEASUREMENT');
  });
});
