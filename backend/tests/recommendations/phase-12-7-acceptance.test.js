import { describe, expect, it, vi } from 'vitest';
import {
  createVerifiedSoilSnapshot,
  isRecommendationStale,
} from '../../src/modules/recommendations/services/verified-snapshot.service.js';
import { validateRecommendationOutput } from '../../src/modules/recommendations/validators/recommendation.validator.js';
import { generateEvidenceBasedRecommendation } from '../../src/modules/recommendations/recommendation-orchestrator.js';
import { envConfig } from '../../src/config/index.js';

const APPROVED_SYNTHETIC_RULES = [
  {
    id: 'synthetic-maize-kharif-v1',
    crop: 'maize',
    state: 'Maharashtra',
    season: 'kharif',
    status: 'approved',
    reviewStatus: 'approved',
    requiredPhosphorusBasis: 'P2O5',
    nutrientRequirementsKgHa: { N: 120, P2O5: 60, K2O: 40 },
    referenceTitle: 'Synthetic Approved Maize Test Rule',
    organization: 'Test Agronomy Board',
  },
];

function makeContext(overrides = {}) {
  return {
    crop: { type: 'maize', stage: 'planning' },
    farm: {
      area: { value: 1, unit: 'acre' },
      location: { state: 'Maharashtra', district: 'Pune' },
      season: 'kharif',
    },
    irrigation: { method: 'drip' },
    soil: {
      selectedSampleIndex: 1,
      verifiedParameters: [
        { key: 'ph', value: 6.8, unit: 'pH' },
        { key: 'nitrogen', value: 210, unit: 'kg/ha' },
        { key: 'phosphorus', value: 24, unit: 'kg/ha', basis: 'P2O5' },
        { key: 'potassium', value: 190, unit: 'kg/ha', basis: 'K2O' },
      ],
    },
    history: {
      fertilizerApplications: [],
      organicApplications: [],
    },
    ...overrides,
  };
}

describe('Phase 12.7 Mandatory Acceptance Scenarios (Scenarios A–J)', () => {
  it('Scenario A & F: deterministic agronomy calculates doses cleanly when ML model is unavailable', async () => {
    const res = await generateEvidenceBasedRecommendation({
      farmingContext: makeContext(),
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    expect(res.status).toBe('complete');
    expect(res.actionable).toBe(true);
    expect(res.machineLearning.status).toBe('model_unavailable');
    expect(res.agronomy.fertilizers.length).toBeGreaterThan(0);
    // DAP 18-46-0 for 60 P2O5 -> ~130.43 kg/ha, Urea for remaining N, MOP for 40 K2O -> ~66.67 kg/ha
    const dap = res.agronomy.fertilizers.find((f) => f.productId === 'dap-18-46-0');
    expect(dap?.kgPerHectare).toBeCloseTo(130.43, 1);
  });

  it('Scenario B: missing phosphorus is withheld and never fabricated', async () => {
    const ctx = makeContext({
      soil: {
        selectedSampleIndex: 1,
        verifiedParameters: [
          { key: 'nitrogen', value: 210, unit: 'kg/ha' },
          { key: 'potassium', value: 190, unit: 'kg/ha' },
        ],
      },
    });

    const res = await generateEvidenceBasedRecommendation({
      farmingContext: ctx,
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    expect(res.status).toBe('partial');
    expect(res.missingInformation).toContain('phosphorus');
    expect(res.agronomy.eligibility.excludedProducts).toContainEqual({
      productId: 'dap-18-46-0',
      reasonCode: 'MISSING_SOIL_MEASUREMENT',
    });
    expect(res.agronomy.fertilizers.find((f) => f.productId === 'dap-18-46-0')).toBeUndefined();
  });

  it('Scenario C: previous post-sampling fertilizer credits reduce remaining nutrient need without double-counting', async () => {
    const ctx = makeContext({
      history: {
        fertilizerApplications: [
          { product: 'Urea', quantity: 50, unit: 'kg/ha', samplingRelation: 'after_sampling' },
          { product: 'Urea', quantity: 50, unit: 'kg/ha', samplingRelation: 'before_sampling' },
        ],
        organicApplications: [],
      },
    });

    const res = await generateEvidenceBasedRecommendation({
      farmingContext: ctx,
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    // Only post-sampling 50 kg/ha Urea (= 23 kg/ha N) is credited; pre-sampling is warned & not credited
    expect(res.agronomy.nutrientRequirements.previousCreditsKgHa.N).toBe(23);
    expect(res.agronomy.nutrientRequirements.remainingKgHa.N).toBe(97);
    expect(res.warnings.some((w) => /before soil sampling/i.test(w))).toBe(true);
  });

  it('Scenario D & J: changing area or nitrogen invalidates prior snapshot via snapshotHash', async () => {
    const snap1 = createVerifiedSoilSnapshot({
      verifiedParameters: makeContext().soil.verifiedParameters,
      area: { value: 1, unit: 'acre' },
    });
    const rec1 = await generateEvidenceBasedRecommendation({
      verifiedSnapshot: snap1,
      farmingContext: makeContext(),
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    const snap2Acres = createVerifiedSoilSnapshot({
      verifiedParameters: makeContext().soil.verifiedParameters,
      area: { value: 2, unit: 'acre' },
    });
    const rec2 = await generateEvidenceBasedRecommendation({
      verifiedSnapshot: snap2Acres,
      farmingContext: makeContext({ farm: { ...makeContext().farm, area: { value: 2, unit: 'acre' } } }),
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    expect(isRecommendationStale(rec1, snap2Acres)).toBe(true);
    expect(rec2.agronomy.fertilizers[0].kgPerHectare).toBe(rec1.agronomy.fertilizers[0].kgPerHectare);
    expect(rec2.agronomy.fertilizers[0].totalFieldKg).toBeCloseTo(
      rec1.agronomy.fertilizers[0].totalFieldKg * 2,
      1,
    );

    const snapModifiedN = createVerifiedSoilSnapshot({
      verifiedParameters: [
        ...makeContext().soil.verifiedParameters.filter((p) => p.key !== 'nitrogen'),
        { key: 'nitrogen', value: 250, unit: 'kg/ha' },
      ],
      area: { value: 1, unit: 'acre' },
    });
    expect(isRecommendationStale(rec1, snapModifiedN)).toBe(true);
  });

  it('Scenario E: rejects unauthorized Gemini explanation dose and falls back cleanly', async () => {
    const origKey = envConfig.hasGeminiKey;
    const origExplain = envConfig.enableAiExplanations;
    envConfig.hasGeminiKey = true;
    envConfig.enableAiExplanations = true;

    try {
      const explainMock = vi.fn().mockResolvedValue({
        summary: 'Apply this plan.',
        soilInsights: [],
        productExplanations: [
          {
            productId: 'urea-46-0-0',
            reason: 'Apply 999 kg/ha of Urea immediately.',
            benefit: 'Boosts growth.',
            precautions: [],
          },
        ],
        irrigationGuidance: [],
        soilImprovementGuidance: [],
        importantWarnings: [],
        nextSteps: [],
      });

      const res = await generateEvidenceBasedRecommendation({
        farmingContext: makeContext(),
        approvedGuidelines: APPROVED_SYNTHETIC_RULES,
        explainFn: explainMock,
      });

      // Unauthorized Gemini dose is rejected by validator and safe deterministic fallback is returned
      expect(res.explanation.source).toBe('deterministic_fallback');
      expect(JSON.stringify(res.explanation)).not.toContain('999 kg/ha');
    } finally {
      envConfig.hasGeminiKey = origKey;
      envConfig.enableAiExplanations = origExplain;
    }

    // Direct validator check throws on unauthorized productId
    expect(() =>
      validateRecommendationOutput({
        verifiedSnapshot: createVerifiedSoilSnapshot({ verifiedParameters: [] }),
        agronomyPlan: { fertilizers: [{ productId: 'urea-46-0-0', kgPerHectare: 100, totalFieldKg: 40 }] },
        explanation: { productExplanations: [{ productId: 'invented-product', reason: 'x', benefit: 'y', precautions: [] }] },
      }),
    ).toThrowError(/Unauthorized fertilizer product/);
  });

  it('Scenario G: unsupported crop returns unsupported_crop without invented doses', async () => {
    const res = await generateEvidenceBasedRecommendation({
      farmingContext: makeContext({ crop: { type: 'banana', stage: 'planning' } }),
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    expect(res.status).toBe('unsupported_crop');
    expect(res.actionable).toBe(false);
    expect(res.agronomy.fertilizers).toEqual([]);
  });

  it('Scenario H: incompatible chemical basis (elemental P vs P2O5) withholds phosphorus dose', async () => {
    const ctx = makeContext({
      soil: {
        selectedSampleIndex: 1,
        verifiedParameters: [
          { key: 'nitrogen', value: 210, unit: 'kg/ha' },
          { key: 'phosphorus', value: 24, unit: 'kg/ha', basis: 'P' },
          { key: 'potassium', value: 190, unit: 'kg/ha', basis: 'K2O' },
        ],
      },
    });

    const res = await generateEvidenceBasedRecommendation({
      farmingContext: ctx,
      approvedGuidelines: APPROVED_SYNTHETIC_RULES,
    });

    expect(res.status).toBe('partial');
    expect(res.agronomy.eligibility.excludedProducts).toContainEqual({
      productId: 'dap-18-46-0',
      reasonCode: 'INCOMPATIBLE_CHEMICAL_BASIS',
    });
  });
});
