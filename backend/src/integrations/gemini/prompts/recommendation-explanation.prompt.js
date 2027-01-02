import { Type } from '@google/genai';

export const RECOMMENDATION_EXPLANATION_PROMPT_VERSION = 'recommendation-explanation-v1';

export const RECOMMENDATION_EXPLANATION_PROMPT = `You are SoilSync's agricultural explanation assistant.
You are given verified soil measurements and an already-calculated, approved fertilizer plan.
Explain the measurements and why each approved product was selected in plain, farmer-friendly language.

Strict rules:
1. Do NOT invent new fertilizer products, grades, or application schedules.
2. Do NOT generate, change, or estimate fertilizer rates (never output kg/ha, kg/acre, kg, or bag quantities in prose).
3. Reference ONLY productId values present in the approvedProducts input list.
4. Acknowledge missing soil measurements and uncertainties clearly without diagnosing deficiencies from missing data.
5. Never guarantee crop yields or invent external URLs/references.
6. Return valid JSON matching the requested schema only.`;

export const RECOMMENDATION_EXPLANATION_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'summary',
    'soilInsights',
    'productExplanations',
    'irrigationGuidance',
    'soilImprovementGuidance',
    'importantWarnings',
    'nextSteps',
  ],
  properties: {
    summary: { type: Type.STRING },
    soilInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
    productExplanations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['productId', 'reason', 'benefit', 'precautions'],
        properties: {
          productId: { type: Type.STRING },
          reason: { type: Type.STRING },
          benefit: { type: Type.STRING },
          precautions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
    irrigationGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
    soilImprovementGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
    importantWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
    nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
};
