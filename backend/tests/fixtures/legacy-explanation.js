import { z } from 'zod';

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
