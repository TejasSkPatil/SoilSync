import { z } from 'zod';
import { envConfig } from '../../config/index.js';
import { generateStructuredContent } from '../../integrations/gemini/gemini.service.js';
import { FIELD_PLAN_PROMPT, FIELD_PLAN_SCHEMA, FIELD_SECTIONS } from '../../integrations/gemini/prompts/field-plan.prompt.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { convertArea, convertRatePerHaToPerAcre, roundTo } from '../../shared/units/unit-converter.js';
import { calculateDeterministicAgronomyPlan } from '../agronomy/services/nutrient-calculation.service.js';
import { mapFarmingContextToMlFeatures } from './services/feature-mapping.service.js';
import { resolveMlAndAgronomyConflicts } from './services/conflict-resolution.service.js';
import { createVerifiedSoilSnapshot } from './services/verified-snapshot.service.js';
import { generateApprovedPlanExplanation } from './services/explanation.service.js';
import { validateRecommendationOutput } from './validators/recommendation.validator.js';

const plain = (max, readings = []) => z.string().trim().min(1).max(max).refine(value =>
  !/[<>]|\b(?:gemini|nemotron|nvidia|AI)\b|https?:|www\.|\bguaranteed\b/i.test(value) &&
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
    throw new AppError('The plan could not be verified. Please retry.', HTTP_STATUS.UNPROCESSABLE_ENTITY, 'PLAN_INVALID');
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
      calculatedAt: new Date().toISOString(),
    },
    warnings: [], requiredActions: [], references: [], calculationTrace: [],
  };
}

export async function generateUnifiedRecommendation(context, { signal } = {}) {
  if (!envConfig.hasGeminiKey || !envConfig.enableAiExplanations) {
    throw new AppError('Field analysis is unavailable.', HTTP_STATUS.SERVICE_UNAVAILABLE, 'PLAN_DISABLED');
  }
  let raw;
  try {
    raw = await generateStructuredContent({
      contents: [{ role: 'user', parts: [{ text: FIELD_PLAN_PROMPT }, { text: JSON.stringify(context) }] }],
      responseSchema: FIELD_PLAN_SCHEMA, externalSignal: signal, maxRetries: Math.min(1, envConfig.geminiMaxRetries),
    });
  } catch (error) {
    if (error.code === 'AI_RATE_LIMITED') {
      throw new AppError('Field analysis is busy. Please retry later.', HTTP_STATUS.TOO_MANY_REQUESTS, error.code);
    }
    throw new AppError('Could not generate a plan.', HTTP_STATUS.SERVICE_UNAVAILABLE, 'PLAN_UNAVAILABLE');
  }
  return buildFieldResult(context, raw);
}

export async function generateEvidenceBasedRecommendation({
  verifiedSnapshot,
  farmingContext,
  approvedGuidelines = [],
  mlPredictFn = null,
  explainFn,
  signal,
}) {
  const snapshot =
    verifiedSnapshot ||
    createVerifiedSoilSnapshot({
      sampleIndex: farmingContext?.soil?.selectedSampleIndex ?? 1,
      verifiedParameters: farmingContext?.soil?.verifiedParameters || [],
      area: farmingContext?.farm?.area || null,
      confirmed: true,
    });

  const normalizedContext = {
    ...farmingContext,
    soil: {
      ...farmingContext.soil,
      verifiedParameters: snapshot.verifiedParameters,
    },
  };

  const agronomyPlan = calculateDeterministicAgronomyPlan({
    farmingContext: normalizedContext,
    approvedGuidelines,
  });

  // Optional ML ranking only when model is available and compatible
  let mlResult = null;
  let mlStatus = 'model_unavailable';
  const featureCheck = mapFarmingContextToMlFeatures(normalizedContext);
  if (featureCheck.eligible && typeof mlPredictFn === 'function') {
    try {
      const pred = await mlPredictFn(featureCheck.features, { signal });
      if (pred && pred.modelAvailable) {
        mlResult = pred;
        mlStatus = 'loaded';
      }
    } catch {
      mlStatus = 'unavailable';
    }
  }

  const mlConflict = mlResult
    ? resolveMlAndAgronomyConflicts({
        mlResult,
        agronomyResult: {
          actionable: agronomyPlan.actionable,
          fertilizerProducts: agronomyPlan.fertilizers,
        },
      })
    : {
        selectionSource: 'deterministic_agronomy',
        usedForSelection: false,
        acceptedCandidates: [],
        rejectedCandidates: [],
        warnings: [],
      };

  const explanation = await generateApprovedPlanExplanation({
    verifiedSnapshot: snapshot,
    farmingContext: normalizedContext,
    agronomyPlan,
    explainFn,
    signal,
  });

  validateRecommendationOutput({
    verifiedSnapshot: snapshot,
    agronomyPlan,
    explanation,
  });

  return {
    status: agronomyPlan.status,
    actionable: agronomyPlan.actionable,
    sampleId: snapshot.sampleId,
    verificationRevision: snapshot.verificationRevision,
    snapshotHash: snapshot.snapshotHash,
    farmingContext: normalizedContext,
    agronomy: {
      nutrientRequirements: agronomyPlan.nutrientRequirements,
      fertilizers: agronomyPlan.fertilizers,
      applicationSchedule: agronomyPlan.applicationSchedule,
      eligibility: agronomyPlan.eligibility,
    },
    machineLearning: {
      status: mlStatus,
      modelVersion: mlResult?.modelVersion ?? null,
      predictedCategory: mlResult?.predictedCategory ?? null,
      usedForSelection: Boolean(mlConflict.acceptedCandidates?.length),
      acceptedCandidates: mlConflict.acceptedCandidates,
      rejectedCandidates: mlConflict.rejectedCandidates,
      warnings: mlConflict.warnings || [],
    },
    explanation,
    warnings: [...agronomyPlan.warnings, ...(mlConflict.warnings || [])],
    missingInformation: agronomyPlan.missingInformation,
    references: agronomyPlan.references,
    metadata: {
      agronomyVersion: '1.0.0',
      mlStatus,
      explanationProvider: explanation.source,
      generatedAt: new Date().toISOString(),
    },
  };
}
