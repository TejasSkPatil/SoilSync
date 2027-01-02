import { z } from 'zod';
import { logger } from '../../../config/index.js';
import { generateStructuredContent } from '../../../integrations/gemini/gemini.service.js';
import { QUESTIONNAIRE_PERSONALIZATION_PROMPT } from '../../../integrations/gemini/prompts/questionnaire.prompt.js';
import { QUESTIONNAIRE_RESPONSE_SCHEMA } from '../../../integrations/gemini/schemas/questionnaire-response.schema.js';
import { MAX_AI_OPTIONAL_QUESTIONS } from '../questionnaire.constants.js';

const aiResponseSchema = z.object({
  selectedQuestions: z.array(
    z.object({
      questionId: z.string().min(1),
      priority: z.number().int().min(1).max(100),
      reason: z.string().min(1).max(240),
    })
  ),
});

export function buildMinimalGeminiContext({ soilReport, answerMap, eligibleOptionalQuestions }) {
  const soil = {};
  for (const param of soilReport?.parameters || []) {
    if (param.value !== null && param.value !== undefined && param.value !== '') {
      soil[param.key] = {
        value: param.value,
        unit: param.unit ?? null,
      };
    }
  }

  return {
    soil,
    crop: answerMap.get('crop_type')?.value ?? null,
    season: answerMap.get('farming_season')?.value ?? null,
    irrigation: answerMap.get('irrigation_method')?.value ?? null,
    answeredQuestionIds: Array.from(answerMap.keys()),
    eligibleQuestions: eligibleOptionalQuestions.map((q) => ({
      id: q.id,
      title: q.title,
      description: q.description,
    })),
  };
}

export async function selectOptionalQuestionsWithAi({
  soilReport,
  answerMap,
  eligibleOptionalQuestions,
  signal,
}) {
  if (!eligibleOptionalQuestions.length) {
    return {
      selected: [],
      source: 'rules',
      fallbackNotice: null,
    };
  }

  const eligibleIds = new Set(eligibleOptionalQuestions.map((q) => q.id));
  const minimalContext = buildMinimalGeminiContext({
    soilReport,
    answerMap,
    eligibleOptionalQuestions,
  });

  try {
    const raw = await generateStructuredContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: QUESTIONNAIRE_PERSONALIZATION_PROMPT },
            { text: JSON.stringify(minimalContext) },
          ],
        },
      ],
      responseSchema: QUESTIONNAIRE_RESPONSE_SCHEMA,
      maxRetries: 1,
      externalSignal: signal,
    });

    const parsed = aiResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Invalid AI questionnaire selection schema');
    }

    const seen = new Set();
    const validated = [];

    for (const item of parsed.data.selectedQuestions) {
      if (!eligibleIds.has(item.questionId)) continue;
      if (answerMap.has(item.questionId)) continue;
      if (seen.has(item.questionId)) continue;

      seen.add(item.questionId);
      validated.push({
        questionId: item.questionId,
        priority: item.priority,
        reason: item.reason.trim().slice(0, 200),
      });

      if (validated.length >= MAX_AI_OPTIONAL_QUESTIONS) {
        break;
      }
    }

    return {
      selected: validated,
      source: 'gemini',
      fallbackNotice: null,
    };
  } catch (error) {
    logger.warn('Gemini questionnaire personalization unavailable; using deterministic fallback', {
      reason: error?.code || error?.message,
    });
    return {
      selected: [],
      source: 'deterministic_fallback',
      fallbackNotice:
        'Personalized AI questions are temporarily unavailable. You can continue with the standard farming questions.',
    };
  }
}
