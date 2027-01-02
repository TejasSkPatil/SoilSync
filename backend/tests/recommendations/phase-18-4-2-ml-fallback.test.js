import { describe, it, expect, vi } from 'vitest';
import { mapFarmingContextToMlFeatures } from '../../src/modules/recommendations/services/feature-mapping.service.js';
import { resolveMlAndAgronomyConflicts } from '../../src/modules/recommendations/services/conflict-resolution.service.js';
import { generateEvidenceBasedRecommendation } from '../../src/modules/recommendations/recommendation-orchestrator.js';

const APPROVED_TEST_GUIDELINES = [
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

function baseContext(overrides = {}) {
  return {
    crop: { type: 'maize', stage: 'vegetative' },
    farm: {
      area: { value: 1, unit: 'hectare' },
      location: { state: 'Maharashtra', district: 'Pune' },
      season: 'kharif',
    },
    irrigation: { method: 'drip' },
    soil: {
      selectedSampleIndex: 1,
      verifiedParameters: [
        { key: 'nitrogen', value: 140, unit: 'kg/ha', basis: 'elemental' },
        { key: 'phosphorus', value: 16, unit: 'kg/ha', basis: 'elemental' },
        { key: 'potassium', value: 190, unit: 'kg/ha', basis: 'elemental' },
        { key: 'ph', value: 6.8, unit: 'pH', basis: 'standard' },
      ],
    },
    ...overrides,
  };
}

describe('Phase 18.4.2: ML Fallback & Agronomy Guardrails', () => {
  it('skips unavailable ML model promptly and preserves agronomy quantities', async () => {
    const mlPredictFn = vi.fn().mockResolvedValue({
      modelAvailable: false,
      predictionStatus: 'model_unavailable',
    });

    const result = await generateEvidenceBasedRecommendation({
      farmingContext: baseContext(),
      approvedGuidelines: APPROVED_TEST_GUIDELINES,
      mlPredictFn,
      explainFn: async () => ({ source: 'deterministic_template', summary: 'Ok' }),
    });

    expect(mlPredictFn).toHaveBeenCalledTimes(1);
    expect(result.machineLearning.status).toBe('model_unavailable');
    expect(result.machineLearning.usedForSelection).toBe(false);
    expect(result.actionable).toBe(true);
    expect(result.agronomy.fertilizers.length).toBeGreaterThan(0);
  });

  it('skips ML and reports missing information when core inputs or guidelines are missing', async () => {
    const mlPredictFn = vi.fn();
    const missingContext = baseContext({
      soil: {
        selectedSampleIndex: 1,
        verifiedParameters: [{ key: 'nitrogen', value: 140, unit: 'kg/ha', basis: 'elemental' }],
      },
    });

    const featureCheck = mapFarmingContextToMlFeatures(missingContext);
    expect(featureCheck.eligible).toBe(false);
    expect(featureCheck.status).toBe('missing_features');

    const result = await generateEvidenceBasedRecommendation({
      farmingContext: missingContext,
      approvedGuidelines: APPROVED_TEST_GUIDELINES,
      mlPredictFn,
      explainFn: async () => ({ source: 'deterministic_template', summary: 'Review needed' }),
    });

    expect(mlPredictFn).not.toHaveBeenCalled();
    expect(result.missingInformation).toContain('phosphorus');
    expect(result.missingInformation).toContain('potassium');

    const noAreaResult = await generateEvidenceBasedRecommendation({
      farmingContext: baseContext({ farm: { area: null, location: { state: 'Maharashtra' }, season: 'kharif' } }),
      approvedGuidelines: APPROVED_TEST_GUIDELINES,
      mlPredictFn,
      explainFn: async () => ({ source: 'deterministic_template', summary: 'Area missing' }),
    });
    expect(noAreaResult.actionable).toBe(false);
    expect(noAreaResult.missingInformation).toContain('farm_area');

    const noRuleResult = await generateEvidenceBasedRecommendation({
      farmingContext: baseContext(),
      approvedGuidelines: [],
      mlPredictFn,
      explainFn: async () => ({ source: 'deterministic_template', summary: 'Rule missing' }),
    });
    expect(noRuleResult.actionable).toBe(false);
    expect(noRuleResult.warnings.length).toBeGreaterThan(0);
  });

  it('rejects incompatible nutrient units before calling ML', async () => {
    const mlPredictFn = vi.fn();
    const badUnitsContext = baseContext({
      soil: {
        selectedSampleIndex: 1,
        verifiedParameters: [
          { key: 'nitrogen', value: 140, unit: 'ppm', basis: 'elemental' },
          { key: 'phosphorus', value: 16, unit: 'kg/ha', basis: 'elemental' },
          { key: 'potassium', value: 190, unit: 'kg/ha', basis: 'elemental' },
          { key: 'ph', value: 6.8, unit: 'pH', basis: 'standard' },
        ],
      },
    });

    const featureCheck = mapFarmingContextToMlFeatures(badUnitsContext);
    expect(featureCheck.eligible).toBe(false);
    expect(featureCheck.status).toBe('incompatible_units');

    const result = await generateEvidenceBasedRecommendation({
      farmingContext: badUnitsContext,
      approvedGuidelines: APPROVED_TEST_GUIDELINES,
      mlPredictFn,
      explainFn: async () => ({ source: 'deterministic_template', summary: 'Ok' }),
    });

    expect(mlPredictFn).not.toHaveBeenCalled();
    expect(result.machineLearning.status).toBe('model_unavailable');
  });

  it('rejects ML output naming an ineligible fertilizer and keeps agronomy quantities intact', async () => {
    const conflict = resolveMlAndAgronomyConflicts({
      mlResult: { predictedCategory: 'SSP', candidates: [{ category: 'UnknownMix' }] },
      agronomyResult: {
        actionable: true,
        fertilizerProducts: [{ productId: 'urea' }, { productId: 'dap' }],
      },
    });

    expect(conflict.acceptedCandidates).toHaveLength(0);
    expect(conflict.rejectedCandidates.length).toBeGreaterThanOrEqual(2);
    expect(conflict.selectionSource).toBe('agronomy_only');
  });
});
