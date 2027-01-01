import { cropNameSchema } from '../../shared/crop-name.js';
import { z } from 'zod';
import { QUESTION_BANK_MAP } from './question-bank/index.js';
import {
  MAX_REPEATABLE_ENTRIES,
  MAX_TEXT_LENGTH,
  QUESTIONNAIRE_ERROR_CODES,
} from './questionnaire.constants.js';

export const soilContextSchema = z
  .object({
    sampleIndex: z.number().int().positive().optional().default(1),
    parameters: z
      .array(
        z.object({
          key: z.string().min(1),
          value: z.union([z.number(), z.string(), z.null()]),
          unit: z.string().nullable().optional(),
          basis: z.string().max(100).nullish(),
          fraction: z.string().max(100).nullish(),
          qualifier: z.string().max(100).nullish(),
          laboratoryStatus: z.string().max(100).nullish(),
          verificationStatus: z.string().optional(),
        })
      )
      .optional()
      .default([]),
  })
  .nullable()
  .optional();

const isCropQuestion = id => id === 'crop_type' || id === 'previous_crop';

export const answerItemSchema = z.object({
  questionId: z.string().min(1).max(64),
  value: z.any(),
  unit: z.string().max(40).nullable().optional(),
  isUnknown: z.boolean().optional(),
}).transform(answer => isCropQuestion(answer.questionId) && typeof answer.value === 'string'
  ? { ...answer, value: answer.value.trim() }
  : answer);

export const questionnaireRequestSchema = z.object({
  schemaVersion: z.string().optional().default('1.0'),
  soilReport: soilContextSchema,
  answers: z.array(answerItemSchema).max(50).optional().default([]),
  useAi: z.boolean().optional().default(true),
});

export function validateSubmittedAnswers(answers = []) {
  const errors = [];
  const warnings = [];
  const seenIds = new Set();

  for (const ans of answers) {
    if (seenIds.has(ans.questionId)) {
      errors.push({
        code: QUESTIONNAIRE_ERROR_CODES.INVALID_ANSWER,
        questionId: ans.questionId,
        message: `Duplicate answer submitted for question "${ans.questionId}".`,
      });
      continue;
    }
    seenIds.add(ans.questionId);

    const def = QUESTION_BANK_MAP.get(ans.questionId);
    if (!def) {
      errors.push({
        code: QUESTIONNAIRE_ERROR_CODES.INVALID_QUESTION_ID,
        questionId: ans.questionId,
        message: `Unsupported question identifier "${ans.questionId}".`,
      });
      continue;
    }

    if (ans.questionId === 'previous_crop' && ans.isUnknown && ans.value !== 'unknown') {
      errors.push({
        code: QUESTIONNAIRE_ERROR_CODES.INVALID_ANSWER,
        questionId: ans.questionId,
        message: 'Choose Not Sure or enter a previous crop.',
      });
      continue;
    }

    if (ans.isUnknown || ans.value === 'unknown') {
      if (!def.allowUnknown) {
        errors.push({
          code: QUESTIONNAIRE_ERROR_CODES.REQUIRED_ANSWER_MISSING,
          questionId: ans.questionId,
          message: `"${def.title}" requires a valid answer.`,
        });
      }
      continue;
    }

    if (ans.questionId === 'farm_area') {
      const areaNum = Number(ans.value);
      if (ans.value === null || ans.value === '' || Number.isNaN(areaNum) || areaNum <= 0) {
        errors.push({
          code: QUESTIONNAIRE_ERROR_CODES.INVALID_FARM_AREA,
          questionId: ans.questionId,
          message: 'Farm area must be a positive number greater than 0.',
        });
      }
      if (!ans.unit || !['acre', 'acres', 'hectare', 'hectares'].includes(ans.unit.toLowerCase())) {
        errors.push({
          code: QUESTIONNAIRE_ERROR_CODES.INVALID_UNIT,
          questionId: ans.questionId,
          message: 'Farm area unit must be acre or hectare.',
        });
      }
    }

    if (ans.questionId === 'farm_location') {
      const loc = ans.value;
      if (!loc || typeof loc !== 'object' || !loc.state || !String(loc.district || '').trim()) {
        errors.push({
          code: QUESTIONNAIRE_ERROR_CODES.REQUIRED_ANSWER_MISSING,
          questionId: ans.questionId,
          message: 'Please provide both State and District for your farm location.',
        });
      }
    }

    if (ans.questionId === 'farming_problems' && Array.isArray(ans.value)) {
      if (ans.value.includes('none') && ans.value.length > 1) {
        errors.push({
          code: QUESTIONNAIRE_ERROR_CODES.INCONSISTENT_ANSWERS,
          questionId: ans.questionId,
          message: 'Cannot select "None" together with specific farming problems.',
        });
      }
    }

    if (def.type === 'text' && typeof ans.value === 'string' && ans.value.length > MAX_TEXT_LENGTH) {
      errors.push({
        code: QUESTIONNAIRE_ERROR_CODES.INVALID_ANSWER,
        questionId: ans.questionId,
        message: `Text answer exceeds maximum length of ${MAX_TEXT_LENGTH} characters.`,
      });
    }

    if (def.type === 'repeatable_group' && Array.isArray(ans.value)) {
      if (ans.value.length > MAX_REPEATABLE_ENTRIES) {
        errors.push({
          code: QUESTIONNAIRE_ERROR_CODES.INVALID_ANSWER,
          questionId: ans.questionId,
          message: `Cannot submit more than ${MAX_REPEATABLE_ENTRIES} entries.`,
        });
      }
      for (const entry of ans.value) {
        if (entry?.quantity !== undefined && entry?.quantity !== null && Number(entry.quantity) < 0) {
          errors.push({
            code: QUESTIONNAIRE_ERROR_CODES.INVALID_QUANTITY,
            questionId: ans.questionId,
            message: 'Applied quantity cannot be negative.',
          });
        }
      }
    }

    if (isCropQuestion(ans.questionId) && !cropNameSchema.safeParse(ans.value).success) {
      errors.push({
        code: QUESTIONNAIRE_ERROR_CODES.INVALID_ANSWER,
        questionId: ans.questionId,
        message: 'Enter a crop name of up to 80 characters.',
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
