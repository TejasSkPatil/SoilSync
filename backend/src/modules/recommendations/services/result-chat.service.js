import { Type } from '@google/genai';
import { z } from 'zod';
import { envConfig } from '../../../config/index.js';
import { generateStructuredContent } from '../../../integrations/gemini/gemini.service.js';
import { RESULT_CHAT_PROMPT } from '../../../integrations/gemini/prompts/result-chat.prompt.js';
import { AppError, HTTP_STATUS } from '../../../shared/index.js';
import { resolveTrustedAnalysisHandle } from '../../reports/services/analysis-handle.service.js';

const questionText = z.string().trim().min(1).max(500);
const answerText = z.string().trim().min(1).max(4500);
export const chatRequestSchema = z.object({
  analysisId: z.string().regex(/^ANL-[A-F0-9]{24}$/),
  question: questionText,
  language: z.enum(['Auto', 'English', 'Hindi', 'Marathi']).default('Auto'),
  history: z.array(z.object({ question: questionText, answer: answerText }).strict()).max(4).default([]),
}).strict();

const responseSchema = {
  type: Type.OBJECT,
  required: ['answer'],
  properties: { answer: { type: Type.STRING } },
};

const replySchema = z.object({
  answer: answerText.refine(answer => !/\b(?:gemini|nemotron|nvidia)\b/i.test(answer)),
}).strict();

// Allow numeric references only when they match the stored field proposal.
function isGroundedAnswer(answer, products) {
  const normalized = answer.normalize('NFKC').toLowerCase()
    .replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - '०'.charCodeAt(0)))
    .replace(/[‐‑–]/g, '-');
  if (/[<>]|https?:|www\.|\b(bags?|pounds?|tonnes?|litres?|grams?|guarantee\w*)\b/u.test(normalized)) return false;
  const allowed = new Set();
  for (const product of products) {
    for (const label of [product.grade, product.fertilizerName]) {
      if (label) allowed.add(label.toLowerCase());
    }
    allowed.add(product.kgPerHectare + ' kg/ha');
    allowed.add(product.kgPerAcre + ' kg/acre');
    allowed.add(product.totalFieldKg + ' kg');
  }
  let remaining = normalized;
  for (const phrase of [...allowed].sort((a, b) => b.length - a.length)) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exact = new RegExp('(?<![\\p{N}.+-])' + escaped + '(?![\\p{N}\\p{L}]|\\s*(?:/|per\\b))', 'gu');
    remaining = remaining.replace(exact, ' ');
  }
  return !/[\p{N}]|\b(kg|kilograms?)\b/iu.test(remaining);
}

export async function askAboutResult({ ownerId, analysisId, question, language, history, signal }) {
  const result = await resolveTrustedAnalysisHandle({ ownerId, analysisId });
  if (!envConfig.enableAiExplanations || !envConfig.hasGeminiKey) {
    throw new AppError('Chat is not configured.', HTTP_STATUS.SERVICE_UNAVAILABLE, 'CHAT_DISABLED');
  }

  const { farmSummary, soilAnalysis, status, actionable, warnings } = result;
  const context = result.chatContext ? {
    field: result.chatContext,
    summary: result.explanation.summary,
    sections: result.explanation.sections,
    soilInsights: result.explanation.soilInsights,
    recommendations: result.agronomy.fertilizers,
    precautions: result.explanation.precautions,
  } : {
    crop: farmSummary.crop,
    stage: farmSummary.cropStage,
    state: farmSummary.location?.state,
    season: farmSummary.season,
    irrigation: farmSummary.irrigationMethod,
    soil: soilAnalysis.classifications.map(({ key, value, unit, classification }) =>
      ({ key, value, unit, classification })),
    status,
    actionable,
    warnings: warnings.map(w => w.code),
  };

  let raw;
  try {
    raw = await generateStructuredContent({
      contents: [{ role: 'user', parts: [
        { text: RESULT_CHAT_PROMPT },
        { text: JSON.stringify({ context, history, question, language }) },
      ] }],
      responseSchema,
      externalSignal: signal,
      maxRetries: 0,
    });
  } catch {
    throw new AppError('Chat is unavailable.', HTTP_STATUS.SERVICE_UNAVAILABLE, 'CHAT_UNAVAILABLE');
  }
  const reply = replySchema.safeParse(raw);
  if (!reply.success || !isGroundedAnswer(reply.data.answer, context.recommendations || [])) {
    throw new AppError('Could not verify this reply. Try rephrasing your question.',
      HTTP_STATUS.UNPROCESSABLE_ENTITY, 'CHAT_INVALID_REPLY');
  }
  return reply.data;
}
