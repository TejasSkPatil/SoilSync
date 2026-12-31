import { z } from 'zod';
import { envConfig } from '../../config/index.js';
import { generateStructuredContent } from '../../integrations/gemini/gemini.service.js';
import { FIELD_PLAN_PROMPT, FIELD_PLAN_SCHEMA, FIELD_SECTIONS } from '../../integrations/gemini/prompts/field-plan.prompt.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { convertArea, convertRatePerHaToPerAcre, roundTo } from '../../shared/units/unit-converter.js';

const plain = (max, readings = []) => z.string().trim().min(1).max(max).refine(value =>
  !/[<>]|https?:|www\.|\bguaranteed\b/i.test(value) &&
  [...value.matchAll(/(\d+(?:\.\d+)?)\s*(kg|bags?|grams?|tonnes?)\b/gi)].every(([, amount, unit]) =>
    readings.some(row => Number(row.value) === Number(amount) && row.unit?.toLowerCase().startsWith(unit.toLowerCase()))));
const fertilizer = z.object({
  product: plain(100), grade: plain(60), timing: plain(650), method: plain(750), reason: plain(950),
  kgPerHectare: z.number().finite().positive().max(10000),
}).strict();
const planSchema = readings => z.object({
  summary: plain(1600, readings),
  sections: z.object(Object.fromEntries(Object.keys(FIELD_SECTIONS).map(key => [key, plain(1400, readings)]))).strict(),
  soilInsights: z.array(z.object({
    key: z.string(), explanation: plain(1000, readings),
  }).strict()).length(readings.length).refine(items => items.every((item, i) => item.key === readings[i]?.key)),
  fertilizers: z.array(fertilizer).max(6).refine(items =>
    new Set(items.map(item => item.product.toLowerCase())).size === items.length),
  precautions: z.array(plain(600)).max(5),
}).strict();

export function buildFieldResult(context, raw) {
  const parsed = planSchema(context.soil.verifiedParameters).safeParse(raw);
  if (!parsed.success) {
    throw new AppError('Gemini returned an invalid plan. Please retry.', HTTP_STATUS.UNPROCESSABLE_ENTITY, 'PLAN_INVALID');
  }
  const { crop, soil, farm, irrigation } = context;
  const { areaHectares } = convertArea(farm.area.value, farm.area.unit);
  const { summary, precautions, fertilizers, sections, soilInsights } = parsed.data;
  const products = fertilizers.map(({ product, grade, timing, method, reason, kgPerHectare }, index) => ({
    productId: 'proposal-' + index, fertilizerName: product, shortName: product, grade, timing, method, reason,
    kgPerHectare, kgPerAcre: roundTo(convertRatePerHaToPerAcre(kgPerHectare), 4),
    totalFieldKg: roundTo(kgPerHectare * areaHectares, 4), restrictions: [],
  }));
  const promptVersion = 'field-plan-v2';
  return {
    status: products.length ? 'experimental' : 'needs_review',
    actionable: false,
    farmSummary: {
      crop: crop.type, cropStage: crop.stage, area: { ...farm.area, hectares: areaHectares },
      location: farm.location, season: farm.season, irrigationMethod: irrigation?.method,
      selectedSampleIndex: soil.selectedSampleIndex,
    },
    soilAnalysis: {
      measurements: soil.verifiedParameters,
      classifications: soil.verifiedParameters.map(row => ({ ...row, classification: row.laboratoryStatus || null, classificationSource: row.laboratoryStatus ? 'lab' : null })),
      warnings: [],
    },
    machineLearning: { status: 'disabled', modelVersion: null, predictedCategory: null, usedForSelection: false, acceptedCandidates: [], rejectedCandidates: [], warnings: [] },
    agronomy: { nutrientRequirements: null, fertilizers: products, applicationSchedule: [] },
    explanation: {
      source: 'gemini', promptVersion, summary, precautions, fertilizerReasons: [],
      soilInsights: soilInsights.map(({ key, explanation }) => ({ factId: key, explanation })),
      sections: Object.entries(FIELD_SECTIONS).map(([id, [title]]) => ({ id, title, text: sections[id] })),
      scheduleExplanation: [], irrigationGuidance: [], organicInputGuidance: [], nextSteps: [],
    },
    quality: {
      soilVerified: true, questionnaireComplete: context.dataQuality?.questionnaireComplete ?? false,
      nutrientBalanceValidated: false, mlAssistanceAvailable: false, aiExplanationAvailable: true,
    },
    provenance: {
      selectionSource: 'gemini', explanationSource: 'gemini', explanationPromptVersion: promptVersion,
      geminiModel: envConfig.geminiModel, calculatedAt: new Date().toISOString(),
    },
    warnings: [], requiredActions: [], references: [], calculationTrace: [],
  };
}

export async function generateUnifiedRecommendation(context, { signal } = {}) {
  if (!envConfig.hasGeminiKey || !envConfig.enableAiExplanations) {
    throw new AppError('Gemini is not configured.', HTTP_STATUS.SERVICE_UNAVAILABLE, 'PLAN_DISABLED');
  }
  let raw;
  try {
    raw = await generateStructuredContent({
      contents: [{ role: 'user', parts: [{ text: FIELD_PLAN_PROMPT }, { text: JSON.stringify(context) }] }],
      responseSchema: FIELD_PLAN_SCHEMA, externalSignal: signal, maxRetries: Math.min(1, envConfig.geminiMaxRetries),
    });
  } catch (error) {
    if (error.code === 'AI_RATE_LIMITED') {
      throw new AppError('Gemini quota reached. Please retry later.', HTTP_STATUS.TOO_MANY_REQUESTS, error.code);
    }
    throw new AppError('Gemini could not generate a plan.', HTTP_STATUS.SERVICE_UNAVAILABLE, 'PLAN_UNAVAILABLE');
  }
  return buildFieldResult(context, raw);
}
