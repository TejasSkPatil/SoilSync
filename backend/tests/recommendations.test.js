import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as mlServiceModule from '../src/integrations/ml/ml.service.js';
import * as gemini from '../src/integrations/gemini/gemini.service.js';
import { mockPlan } from './fixtures/mock-field-plan.js';
import { envConfig } from '../src/config/index.js';
import { mapFarmingContextToMlFeatures } from '../src/modules/recommendations/services/feature-mapping.service.js';
import { resolveMlAndAgronomyConflicts } from '../src/modules/recommendations/services/conflict-resolution.service.js';
import {
  buildApprovedFacts,
  validateGeminiExplanation,
} from './fixtures/legacy-explanation.js';
import { generateUnifiedRecommendation } from '../src/modules/recommendations/recommendation-orchestrator.js';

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

  it('does not fall back when Gemini is unavailable or disabled', async () => {
    gemini.generateStructuredContent.mockRejectedValueOnce(new Error('private provider detail'));
    await expect(generateUnifiedRecommendation(SAMPLE_CONTEXT)).rejects.toMatchObject({ code: 'PLAN_UNAVAILABLE' });
    envConfig.hasGeminiKey = false;
    await expect(generateUnifiedRecommendation(SAMPLE_CONTEXT)).rejects.toMatchObject({ code: 'PLAN_DISABLED' });
    expect(gemini.generateStructuredContent).toHaveBeenCalledTimes(1);
  });

  it.each(['cotton', 'Sweet potato'])('sends the selected %s sample without private fields and reuses it for chat', async crop => {
    const agent = request.agent(app);
    const field = structuredClone(SAMPLE_CONTEXT);
    field.crop = { type: crop, stage: 'flowering', variety: 'test variety' };
    field.farm.location.village = 'PrivateVillage';
    field.soil.selectedSampleIndex = 2;
    field.history.fertilizerApplications = [{ product: 'test', quantity: 3, unit: 'kg' }];
    field.farmingProblems = ['drainage'];
    field.soil.verifiedParameters[0].filename = 'PrivateFile';
    const res = await agent.post('/api/recommendations/generate').send({ farmingContext: field }).expect(200);
    const data = res.body.data;
    expect(data.farmSummary.crop).toBe(crop);
    expect(data.agronomy.fertilizers[0].totalFieldKg).toBeCloseTo(80.9371, 4);
    expect(data.warnings).toEqual([]);
    const context = JSON.parse(gemini.generateStructuredContent.mock.calls[0][0].contents[0].parts[1].text);
    expect(context).toMatchObject({ crop: field.crop, history: field.history, farmingProblems: field.farmingProblems,
      soil: { selectedSampleIndex: 2 }, farm: { area: field.farm.area } });
    expect(JSON.stringify(context)).not.toMatch(/Private/);
    gemini.generateStructuredContent.mockResolvedValueOnce({ answer: 'The proposal lists 100 kg/ha. Check field drainage.' });
    await agent.post('/api/recommendations/chat').set('x-soilsync-request', '1')
      .send({ analysisId: data.analysisId, question: 'What should I check?' }).expect(200);
    const chat = JSON.parse(gemini.generateStructuredContent.mock.calls[1][0].contents[0].parts[1].text);
    expect(chat.context.field).toEqual(context);
    expect(chat.context.sections).toHaveLength(10);
    expect(chat.context.soilInsights.map(s => s.factId)).toEqual(field.soil.verifiedParameters.map(row => row.key));
    expect(data.agronomy.fertilizers[0].method).toBe('Test method');
    gemini.generateStructuredContent.mockResolvedValueOnce({ answer: 'प्रस्तावित प्रमाण १०० kg/ha आहे.' });
    await agent.post('/api/recommendations/chat').set('x-soilsync-request', '1')
      .send({ analysisId: data.analysisId, language: 'Marathi', question: 'What was the rate?' }).expect(200);
    gemini.generateStructuredContent.mockResolvedValueOnce({ answer: 'प्रस्तावित प्रमाण २०० kg/ha आहे.' });
    await agent.post('/api/recommendations/chat').set('x-soilsync-request', '1')
      .send({ analysisId: data.analysisId, language: 'Marathi', question: 'What was the rate?' }).expect(422);
    expect(chat.context.recommendations).toEqual(data.agronomy.fertilizers);
    gemini.generateStructuredContent.mockResolvedValueOnce({ answer: 'Increase to 200 kg/ha.' });
    await agent.post('/api/recommendations/chat').set('x-soilsync-request', '1')
      .send({ analysisId: data.analysisId, question: 'Can I double it?' }).expect(422);
  });

  it('rejects invalid area, missing measurements and malformed AI rates', async () => {
    for (const extra of [{ soil: { verifiedParameters: [] } }, { farm: { ...SAMPLE_CONTEXT.farm, area: { value: -1, unit: 'acre' } } }]) {
      await request(app).post('/api/recommendations/generate').send({ farmingContext: { ...SAMPLE_CONTEXT, ...extra } }).expect(400);
    }
    expect(gemini.generateStructuredContent).not.toHaveBeenCalled();
    for (const kgPerHectare of [-1, 'ten', 999999]) {
      gemini.generateStructuredContent.mockResolvedValueOnce({ ...mockPlan, fertilizers: [{ ...mockPlan.fertilizers[0], kgPerHectare }] });
      await expect(generateUnifiedRecommendation(SAMPLE_CONTEXT)).rejects.toMatchObject({ code: 'PLAN_INVALID' });
    }
  });

  it('rejects missing sections and explanations that do not match the sample', async () => {
    for (const invalid of [
      { sections: { ...mockPlan.sections, water: '' } },
      { soilInsights: mockPlan.soilInsights.slice(1) },
      { soilInsights: [...mockPlan.soilInsights].reverse() },
      { sections: { ...mockPlan.sections, costs: '<script>' } },
    ]) {
      gemini.generateStructuredContent.mockResolvedValueOnce({ ...mockPlan, ...invalid });
      await expect(generateUnifiedRecommendation(SAMPLE_CONTEXT)).rejects.toMatchObject({ code: 'PLAN_INVALID' });
    }
  });

  it('displays a qualitative review when Gemini cannot estimate a quantity', async () => {
    gemini.generateStructuredContent.mockResolvedValueOnce({ ...mockPlan, fertilizers: [] });
    const result = await generateUnifiedRecommendation(SAMPLE_CONTEXT);
    expect(result.status).toBe('needs_review');
    expect(result.agronomy.fertilizers).toEqual([]);
    expect(result.explanation.source).toBe('gemini');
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
    expect(res.body.data.status).toBe('experimental');
    expect(res.body.data.actionable).toBe(false);
    expect(res.body.data.explanation.source).toBe('gemini');

    const aliasRes = await request(app)
      .post('/api/analyze')
      .send({ farmingContext: SAMPLE_CONTEXT });
    expect(aliasRes.status).toBe(200);
    expect(aliasRes.body.data.status).toBe('experimental');
  });

  it('GET /api/recommendations/capabilities returns safe public capabilities', async () => {
    vi.spyOn(mlServiceModule, 'checkMlServiceHealth').mockResolvedValue({
      reachable: false,
      modelAvailable: false,
    });

    const res = await request(app).get('/api/recommendations/capabilities');
    expect(res.status).toBe(200);
    expect(res.body.data.agronomicCalculationAvailable).toBe(false);
    expect(res.body.data.recommendationProvider).toBe('gemini');
  });
});
