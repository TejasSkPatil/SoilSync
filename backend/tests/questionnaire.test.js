import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as geminiClientModule from '../src/integrations/gemini/gemini.client.js';
import { QUESTION_BANK, QUESTION_BANK_MAP } from '../src/modules/questionnaire/question-bank/index.js';
import {
  detectCyclicDependencies,
  pruneObsoleteAnswers,
} from '../src/modules/questionnaire/rules/dependency-rules.js';
import {
  convertArea,
  normalizeFertilizerQuantity,
} from '../src/modules/questionnaire/services/answer-normalizer.service.js';
import { validateSubmittedAnswers } from '../src/modules/questionnaire/questionnaire.validation.js';

const BASE_REQUIRED_ANSWERS = [
  { questionId: 'crop_type', value: 'maize' },
  { questionId: 'farm_area', value: 2, unit: 'acre' },
  { questionId: 'farm_location', value: { state: 'Maharashtra', district: 'Pune' } },
  { questionId: 'farming_season', value: 'kharif' },
  { questionId: 'irrigation_method', value: 'rainfed' },
  { questionId: 'crop_stage', value: 'planning' },
  { questionId: 'water_availability', value: 'rainfall_dependent' },
  { questionId: 'previous_crop', value: 'soybean' },
  { questionId: 'fertilizer_applied', value: 'no' },
  { questionId: 'organic_manure_applied', value: 'no' },
];

describe('Question Bank, Dependency Engine & Normalizer', () => {
  it('loads unique question IDs without cyclic dependencies', () => {
    expect(QUESTION_BANK.length).toBeGreaterThanOrEqual(20);
    expect(QUESTION_BANK_MAP.size).toBe(QUESTION_BANK.length);
    expect(detectCyclicDependencies(QUESTION_BANK)).toBe(false);
  });

  it('detects cyclic dependencies in invalid question graphs', () => {
    const cyclic = [
      { id: 'q1', dependencies: [{ questionId: 'q2', equals: 'yes' }] },
      { id: 'q2', dependencies: [{ questionId: 'q1', equals: 'yes' }] },
    ];
    expect(detectCyclicDependencies(cyclic)).toBe(true);
  });

  it('prunes obsolete dependent answers when fertilizer_applied changes to no', () => {
    const answers = [
      { questionId: 'fertilizer_applied', value: 'no' },
      {
        questionId: 'fertilizer_applications',
        value: [{ product: 'urea', quantity: 2, unit: 'bags', bagWeightKg: 45 }],
      },
    ];

    const { activeAnswers, removedQuestionIds } = pruneObsoleteAnswers(
      answers,
      QUESTION_BANK_MAP
    );
    expect(removedQuestionIds).toContain('fertilizer_applications');
    expect(activeAnswers).toHaveLength(1);
    expect(activeAnswers[0].questionId).toBe('fertilizer_applied');
  });

  it('converts farm area between acres and hectares accurately', () => {
    const area = convertArea(2, 'acre');
    expect(area.conversionStatus).toBe('converted');
    expect(area.areaHectares).toBeCloseTo(0.80937128448, 8);
  });

  it('converts bag counts only when bagWeightKg is known', () => {
    expect(
      normalizeFertilizerQuantity({ quantity: 2, unit: 'bags', bagWeightKg: 45 })
    ).toEqual({ normalizedKg: 90, conversionStatus: 'converted' });

    expect(
      normalizeFertilizerQuantity({ quantity: 2, unit: 'bags' })
    ).toEqual({ normalizedKg: null, conversionStatus: 'bag_weight_unknown' });
  });

  it('rejects negative farm area, unknown question IDs, and contradictory problems', () => {
    const validation = validateSubmittedAnswers([
      { questionId: 'unknown_q_999', value: 'x' },
      { questionId: 'farm_area', value: -3, unit: 'acre' },
      { questionId: 'farming_problems', value: ['none', 'yellowing_leaves'] },
    ]);
    expect(validation.valid).toBe(false);
    expect(validation.errors.length).toBe(3);
  });
});

describe('Questionnaire API Endpoints & Gemini Personalization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/questionnaire/options returns public reference options', async () => {
    const res = await request(app).get('/api/questionnaire/options');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.crops.length).toBeGreaterThanOrEqual(5);
  });

  it('POST /api/questionnaire/start returns crop_type as first required question', async () => {
    const res = await request(app)
      .post('/api/questionnaire/start')
      .send({ soilReport: { sampleIndex: 1, parameters: [] } });

    expect(res.status).toBe(200);
    expect(res.body.data.currentQuestion.id).toBe('crop_type');
    expect(res.body.data.complete).toBe(false);
  });

  it('skips irrigation_frequency for rainfed farming and selects AI optional question', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            selectedQuestions: [
              {
                questionId: 'rainfall_conditions',
                priority: 1,
                reason: 'Rainfall conditions are relevant for rainfed maize.',
              },
              {
                // Unauthorized ID should be filtered out safely
                questionId: 'invented_question_id',
                priority: 2,
                reason: 'Invalid',
              },
            ],
          }),
        }),
      },
    });

    const res = await request(app)
      .post('/api/questionnaire/next')
      .send({
        soilReport: { sampleIndex: 1, parameters: [{ key: 'ph', value: 6.8, unit: 'pH' }] },
        answers: BASE_REQUIRED_ANSWERS,
        useAi: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.selectionSource).toBe('gemini');
    expect(res.body.data.currentQuestion.id).toBe('rainfall_conditions');
  });

  it('falls back deterministically when Gemini is unavailable or returns invalid JSON', async () => {
    vi.spyOn(geminiClientModule, 'getGeminiClient').mockReturnValue({
      models: {
        generateContent: vi.fn().mockRejectedValue({ status: 503, message: 'Service unavailable' }),
      },
    });

    const res = await request(app)
      .post('/api/questionnaire/next')
      .send({
        soilReport: { sampleIndex: 1, parameters: [] },
        answers: BASE_REQUIRED_ANSWERS,
        useAi: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.selectionSource).toBe('deterministic_fallback');
    expect(res.body.data.aiFallbackNotice).toContain('temporarily unavailable');
    expect(res.body.data.currentQuestion).not.toBeNull();
  });

  it('uses the actual custom crop throughout the questionnaire', async () => {
    const crop = { questionId: 'crop_type', value: '  Sweet potato  ' };
    const next = await request(app).post('/api/questionnaire/next')
      .send({ answers: [crop], useAi: false }).expect(200);
    expect(next.body.data.activeAnswers[0].value).toBe('Sweet potato');
    const completed = await request(app).post('/api/questionnaire/complete')
      .send({ answers: [crop, ...BASE_REQUIRED_ANSWERS.slice(1)] }).expect(200);
    expect(completed.body.data.farmingContext.crop.type).toBe('Sweet potato');
    expect(validateSubmittedAnswers([{ ...crop, value: 'ऊस' }]).valid).toBe(true);
  });

  it.each([' Groundnut ', 'हरभरा', 'unknown', 'none', 'rice'])(
    'keeps the previous crop separate from the planned crop for %s', async value => {
      const answers = BASE_REQUIRED_ANSWERS.map(answer => answer.questionId === 'previous_crop'
        ? { ...answer, value, isUnknown: value === 'unknown' } : answer);
      const res = await request(app).post('/api/questionnaire/complete').send({ answers }).expect(200);
      const context = res.body.data.farmingContext;
      expect(context.crop.type).toBe('maize');
      expect(context.history.previousCrop).toBe(value.trim());
    });

  it.each(['other', '  ', 'a'.repeat(81), '<tag>', {}])('rejects invalid previous crop %j', value => {
    expect(validateSubmittedAnswers([{ questionId: 'previous_crop', value }]).valid).toBe(false);
  });

  it.each(['other', 'Other Crop', '   ', '123', 'a'.repeat(81), {}, '<script>'])(
    'rejects an invalid crop name %j', value => {
      expect(validateSubmittedAnswers([{ questionId: 'crop_type', value }]).valid).toBe(false);
    });

  it.each([
    [{ value: 'unknown', isUnknown: true }, null],
    [{ value: 'unknown' }, null],
    [{ value: 3, unit: 'tonne/hectare' }, { value: 3, unit: 'tonne/hectare' }],
  ])('passes expected yield %j through to recommendation validation', async (answer, expected) => {
    const res = await request(app).post('/api/questionnaire/complete').send({
      soilReport: { parameters: [{ key: 'ph', value: 6.8 }] },
      answers: [...BASE_REQUIRED_ANSWERS, { questionId: 'expected_yield', ...answer }],
    }).expect(200);
    const { farmingContext } = res.body.data;
    expect(farmingContext.crop.targetYield).toEqual(expected);
    await request(app).post('/api/recommendations/validate').send({ farmingContext }).expect(200);
  });

  it('POST /api/questionnaire/complete returns normalized FarmingContext with dataQuality', async () => {
    const res = await request(app)
      .post('/api/questionnaire/complete')
      .send({
        soilReport: {
          sampleIndex: 1,
          parameters: [{ key: 'ph', value: 6.8, unit: 'pH', verificationStatus: 'verified' }],
        },
        answers: BASE_REQUIRED_ANSWERS,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const ctx = res.body.data.farmingContext;
    expect(ctx.crop.type).toBe('maize');
    expect(ctx.farm.area.areaHectares).toBeCloseTo(0.80937128448, 8);
    expect(ctx.dataQuality.questionnaireComplete).toBe(true);
    // Missing N, P, K, OC -> recommendationReadiness should be needs_review, never ready
    expect(ctx.dataQuality.recommendationReadiness).toBe('needs_review');
  });

  it('POST /api/questionnaire/complete rejects incomplete required questions', async () => {
    const res = await request(app)
      .post('/api/questionnaire/complete')
      .send({
        soilReport: { sampleIndex: 1, parameters: [] },
        answers: [{ questionId: 'crop_type', value: 'wheat' }],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('QUESTIONNAIRE_INCOMPLETE');
  });
});
