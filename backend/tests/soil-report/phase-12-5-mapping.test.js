import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import {
  getRegisteredChemicalParameters,
  mapSampleToVerificationFields,
} from '../../src/modules/soil-report/services/parameter-mapping.service.js';

describe('Phase 12.5: Chemical Registry, Parameter Mapping & Validation API', () => {
  it('resolves registered aliases, separates duplicates & additional parameters, and tracks missing core keys', () => {
    const mapped = mapSampleToVerificationFields({
      sampleIndex: 1,
      sampleId: 'sample-1',
      parameters: [
        { key: 'नत्र', originalLabel: 'Available N', value: 245, unit: 'Kg/Ha', evidence: [] },
        { key: 'nitrogen', originalLabel: 'Available N (dup)', value: 270, unit: 'kg/ha', evidence: [] },
        { key: 'phosphorus', originalLabel: 'Available P2O5', value: 24, unit: 'kg/ha', basis: 'P2O5', evidence: [] },
        { key: 'zinc', originalLabel: 'Zn', value: 0, unit: 'mg/kg', evidence: [] },
        { key: 'silicon', originalLabel: 'Silicon', value: 12, unit: 'mg/kg', evidence: [] },
        { key: 'dap', originalLabel: 'Recommended DAP', value: 50, unit: 'kg/ha', measurementType: 'recommended', evidence: [] },
      ],
    });

    expect(mapped.fields.map((f) => f.key)).toEqual(['nitrogen', 'phosphorus', 'zinc']);
    expect(mapped.duplicatesByKey.nitrogen).toHaveLength(2);
    expect(mapped.additionalParameters).toHaveLength(2); // silicon + recommended DAP
    expect(mapped.missingParameters).toContain('potassium');
  });

  it('GET /api/soil-reports/registry returns the authoritative chemical parameter dictionary', async () => {
    const res = await request(app).get('/api/soil-reports/registry');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.parameters)).toBe(true);
    expect(res.body.data.parameters.length).toBe(getRegisteredChemicalParameters().length);
  });

  it('POST /api/soil-reports/validate accepts selectedSampleId, confirmed, and additionalParameters', async () => {
    const res = await request(app)
      .post('/api/soil-reports/validate')
      .send({
        selectedSampleId: 'sample-1',
        confirmed: true,
        parameters: [
          { key: 'nitrogen', value: 250, unit: 'kg/ha', originalValue: 245, originalUnit: 'kg/ha', sampleId: 'sample-1' },
          { key: 'zinc', value: 0, unit: 'mg/kg', originalValue: 0, originalUnit: 'mg/kg', sampleId: 'sample-1' },
        ],
        additionalParameters: [{ originalLabel: 'Silicon', value: 12, unit: 'mg/kg' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.parameters[0].verificationStatus).toBe('corrected');
    expect(res.body.data.parameters[1].value).toBe(0);
  });
});
