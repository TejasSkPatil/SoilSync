import { z } from 'zod';
import { envConfig } from '../../../config/index.js';
import { generateStructuredContent } from '../../../integrations/gemini/gemini.service.js';
import {
  RECOMMENDATION_EXPLANATION_PROMPT,
  RECOMMENDATION_EXPLANATION_PROMPT_VERSION,
  RECOMMENDATION_EXPLANATION_SCHEMA,
} from '../../../integrations/gemini/prompts/recommendation-explanation.prompt.js';
import { getGeminiLanguageInstruction, resolveLanguageCode } from '../../../shared/localization/language.config.js';
import { validateRecommendationOutput } from '../validators/recommendation.validator.js';

const safeLine = z.string().trim().min(1).max(600);

export const geminiExplanationSchema = z
  .object({
    summary: z.string().trim().min(1).max(1600),
    soilInsights: z.array(safeLine).max(20).default([]),
    productExplanations: z
      .array(
        z
          .object({
            productId: z.string().trim().min(1).max(100),
            reason: safeLine,
            benefit: safeLine,
            precautions: z.array(safeLine).max(6).default([]),
          })
          .strict(),
      )
      .max(10)
      .default([]),
    irrigationGuidance: z.array(safeLine).max(6).default([]),
    soilImprovementGuidance: z.array(safeLine).max(6).default([]),
    importantWarnings: z.array(safeLine).max(10).default([]),
    nextSteps: z.array(safeLine).max(10).default([]),
  })
  .strict();

export function buildDeterministicFallbackExplanation({ agronomyPlan, farmingContext, language = 'en' }) {
  const lang = resolveLanguageCode(language);
  const crop = farmingContext?.crop?.type || 'selected crop';
  const count = agronomyPlan?.fertilizers?.length || 0;
  let summary;
  if (lang === 'hi') {
    summary =
      count > 0
        ? `सत्यापित मिट्टी मानों के आधार पर ${crop} के लिए ${count} उर्वरक सिफारिशें तैयार की गई हैं।`
        : `उपलब्ध नियमों और मानों के आधार पर ${crop} के लिए सटीक उर्वरक मात्रा निर्धारित नहीं की जा सकी।`;
  } else if (lang === 'mr') {
    summary =
      count > 0
        ? `पडताळलेल्या माती परीक्षण मूल्यांनुसार ${crop} साठी ${count} खत शिफारशी तयार केल्या आहेत.`
        : `उपलब्ध नियम आणि मूल्यांनुसार ${crop} साठी अचूक खत प्रमाण निश्चित करता आले नाही.`;
  } else {
    summary =
      count > 0
        ? `Deterministic agronomy calculations generated ${count} fertilizer recommendation(s) for ${crop} based on verified soil measurements.`
        : `Quantitative fertilizer doses could not be established for ${crop} with the currently available rules and measurements.`;
  }

  return {
    source: 'deterministic_fallback',
    language: lang,
    promptVersion: RECOMMENDATION_EXPLANATION_PROMPT_VERSION,
    summary,
    soilInsights: [],
    productExplanations: (agronomyPlan?.fertilizers || []).map((f) => ({
      productId: f.productId,
      reason: `Selected to address remaining ${Object.entries(f.compositionPercent || {})
        .filter(([, v]) => v > 0)
        .map(([k]) => k)
        .join('/')} nutrient requirement.`,
      benefit: `${f.fertilizerName} (${f.grade}) supplies verified nutrient composition.`,
      precautions: f.restrictions || [],
    })),
    irrigationGuidance: [],
    soilImprovementGuidance: [],
    importantWarnings: agronomyPlan?.warnings || [],
    nextSteps:
      agronomyPlan?.missingInformation?.length > 0
        ? [`Provide or verify missing fields: ${agronomyPlan.missingInformation.join(', ')}.`]
        : [],
  };
}

export async function generateApprovedPlanExplanation({
  verifiedSnapshot,
  farmingContext,
  agronomyPlan,
  language = 'en',
  explainFn = generateStructuredContent,
  signal,
}) {
  const lang = resolveLanguageCode(language);
  if (!envConfig.hasGeminiKey || !envConfig.enableAiExplanations) {
    return buildDeterministicFallbackExplanation({ agronomyPlan, farmingContext, language: lang });
  }

  try {
    const promptPayload = {
      outputLanguage: getGeminiLanguageInstruction(lang),
      crop: farmingContext?.crop?.type ?? null,
      season: farmingContext?.farm?.season ?? null,
      verifiedMeasurements: verifiedSnapshot.verifiedParameters,
      missingInformation: agronomyPlan.missingInformation,
      approvedProducts: (agronomyPlan.fertilizers || []).map((f) => ({
        productId: f.productId,
        name: f.fertilizerName,
        grade: f.grade,
      })),
      warnings: agronomyPlan.warnings,
    };

    const raw = await explainFn({
      contents: [
        {
          role: 'user',
          parts: [
            { text: RECOMMENDATION_EXPLANATION_PROMPT },
            { text: JSON.stringify(promptPayload) },
          ],
        },
      ],
      responseSchema: RECOMMENDATION_EXPLANATION_SCHEMA,
      externalSignal: signal,
      maxRetries: Math.min(1, envConfig.geminiMaxRetries),
    });

    const parsed = geminiExplanationSchema.safeParse(raw);
    if (!parsed.success) {
      return buildDeterministicFallbackExplanation({ agronomyPlan, farmingContext, language: lang });
    }

    validateRecommendationOutput({
      verifiedSnapshot,
      agronomyPlan,
      explanation: parsed.data,
    });

    return {
      source: 'gemini',
      language: lang,
      promptVersion: RECOMMENDATION_EXPLANATION_PROMPT_VERSION,
      ...parsed.data,
    };
  } catch {
    return buildDeterministicFallbackExplanation({ agronomyPlan, farmingContext, language: lang });
  }
}
