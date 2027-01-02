import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { loadEnvConfig } from '../src/config/index.js';
import {
  getCoreParameters,
  getMissingParameters,
  getParameterByKey,
  getParameterDisplayName,
  getParameterSymbol,
  getParametersByCategory,
  getSupportedUnits,
  isSupportedParameter,
  isUnitCompatible,
  normalizeUnit,
  resolveParameterByAlias,
  resolveSoilParameterDefinition,
  SOIL_PARAMETER_DICTIONARY as registry,
} from '../src/modules/soil-report/soil-report.constants.js';
import { runExtraction } from '../src/modules/soil-report/extraction/extraction-orchestrator.js';
import { resolveExtractionProvider } from '../src/modules/soil-report/extraction/extraction-provider.js';
import { validateMeasurementValue } from '../src/modules/soil-report/soil-report.validation.js';
import data from './fixtures/acceptance-report.json' with { type: 'json' };

const document = { buffer: Buffer.from('synthetic'), mimeType: 'application/pdf', pageCount: 1 };
const provider = (reply) => ({ name: 'mock', extract: vi.fn().mockResolvedValue(reply) });
const withRows = (...parameters) =>
  runExtraction(
    { document },
    provider({
      data: { documentType: 'soil_test_report', samples: [{ parameters }] },
    }),
  );
const n = { originalLabel: 'N', numericValue: 12, originalUnit: 'kg/ha' };
const cell = {
  evidenceId: 'cell-1',
  role: 'value',
  pageNumber: 1,
  rotation: 90,
  ocrConfidence: 0,
  boundingBox: { x: 0.4, y: 0.3, width: 0.6, height: 0.7 },
};

describe('shared registry', () => {
  it('indexes unique keys, symbols and all aliases without cross-key collisions', () => {
    expect(new Set(registry.map((d) => d.key)).size).toBe(23);
    for (const def of registry) {
      expect(getParameterByKey(def.key)).toBe(def);
      for (const label of def.aliases)
        expect(resolveParameterByAlias(label, { measurement: true }).definition).toBe(def);
      expect(def.mlEligible || def.agronomyEligible).toBe(false);
    }
    expect(getParametersByCategory('primary')).toHaveLength(3);
    expect(getCoreParameters()).toHaveLength(5);
    expect(getMissingParameters([{ key: 'ph', value: 0 }])).not.toContain('ph');
    expect(getParameterSymbol('zinc')).toBe('Zn');
    expect(getParameterDisplayName('iron')).toBe('Iron (Fe)');
    expect(() => getSupportedUnits('iron').push('kg/ha')).toThrow();
  });
  it.each([
    ['  AV.    N  ', 'nitrogen'],
    ['नाइट्रोजन', 'nitrogen'],
    ['पालाश', 'potassium'],
    ['पोटॅशियम', 'potassium'],
    ['जस्ता', 'zinc'],
    ['जस्त', 'zinc'],
    ['सेंद्रिय कर्ब', 'organic_carbon'],
    ['Organic C', 'organic_carbon'],
    ['K₂O', 'potassium'],
    ['available P₂O₅', 'phosphorus'],
    ['O.C.', 'organic_carbon'],
  ])('matches %s exactly', (label, key) =>
    expect(resolveParameterByAlias(label).definition.key).toBe(key),
  );

  it('does not guess from partial, ambiguous, unrelated or conflicting labels', () => {
    expect(resolveParameterByAlias('N').status).toBe('ambiguous');
    expect(resolveParameterByAlias('DAP (N)').status).toBe('unknown');
    expect(resolveParameterByAlias('<P').definition).toBeNull();
    expect(resolveSoilParameterDefinition('potassium', 'P')).toBeNull();
    expect(isSupportedParameter('__proto__')).toBe(false);
    expect(getSupportedUnits('unknown')).toEqual([]);
  });
  it.each([
    ['KG/HA', 'kg/ha'],
    ['mg / kg', 'mg/kg'],
    ['PPM', 'ppm'],
    ['Percent', '%'],
    ['g / kg', 'g/kg'],
    ['dS / m', 'dS/m'],
    ['mS/cm', 'mS/cm'],
    ['μS/cm', 'µS/cm'],
    ['meq/100g', 'cmol(+)/kg'],
  ])('normalizes %s without scaling', (raw, unit) =>
    expect(normalizeUnit(raw)).toEqual({ unit, isKnown: true }),
  );
  it('separates compatibility from conversion and validates bounds after lookup', () => {
    expect(normalizeUnit('   ').unit).toBeNull();
    expect(normalizeUnit('custom')).toEqual({ unit: 'custom', isKnown: false });
    expect(normalizeUnit('constructor').isKnown).toBe(false);
    expect(isUnitCompatible(getParameterByKey('ph'), null)).toBe(true);
    expect(isUnitCompatible(getParameterByKey('zinc'), 'kg/ha')).toBe(false);
    expect(validateMeasurementValue('Soil pH', 15, null).valid).toBe(false);
    expect(validateMeasurementValue('N', -1, 'kg/ha').valid).toBe(false);
    expect(validateMeasurementValue('N', ' ', 'kg/ha').valid).toBe(false);
    expect(validateMeasurementValue('N', null, null).valid).toBe(true);
  });
});

describe('provider boundary and chemical acceptance', () => {
  it('keeps oxide, zero, detection limit, raw units and independent samples without invented values', async () => {
    const mock = provider({
      data,
      metadata: { model: 'mock', privateField: 'omit' },
      warnings: ['Review'],
    });
    const signal = new AbortController().signal;
    const { extraction, meta } = await runExtraction({ document, signal }, mock);
    expect(mock.extract).toHaveBeenCalledTimes(1);
    expect(mock.extract.mock.calls[0][0].document.buffer).toBe(document.buffer);
    expect(mock.extract.mock.calls[0][0].signal).toBe(signal);
    expect(meta).not.toHaveProperty('privateField');
    expect(meta).not.toHaveProperty('model');
    expect(extraction.processing).not.toHaveProperty('model');
    expect(extraction).toMatchObject({
      schemaVersion: '2.0',
      processing: { provider: 'mock', pageCount: 1 },
      warnings: ['Review'],
    });
    const [a, b] = extraction.samples;
    expect(a.parameters.map((p) => [p.key, p.measurement.value, p.measurement.unit])).toEqual([
      ['ph', 7.2, null],
      ['nitrogen', 245, 'kg/ha'],
      ['phosphorus', 24, 'kg/ha'],
      ['zinc', 0, 'mg/kg'],
      ['organic_carbon', 0.65, '%'],
      ['iron', 0.5, 'mg/kg'],
    ]);
    expect(a.parameters[1].measurement.originalUnit).toBe('Kg/Ha');
    expect(a.parameters[2]).toMatchObject({
      originalLabel: 'Available P2O5',
      basis: 'P2O5',
      fraction: 'available',
    });
    expect(a.parameters[5].measurement).toMatchObject({
      qualifier: '<',
      originalValueText: '<0.5',
    });
    expect(a.missingParameters).toEqual(['potassium']);
    expect(a.additionalParameters).toMatchObject([
      { originalLabel: 'Recommended DAP', measurementType: 'recommended' },
    ]);
    expect(b.additionalParameters).toMatchObject([{ originalLabel: 'Other laboratory value' }]);
    expect(b.parameters[1].measurement.unit).toBeNull();
    expect(a.sampleId).not.toBe(b.sampleId);
    for (const p of a.parameters)
      expect(p).toMatchObject({
        sampleId: a.sampleId,
        evidence: [],
        confidence: null,
        mappingConfidence: null,
      });
  });
  it('does not convert mass, substitute carbon, or confuse total with available', async () => {
    const { extraction } = await withRows(
      ...['Total N', 'Available N', 'OC', 'OM', 'K₂O'].map((originalLabel) => ({
        ...n,
        originalLabel,
        originalUnit: 'mg/kg',
      })),
    );
    const rows = extraction.samples[0].parameters;
    expect(rows.map((r) => r.key)).toEqual([
      'nitrogen',
      'nitrogen',
      'organic_carbon',
      'organic_matter',
      'potassium',
    ]);
    expect(rows[0].fraction).toBe('total');
    expect(rows[1].fraction).toBe('available');
    expect(rows[4].measurement).toMatchObject({ value: 12, unit: 'mg/kg', basis: 'K2O' });
    expect(new Set(rows.map((r) => r.readingId)).size).toBe(5);
  });
  it('defaults to Gemini and rejects unsupported configuration without fallback', () => {
    expect(loadEnvConfig({}).soilExtractionProvider).toBe('gemini');
    expect(resolveExtractionProvider('gemini').name).toBe('gemini');
    expect(() => loadEnvConfig({ SOIL_EXTRACTION_PROVIDER: 'other' })).toThrow(
      /SOIL_EXTRACTION_PROVIDER/,
    );
    expect(() => resolveExtractionProvider('other')).toThrow(/Unsupported/);
  });
  it.each([
    {},
    { data: { samples: [] } },
    { data: { documentType: 'unknown', samples: [] } },
    { data: { ...data, samples: [data.samples[0], data.samples[0]] } },
  ])('rejects invalid provider results', async (result) => {
    await expect(runExtraction({ document }, provider(result))).rejects.toMatchObject({
      code: 'INVALID_EXTRACTION_RESPONSE',
      statusCode: 422,
    });
  });
  it('translates timeout and masks unknown errors', async () => {
    const mock = provider({});
    mock.extract
      .mockRejectedValueOnce({ name: 'TimeoutError' })
      .mockRejectedValueOnce(new Error('private diagnostic'));
    await expect(runExtraction({ document }, mock)).rejects.toMatchObject({
      code: 'EXTRACTION_TIMEOUT',
      statusCode: 504,
    });
    await expect(runExtraction({ document }, mock)).rejects.toMatchObject({
      code: 'AI_SERVICE_UNAVAILABLE',
      message: expect.not.stringContaining('private'),
    });
  });
  it('honors cancellation before and during execution', async () => {
    const controller = new AbortController();
    const mock = provider({ data });
    mock.extract.mockImplementationOnce(async () => {
      controller.abort();
      return { data };
    });
    for (let i = 0; i < 2; i++)
      await expect(
        runExtraction({ document, signal: controller.signal }, mock),
      ).rejects.toMatchObject({ code: 'EXTRACTION_TIMEOUT' });
    expect(mock.extract).toHaveBeenCalledTimes(1);
  });
  it('retains multiple evidence cells and leaves missing coordinates absent', async () => {
    const { extraction } = await withRows({
      ...n,
      evidence: [cell, { evidenceId: 'cell-2', role: 'unit', pageNumber: 1 }],
    });
    const cells = extraction.samples[0].parameters[0].evidence;
    expect(cells[0]).toMatchObject({ ...cell, origin: 'top-left', coordinateSystem: 'normalized' });
    expect(cells[1]).not.toHaveProperty('boundingBox');
  });
  it.each([
    { pageNumber: 0 },
    { pageNumber: 2 },
    { ocrConfidence: -1 },
    { ocrConfidence: 1.01 },
    { origin: 'bottom-left' },
    { coordinateSystem: 'pixels' },
    ...['x', 'y', 'width', 'height'].map((key) => ({
      boundingBox: { ...cell.boundingBox, [key]: key === 'width' || key === 'height' ? 0 : 0.8 },
    })),
  ])('rejects invalid evidence %j', async (invalid) => {
    await expect(withRows({ ...n, evidence: [{ ...cell, ...invalid }] })).rejects.toMatchObject({
      code: 'INVALID_SOURCE_EVIDENCE',
    });
  });
});

describe('review provenance', () => {
  const row = {
    sampleId: 'sample-1',
    readingId: 'reading-1',
    key: 'Fe',
    value: 0.4,
    unit: 'mg/kg',
    originalValue: 0.5,
    originalUnit: 'mg / kg',
    originalValueText: '<0.5',
    qualifier: '<',
    laboratoryStatus: 'Low',
    originalLabel: 'Iron',
    evidenceIds: ['cell-1'],
  };
  it('carries correction context without accepting verification or evidence claims', async () => {
    const { body } = await request(app)
      .post('/api/soil-reports/validate')
      .send({
        parameters: [
          {
            ...row,
            verified: true,
            provenanceTrusted: true,
            evidence: [cell],
            verificationStatus: 'verified',
            confidence: 1,
          },
        ],
      })
      .expect(200);
    const [result] = body.data.parameters;
    expect(result).toMatchObject({
      ...row,
      key: 'iron',
      corrected: true,
      verificationStatus: 'corrected',
      provenanceTrusted: false,
    });
    for (const field of ['evidence', 'verified', 'confidence'])
      expect(result).not.toHaveProperty(field);
  });
  it('rejects multiple sample identities, repeated IDs and non-measurements', async () => {
    for (const parameters of [
      [row, { ...row, sampleId: 'other', readingId: 'other' }],
      [row, row],
      [{ ...row, measurementType: 'recommended' }],
    ])
      await request(app).post('/api/soil-reports/validate').send({ parameters }).expect(400);
  });
});

it('loads legacy report details without inventing evidence', async () => {
  const { mapReportToDetail } = await import('../src/modules/reports/report.mapper.js');
  const snapshot = { soilAnalysis: { measurements: [{ key: 'ph', value: 7 }] } };
  expect(mapReportToDetail({ schemaVersion: '1.0', snapshot }).snapshot).toStrictEqual(snapshot);
});

it('discloses only the processor identity and refuses consent for another provider', async () => {
  const info = await request(app).get('/api/soil-reports/provider').expect(200);
  expect(info.body.data).toEqual({ name: 'gemini', displayName: 'Google Gemini' });
  const res = await request(app)
    .post('/api/soil-reports/extract')
    .field('consent', 'true')
    .field('consentProvider', 'other')
    .expect(400);
  expect(res.body.error.code).toBe('CONSENT_REQUIRED');
});

it('requires review for incompatible units and never treats a submitted ID as verification', async () => {
  const { body } = await request(app)
    .post('/api/soil-reports/validate')
    .send({
      parameters: [
        { key: 'ph', unit: null, value: 7, readingId: 'one', verificationStatus: 'verified' },
        { key: 'nitrogen', unit: 'dS/m', value: 20, readingId: 'two' },
        { key: 'iron', unit: 'unlisted', value: 1, readingId: 'three' },
        { key: 'potassium', unit: null, value: 5, readingId: 'four' },
      ],
    })
    .expect(200);
  expect(body.data.parameters.map((p) => p.verificationStatus)).toEqual([
    'unverified',
    'ambiguous',
    'ambiguous',
    'ambiguous',
  ]);
  expect(body.data.parameters.map((p) => p.unit)).toEqual([null, 'dS/m', 'unlisted', null]);
  expect(body.data.warnings).toHaveLength(3);
});
