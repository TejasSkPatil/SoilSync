import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as mlServiceModule from '../src/integrations/ml/ml.service.js';
import { GUIDELINE_REGISTRY } from '../src/modules/agronomy/guidelines/guideline-registry.js';
import { mapFarmingContextToMlFeatures } from '../src/modules/recommendations/services/feature-mapping.service.js';
import { resolveMlAndAgronomyConflicts } from '../src/modules/recommendations/services/conflict-resolution.service.js';
import {
  buildApprovedFacts,
  validateGeminiExplanation,
} from '../src/modules/recommendations/services/explanation.service.js';
import { generateUnifiedRecommendation } from '../src/modules/recommendations/recommendation-orchestrator.js';

const APPROVED_SYNTHETIC_GUIDELINE = [
  {
    ...GUIDELINE_REGISTRY[0],
    id: 'synthetic-approved-phase7-guideline',
    status: 'approved',
    reviewStatus: 'approved',
  },
];

const SAMPLE_CONTEXT = {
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

describe('Phase 7 ML Feature Mapping & Conflict Resolution', () => {
  it('maps compatible kg/ha and kg/acre features and rejects ppm or missing features', () => {
    const ok = mapFarmingContextToMlFeatures(SAMPLE_CONTEXT);
    expect(ok.eligible).toBe(true);
    expect(ok.features.nitrogen_kg_ha).toBe(195);

    const ppmRes = mapFarmingContextToMlFeatures({
      ...SAMPLE_CONTEXT,
      soil: {
        verifiedParameters: [
          { key: 'ph', value: 6.8, unit: 'pH' },
          { key: 'nitrogen', value: 45, unit: 'ppm' },
          { key: 'phosphorus', value: 18, unit: 'kg/ha' },
          { key: 'potassium', value: 210, unit: 'kg/ha' },
        ],
      },
    });
    expect(ppmRes.eligible).toBe(false);
    expect(ppmRes.status).toBe('incompatible_units');

    const unsupportedCrop = mapFarmingContextToMlFeatures({
      ...SAMPLE_CONTEXT,
      crop: { type: 'banana' },
    });
    expect(unsupportedCrop.eligible).toBe(false);
    expect(unsupportedCrop.status).toBe('unsupported_crop');
  });

  it('resolves ML vs agronomy conflicts and rejects unknown or incompatible candidates', () => {
    const conflict = resolveMlAndAgronomyConflicts({
      mlResult: {
        predictedCategory: 'DAP',
        candidates: [{ category: 'UNKNOWN_FERT' }, { category: 'SSP' }],
      },
      agronomyResult: {
        actionable: true,
        fertilizerProducts: [{ productId: 'dap-18-46-0' }, { productId: 'urea-46-0-0' }],
      },
    });

    expect(conflict.selectionSource).toBe('agronomy_with_validated_ml_ranking');
    expect(conflict.acceptedCandidates.map((c) => c.productId)).toEqual(['dap-18-46-0']);
    expect(conflict.rejectedCandidates).toHaveLength(2);
  });
});

describe('Phase 7 Gemini Explanation Validation', () => {
  it('accepts valid explanations and rejects unknown productIds or yield guarantees', () => {
    const approved = buildApprovedFacts(SAMPLE_CONTEXT, {
      crop: 'maize',
      status: 'ready',
      actionable: true,
      soilInterpretation: [{ key: 'nitrogen', classification: 'Low', unit: 'kg/ha' }],
      nutrientRequirements: { baseline: { N: 120 } },
      fertilizerProducts: [{ productId: 'dap-18-46-0', fertilizerName: 'DAP', grade: '18-46-0' }],
      warnings: [],
    });

    const valid = validateGeminiExplanation(
      {
        summary: 'Your soil report has been reviewed.',
        soilInsights: [{ factId: 'soil-nitrogen-status', explanation: 'Nitrogen is low.' }],
        fertilizerReasons: [
          {
            productId: 'dap-18-46-0',
            factIds: ['approved-nutrient-requirement'],
            explanation: 'Supplies starter phosphorus and nitrogen.',
          },
        ],
        scheduleExplanation: [],
        irrigationGuidance: [],
        organicInputGuidance: [],
        precautions: [],
        nextSteps: [],
      },
      approved
    );
    expect(valid.valid).toBe(true);

    const badProduct = validateGeminiExplanation(
      {
        summary: 'Summary',
        soilInsights: [],
        fertilizerReasons: [
          {
            productId: 'invented-product-xyz',
            factIds: ['approved-nutrient-requirement'],
            explanation: 'Invented',
          },
        ],
        scheduleExplanation: [],
        irrigationGuidance: [],
        organicInputGuidance: [],
        precautions: [],
        nextSteps: [],
      },
      approved
    );
    expect(badProduct.valid).toBe(false);
    expect(badProduct.reason).toBe('UNKNOWN_PRODUCT_ID');

    const unsafeClaim = validateGeminiExplanation(
      {
        summary: 'This plan provides guaranteed yield for your farm.',
        soilInsights: [],
        fertilizerReasons: [],
        scheduleExplanation: [],
        irrigationGuidance: [],
        organicInputGuidance: [],
        precautions: [],
        nextSteps: [],
      },
      approved
    );
    expect(unsafeClaim.valid).toBe(false);
    expect(unsafeClaim.reason).toBe('UNSAFE_CLAIM');
  });
});

describe('Phase 7 Orchestration & API Endpoints', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('produces actionable deterministic recommendation when both ML and Gemini are unavailable', async () => {
    vi.spyOn(mlServiceModule, 'requestMlPrediction').mockResolvedValue({
      predictionStatus: 'model_unavailable',
      modelVersion: null,
      predictedCategory: null,
      candidates: [],
      warnings: ['ML service offline'],
    });

    const result = await generateUnifiedRecommendation(SAMPLE_CONTEXT, {
      customRegistry: APPROVED_SYNTHETIC_GUIDELINE,
    });

    expect(result.status).toBe('ready');
    expect(result.actionable).toBe(true);
    expect(result.agronomy.fertilizers.length).toBe(3);
    expect(result.explanation.source).toBe('deterministic_template');
    expect(result.provenance.selectionSource).toBe('agronomy_only');
  });

  it('POST /api/recommendations/generate and POST /api/analyze return unified response', async () => {
    vi.spyOn(mlServiceModule, 'requestMlPrediction').mockResolvedValue({
      predictionStatus: 'model_unavailable',
      modelVersion: null,
      predictedCategory: null,
      candidates: [],
      warnings: [],
    });

    const res = await request(app)
      .post('/api/recommendations/generate')
      .send({ farmingContext: SAMPLE_CONTEXT });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('needs_review');
    expect(res.body.data.actionable).toBe(false);
    expect(res.body.data.explanation.source).toBe('deterministic_template');

    const aliasRes = await request(app)
      .post('/api/analyze')
      .send({ farmingContext: SAMPLE_CONTEXT });
    expect(aliasRes.status).toBe(200);
    expect(aliasRes.body.data.status).toBe('needs_review');
  });

  it('GET /api/recommendations/capabilities returns safe public capabilities', async () => {
    vi.spyOn(mlServiceModule, 'checkMlServiceHealth').mockResolvedValue({
      reachable: false,
      modelAvailable: false,
    });

    const res = await request(app).get('/api/recommendations/capabilities');
    expect(res.status).toBe(200);
    expect(res.body.data.agronomicCalculationAvailable).toBe(true);
  });
});
