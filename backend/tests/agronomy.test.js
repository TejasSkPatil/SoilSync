import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import {
  convertArea,
  convertElementalToOxide,
  convertOxideToElemental,
  convertRatePerHaToPerAcre,
} from '../src/shared/units/unit-converter.js';
import {
  balanceFertilizerProducts,
  calculateProcurementBags,
  calculateProductNutrientContribution,
  calculateSingleProductMass,
} from '../src/modules/agronomy/engine/fertilizer-balancer.js';
import {
  calculateNutrientBalance,
  calculatePreviousApplicationCredits,
} from '../src/modules/agronomy/engine/nutrient-credit.js';
import { interpretSoilParameters } from '../src/modules/agronomy/engine/soil-interpreter.js';
import { runAgronomicCalculation } from '../src/modules/agronomy/engine/calculation-engine.js';
import { GUIDELINE_REGISTRY } from '../src/modules/agronomy/guidelines/guideline-registry.js';

const APPROVED_SYNTHETIC_GUIDELINE = [
  {
    ...GUIDELINE_REGISTRY[0],
    id: 'synthetic-approved-test-guideline',
    status: 'approved',
    reviewStatus: 'approved',
  },
];

const VALID_CONTEXT = {
  schemaVersion: '1.0',
  crop: { type: 'maize', stage: 'planning' },
  farm: {
    area: { value: 2, unit: 'acre' },
    location: { state: 'Maharashtra', district: 'Pune' },
    season: 'kharif',
  },
  irrigation: { method: 'drip' },
  soil: {
    selectedSampleIndex: 1,
    verifiedParameters: [
      { key: 'ph', value: 6.8, unit: 'pH' },
      { key: 'nitrogen', value: 195, unit: 'kg/ha' },
      { key: 'phosphorus', value: 18, unit: 'kg/ha' },
      { key: 'potassium', value: 210, unit: 'kg/ha' },
    ],
  },
  history: {
    fertilizerApplications: [],
    organicApplications: [],
  },
};

describe('Phase 6 Fundamental Arithmetic & Invariant Tests', () => {
  it('Test 1 & 2: converts 2 acres to 0.80937128448 ha and 100 kg/ha to 40.468564224 kg/acre', () => {
    const area = convertArea(2, 'acre');
    expect(area.areaHectares).toBeCloseTo(0.80937128448, 10);
    expect(convertRatePerHaToPerAcre(100)).toBeCloseTo(40.468564224, 9);
  });

  it('Test 3, 4 & 5: single and multi-nutrient product mass & composition', () => {
    expect(calculateSingleProductMass(46, 46)).toBeCloseTo(100, 6);
    const ureaContrib = calculateProductNutrientContribution(100, { N: 46, P2O5: 0, K2O: 0 });
    expect(ureaContrib.N).toBeCloseTo(46, 6);

    const dapContrib = calculateProductNutrientContribution(100, { N: 18, P2O5: 46, K2O: 0 });
    expect(dapContrib.N).toBeCloseTo(18, 6);
    expect(dapContrib.P2O5).toBeCloseTo(46, 6);
    expect(dapContrib.K2O).toBe(0);
  });

  it('Test 6: prevents double counting N supplied by DAP when balancing 64 kg N and 46 kg P2O5', () => {
    const balanced = balanceFertilizerProducts({
      remainingNutrientsKgHa: { N: 64, P2O5: 46, K2O: 0 },
      fieldAreaHectares: 1,
    });

    const dap = balanced.fertilizerProducts.find((p) => p.shortName === 'DAP');
    const urea = balanced.fertilizerProducts.find((p) => p.shortName === 'Urea');
    expect(dap.kgPerHectare).toBeCloseTo(100, 2);
    expect(urea.kgPerHectare).toBeCloseTo(100, 2);
    expect(balanced.totalSuppliedKgHa.N).toBeCloseTo(64, 2);
    expect(balanced.totalSuppliedKgHa.P2O5).toBeCloseTo(46, 2);
  });

  it('Test 7 & 9: previous bag weight and procurement rounding without increasing application dose', () => {
    const prev = calculatePreviousApplicationCredits({
      fertilizerApplications: [
        { product: 'urea', quantity: 2, unit: 'bags', bagWeightKg: 45, samplingRelation: 'after_sampling' },
      ],
      fieldAreaHectares: 1,
    });
    expect(prev.entries[0].rateKgHa).toBeCloseTo(90, 2);

    const bags = calculateProcurementBags(110, 45);
    expect(bags.wholeBagsToPurchase).toBe(3);
    expect(bags.purchasedKg).toBe(135);
    expect(bags.applicationKg).toBe(110);
    expect(bags.leftoverKg).toBe(25);
  });

  it('Test 10: clamps excess nutrient credits to zero and generates warning', () => {
    const balance = calculateNutrientBalance({
      requiredKgHa: { N: 40, P2O5: 20, K2O: 20 },
      previousCreditsKgHa: { N: 50, P2O5: 0, K2O: 0 },
    });
    expect(balance.remainingKgHa.N).toBe(0);
    expect(balance.excessKgHa.N).toBe(10);
    expect(balance.warnings.length).toBe(1);
  });

  it('Test 11, 12 & 14: missing values remain unknown, ppm flagged, zero composition throws', () => {
    const interp = interpretSoilParameters([
      { key: 'phosphorus', value: null, unit: 'kg/ha' },
      { key: 'nitrogen', value: 50, unit: 'ppm' },
    ]);
    expect(interp.interpretations[0].classification).toBe('Unknown');
    expect(interp.interpretations[1].classification).toBe('Needs Review');
    expect(interp.warnings.length).toBe(1);

    expect(() => calculateSingleProductMass(46, 0)).toThrow();
  });

  it('supports P <-> P2O5 and K <-> K2O chemical basis conversions', () => {
    expect(convertElementalToOxide('P', 10)).toBeCloseTo(22.914, 3);
    expect(convertOxideToElemental('P2O5', 22.914)).toBeCloseTo(10, 3);
    expect(convertElementalToOxide('K', 10)).toBeCloseTo(12.046, 3);
    expect(convertOxideToElemental('K2O', 12.046)).toBeCloseTo(10, 3);
  });

  it('Invariant: equivalent acre and hectare inputs produce equivalent total field product quantities', () => {
    const resAcres = runAgronomicCalculation(VALID_CONTEXT, {
      customRegistry: APPROVED_SYNTHETIC_GUIDELINE,
    });
    const resHectares = runAgronomicCalculation(
      {
        ...VALID_CONTEXT,
        farm: { ...VALID_CONTEXT.farm, area: { value: 0.80937128448, unit: 'hectare' } },
      },
      { customRegistry: APPROVED_SYNTHETIC_GUIDELINE }
    );

    expect(resAcres.actionable).toBe(true);
    expect(resHectares.actionable).toBe(true);
    expect(resAcres.fertilizerProducts[0].totalFieldKg).toBeCloseTo(
      resHectares.fertilizerProducts[0].totalFieldKg,
      2
    );
  });

  it('Safety gate: withholds actionable quantities when guideline is pending_review', () => {
    const res = runAgronomicCalculation(VALID_CONTEXT);
    expect(res.actionable).toBe(false);
    expect(res.status).toBe('needs_review');
    expect(res.fertilizerProducts).toEqual([]);
    expect(res.warnings.some((w) => w.code === 'GUIDELINE_REVIEW_REQUIRED')).toBe(true);
  });

  it('Safety gate: withholds actionable quantities when previous bag weight is unknown', () => {
    const res = runAgronomicCalculation(
      {
        ...VALID_CONTEXT,
        history: {
          fertilizerApplications: [{ product: 'urea', quantity: 2, unit: 'bags' }],
          organicApplications: [],
        },
      },
      { customRegistry: APPROVED_SYNTHETIC_GUIDELINE }
    );
    expect(res.actionable).toBe(false);
    expect(res.warnings.some((w) => w.code === 'PREVIOUS_APPLICATION_UNRESOLVED')).toBe(true);
  });
});

describe('Agronomy Express API Integration Tests', () => {
  it('GET /api/agronomy/coverage returns crop coverage matrix', async () => {
    const res = await request(app).get('/api/agronomy/coverage');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.coverage.length).toBe(5);
  });

  it('GET /api/agronomy/fertilizers returns fertilizer product catalog', async () => {
    const res = await request(app).get('/api/agronomy/fertilizers');
    expect(res.status).toBe(200);
    expect(res.body.data.fertilizers.some((f) => f.shortName === 'DAP')).toBe(true);
  });

  it('GET /api/agronomy/guidelines/:id returns public guideline metadata or 404', async () => {
    const okRes = await request(app).get('/api/agronomy/guidelines/maharashtra-maize-mpkv-v1');
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.reviewStatus).toBe('pending_review');

    const notFound = await request(app).get('/api/agronomy/guidelines/nonexistent');
    expect(notFound.status).toBe(404);
  });

  it('POST /api/agronomy/calculate returns needs_review for unapproved guideline without Gemini/ML', async () => {
    const res = await request(app)
      .post('/api/agronomy/calculate')
      .send({ farmingContext: VALID_CONTEXT });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.actionable).toBe(false);
    expect(res.body.data.status).toBe('needs_review');
    expect(res.body.data.calculationTrace.length).toBeGreaterThan(0);
  });
});
