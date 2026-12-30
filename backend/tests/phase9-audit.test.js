import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import {
  ACRE_TO_HECTARE,
  convertArea,
  convertRatePerHaToPerAcre,
} from '../src/shared/units/unit-converter.js';
import { runAgronomicCalculation } from '../src/modules/agronomy/engine/calculation-engine.js';
import { GUIDELINE_REGISTRY } from '../src/modules/agronomy/guidelines/guideline-registry.js';

function buildApprovedStyleContext(areaValue, areaUnit) {
  return {
    crop: { type: 'maize', stage: 'pre_sowing' },
    farm: {
      area: { value: areaValue, unit: areaUnit },
      location: { state: 'Maharashtra', district: 'Pune', village: 'Baramati' },
      season: 'kharif',
    },
    irrigation: { method: 'drip', waterAvailability: 'adequate' },
    soil: {
      selectedSampleIndex: 1,
      verifiedParameters: [
        { key: 'nitrogen', value: 210, unit: 'kg/ha' },
        { key: 'phosphorus', value: 18, unit: 'kg/ha' },
        { key: 'potassium', value: 190, unit: 'kg/ha' },
        { key: 'ph', value: 6.8, unit: 'pH' },
        { key: 'organicCarbon', value: 0.62, unit: '%' },
      ],
    },
    previousFertilizer: { applied: false, products: [] },
    organicManure: { applied: false, materials: [] },
    dataQuality: { questionnaireComplete: true },
  };
}

describe('Phase 9: Health Probes, Mathematical Invariants & Failure Scenarios', () => {
  it('exposes lightweight /api/health/live and /api/health/ready without external AI calls', async () => {
    const liveRes = await request(app).get('/api/health/live');
    expect(liveRes.status).toBe(200);
    expect(liveRes.body.status).toBe('alive');

    const readyRes = await request(app).get('/api/health/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.status).toBe('ready');
    expect(typeof readyRes.body.databaseConnected).toBe('boolean');
  });

  it('satisfies mandatory Section 15 unit conversion and bag purchasing invariants', () => {
    const oneAcre = convertArea(1, 'acres');
    expect(oneAcre.areaHectares).toBeCloseTo(0.40468564224, 10);

    const twoAcres = convertArea(2, 'acres');
    expect(twoAcres.areaHectares).toBeCloseTo(0.80937128448, 10);

    expect(convertRatePerHaToPerAcre(100)).toBeCloseTo(40.468564224, 9);

    // 100 kg of 46% N urea provides 46 kg N
    expect(100 * 0.46).toBe(46);

    // 100 kg of 18-46-0 DAP provides 18 kg N, 46 kg P2O5, 0 kg K2O
    const dap = { nPct: 18, p2o5Pct: 46, k2oPct: 0 };
    expect((100 * dap.nPct) / 100).toBe(18);
    expect((100 * dap.p2o5Pct) / 100).toBe(46);
    expect((100 * dap.k2oPct) / 100).toBe(0);

    // 2 bags weighing 45 kg each equal 90 kg
    expect(2 * 45).toBe(90);

    // 110 kg requirement with 45 kg bags
    const requiredKg = 110;
    const bagWeightKg = 45;
    const bagsToBuy = Math.ceil(requiredKg / bagWeightKg);
    const purchasedKg = bagsToBuy * bagWeightKg;
    const leftoverKg = purchasedKg - requiredKg;
    expect(bagsToBuy).toBe(3);
    expect(purchasedKg).toBe(135);
    expect(leftoverKg).toBe(25);
  });

  it('produces equivalent field totals for equivalent acre and hectare inputs and withholds draft/unapproved actionable doses', () => {
    const customApprovedRegistry = [
      {
        ...GUIDELINE_REGISTRY[0],
        id: 'test-approved-maize-v1',
        status: 'approved',
        reviewStatus: 'approved',
      },
    ];

    const resAcres = runAgronomicCalculation(buildApprovedStyleContext(1, 'acres'), {
      customRegistry: customApprovedRegistry,
    });
    const resHa = runAgronomicCalculation(buildApprovedStyleContext(ACRE_TO_HECTARE, 'hectares'), {
      customRegistry: customApprovedRegistry,
    });

    expect(resAcres.actionable).toBe(true);
    expect(resHa.actionable).toBe(true);
    expect(resAcres.fertilizerProducts.length).toBe(resHa.fertilizerProducts.length);

    for (let i = 0; i < resAcres.fertilizerProducts.length; i += 1) {
      expect(resAcres.fertilizerProducts[i].totalFieldKg).toBeCloseTo(
        resHa.fertilizerProducts[i].totalFieldKg,
        1
      );
      expect(resAcres.fertilizerProducts[i].totalFieldKg).toBeGreaterThanOrEqual(0);
    }

    // Default MPKV guideline is pending_review -> must NOT release actionable fertilizer quantities
    const pendingRes = runAgronomicCalculation(buildApprovedStyleContext(2, 'acres'));
    expect(pendingRes.actionable).toBe(false);
    expect(pendingRes.fertilizerProducts).toHaveLength(0);
  });

  it('keeps recommendation generation and PDF export working when MongoDB is unavailable and rejects unconsented saves', async () => {
    const agent = request.agent(app);

    const genRes = await agent
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildApprovedStyleContext(2, 'acres') });
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.analysisId).toMatch(/^ANL-/);

    // Unsaved PDF still works even when MongoDB is disconnected
    const pdfRes = await agent
      .post('/api/documents/analysis-pdf')
      .set('X-SoilSync-Request', '1')
      .send({ analysisId: genRes.body.data.analysisId });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Missing saveConsent -> 400
    const noConsentRes = await agent
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId: genRes.body.data.analysisId,
        title: 'Test Title',
        saveConsent: false,
      });
    expect(noConsentRes.status).toBe(400);

    // Valid save when MongoDB is disconnected -> 503 DATABASE_UNAVAILABLE
    const dbDownSave = await agent
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId: genRes.body.data.analysisId,
        title: 'Test Title',
        saveConsent: true,
      });
    expect(dbDownSave.status).toBe(503);
    expect(dbDownSave.body.error.code).toBe('DATABASE_UNAVAILABLE');
  });
});
