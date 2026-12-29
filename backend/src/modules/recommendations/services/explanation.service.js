import { z } from 'zod';
import { envConfig, logger } from '../../../config/index.js';
import { generateStructuredContent } from '../../../integrations/gemini/gemini.service.js';
import {
  RECOMMENDATION_EXPLANATION_PROMPT,
  RECOMMENDATION_EXPLANATION_PROMPT_VERSION,
} from '../../../integrations/gemini/prompts/recommendation-explanation.prompt.js';
import { RECOMMENDATION_EXPLANATION_SCHEMA } from '../../../integrations/gemini/schemas/recommendation-explanation.schema.js';

const explanationResponseSchema = z.object({
  summary: z.string().min(1).max(600),
  soilInsights: z.array(
    z.object({
      factId: z.string().min(1),
      explanation: z.string().min(1).max(350),
    })
  ),
  fertilizerReasons: z.array(
    z.object({
      productId: z.string().min(1),
      factIds: z.array(z.string().min(1)),
      explanation: z.string().min(1).max(350),
    })
  ),
  scheduleExplanation: z.array(z.string().max(300)),
  irrigationGuidance: z.array(z.string().max(300)),
  organicInputGuidance: z.array(z.string().max(300)),
  precautions: z.array(z.string().max(300)),
  nextSteps: z.array(z.string().max(300)),
});

const UNSAFE_CLAIMS_PATTERN = /\b(guaranteed yield|100% increase|guaranteed profit|cure disease|<script)\b/i;

export function buildApprovedFacts(farmingContext, agronomyResult) {
  const factIds = [];
  const soilFacts = (agronomyResult.soilInterpretation || []).map((s) => {
    const id = `soil-${s.key}-status`;
    factIds.push(id);
    return {
      factId: id,
      parameter: s.key,
      classification: s.classification,
      unit: s.unit,
    };
  });

  if (agronomyResult.nutrientRequirements) {
    factIds.push('approved-nutrient-requirement');
  }

  const productIds = (agronomyResult.fertilizerProducts || []).map((p) => p.productId);

  return {
    factIds,
    productIds,
    payload: {
      crop: agronomyResult.crop,
      state: farmingContext?.farm?.location?.state ?? null,
      season: farmingContext?.farm?.season ?? null,
      irrigationMethod: farmingContext?.irrigation?.method ?? null,
      status: agronomyResult.status,
      actionable: agronomyResult.actionable,
      soilFacts,
      approvedProducts: (agronomyResult.fertilizerProducts || []).map((p) => ({
        productId: p.productId,
        name: p.fertilizerName,
        grade: p.grade,
      })),
      warningCodes: (agronomyResult.warnings || []).map((w) => w.code),
      guidelineId: agronomyResult.guideline?.id ?? null,
    },
  };
}

export function validateGeminiExplanation(raw, { factIds, productIds }) {
  const parsed = explanationResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return { valid: false, reason: 'INVALID_SCHEMA' };
  }

  const data = parsed.data;
  const allowedFacts = new Set(factIds);
  const allowedProducts = new Set(productIds);

  for (const insight of data.soilInsights) {
    if (!allowedFacts.has(insight.factId)) {
      return { valid: false, reason: 'UNKNOWN_FACT_ID' };
    }
  }

  for (const reason of data.fertilizerReasons) {
    if (!allowedProducts.has(reason.productId)) {
      return { valid: false, reason: 'UNKNOWN_PRODUCT_ID' };
    }
    if (reason.factIds.some((id) => !allowedFacts.has(id))) {
      return { valid: false, reason: 'UNKNOWN_FACT_ID' };
    }
  }

  const combinedText = [
    data.summary,
    ...data.soilInsights.map((i) => i.explanation),
    ...data.fertilizerReasons.map((r) => r.explanation),
    ...data.scheduleExplanation,
    ...data.irrigationGuidance,
    ...data.organicInputGuidance,
    ...data.precautions,
    ...data.nextSteps,
  ].join(' ');

  if (UNSAFE_CLAIMS_PATTERN.test(combinedText)) {
    return { valid: false, reason: 'UNSAFE_CLAIM' };
  }

  return { valid: true, data };
}

export function buildDeterministicExplanation(farmingContext, agronomyResult) {
  const crop = agronomyResult.crop || 'your crop';
  const irrigation = farmingContext?.irrigation?.method || 'your irrigation setup';

  if (!agronomyResult.actionable) {
    return {
      source: 'deterministic_template',
      promptVersion: null,
      summary: `Your soil report and farming details for ${crop} have been reviewed, but additional review or approved regional guideline sign-off is required before releasing fertilizer quantities.`,
      soilInsights: (agronomyResult.soilInterpretation || []).map((s) => ({
        factId: `soil-${s.key}-status`,
        explanation: `${s.key} is currently classified as ${s.classification}.`,
      })),
      fertilizerReasons: [],
      scheduleExplanation: [],
      irrigationGuidance: [
        `Schedule field operations around ${irrigation} and avoid applying fertilizers before heavy rainfall.`,
      ],
      organicInputGuidance:
        (farmingContext?.history?.organicApplications || []).length > 0
          ? ['Recorded organic manure applications are preserved for context; nutrient credits are not invented without composition analysis.']
          : [],
      precautions: [
        'Verify all soil test units and consult your local Krishi Vigyan Kendra (KVK) before applying fertilizers.',
      ],
      nextSteps: (agronomyResult.warnings || []).map((w) => w.message),
    };
  }

  return {
    source: 'deterministic_template',
    promptVersion: null,
    summary: `Your soil measurements and farming conditions for ${crop} have been validated against the selected agricultural guideline.`,
    soilInsights: (agronomyResult.soilInterpretation || []).map((s) => ({
      factId: `soil-${s.key}-status`,
      explanation: `${s.key} is classified as ${s.classification}.`,
    })),
    fertilizerReasons: (agronomyResult.fertilizerProducts || []).map((p) => ({
      productId: p.productId,
      factIds: ['approved-nutrient-requirement'],
      explanation: `${p.fertilizerName} (${p.grade}) was selected to supply balanced nutrient requirements without double-counting multi-nutrient contributions.`,
    })),
    scheduleExplanation: (agronomyResult.applicationSchedule || []).map(
      (s) => `${s.stageName}: ${s.timingDescription || 'Follow regional crop stage timing.'}`
    ),
    irrigationGuidance: [
      `Coordinate nutrient applications with ${irrigation} so nutrients reach the active root zone.`,
    ],
    organicInputGuidance:
      (farmingContext?.history?.organicApplications || []).length > 0
        ? ['Organic manure history is recorded alongside mineral fertilizer planning.']
        : [],
    precautions: [
      'Avoid direct seed-to-fertilizer contact during basal placement and do not apply urea before heavy rain.',
    ],
    nextSteps: ['Review the stage-wise application schedule and confirm bag weights before purchase.'],
  };
}

export async function generateFarmerExplanation({ farmingContext, agronomyResult, signal }) {
  if (!envConfig.enableAiExplanations || !envConfig.hasGeminiKey) {
    return buildDeterministicExplanation(farmingContext, agronomyResult);
  }

  const approved = buildApprovedFacts(farmingContext, agronomyResult);

  try {
    const raw = await generateStructuredContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: RECOMMENDATION_EXPLANATION_PROMPT },
            { text: JSON.stringify(approved.payload) },
          ],
        },
      ],
      responseSchema: RECOMMENDATION_EXPLANATION_SCHEMA,
      maxRetries: 1,
      externalSignal: signal,
    });

    const validation = validateGeminiExplanation(raw, approved);
    if (!validation.valid) {
      logger.warn('Gemini explanation failed validation; using deterministic fallback', {
        reason: validation.reason,
      });
      return buildDeterministicExplanation(farmingContext, agronomyResult);
    }

    return {
      source: 'gemini',
      promptVersion: RECOMMENDATION_EXPLANATION_PROMPT_VERSION,
      ...validation.data,
    };
  } catch (error) {
    logger.warn('Gemini explanation unavailable; using deterministic fallback', {
      code: error?.code || error?.message,
    });
    return buildDeterministicExplanation(farmingContext, agronomyResult);
  }
}
