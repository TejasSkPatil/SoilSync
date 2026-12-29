import { getPublicReferenceOptions } from './question-bank/index.js';
import { getNextQuestionnaireStep } from './services/question-selector.service.js';
import { buildNormalizedFarmingContext } from './services/farming-context.service.js';
import { validateSubmittedAnswers } from './questionnaire.validation.js';
import { QUESTIONNAIRE_ERROR_CODES, QUESTIONNAIRE_SCHEMA_VERSION } from './questionnaire.constants.js';
import { HTTP_STATUS } from '../../shared/index.js';

export class QuestionnaireError extends Error {
  constructor({ code, message, statusCode = HTTP_STATUS.BAD_REQUEST, details }) {
    super(message);
    this.name = 'QuestionnaireError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export async function startQuestionnaireSession({ soilReport }) {
  return getNextQuestionnaireStep({
    soilReport,
    answers: [],
    useAi: false,
  });
}

export async function advanceQuestionnaire({ soilReport, answers, useAi, signal }) {
  const validation = validateSubmittedAnswers(answers);
  if (!validation.valid) {
    throw new QuestionnaireError({
      code: validation.errors[0].code,
      message: validation.errors[0].message,
      statusCode: HTTP_STATUS.BAD_REQUEST,
      details: validation.errors,
    });
  }

  return getNextQuestionnaireStep({
    soilReport,
    answers,
    useAi,
    signal,
  });
}

export function validateQuestionnaireAnswers({ answers }) {
  const validation = validateSubmittedAnswers(answers);
  return {
    schemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
    ...validation,
  };
}

export function completeQuestionnaire({ soilReport, answers }) {
  const validation = validateSubmittedAnswers(answers);
  if (!validation.valid) {
    throw new QuestionnaireError({
      code: validation.errors[0].code,
      message: validation.errors[0].message,
      statusCode: HTTP_STATUS.BAD_REQUEST,
      details: validation.errors,
    });
  }

  const farmingContext = buildNormalizedFarmingContext({ soilReport, answers });
  if (!farmingContext.dataQuality.questionnaireComplete) {
    throw new QuestionnaireError({
      code: QUESTIONNAIRE_ERROR_CODES.QUESTIONNAIRE_INCOMPLETE,
      message: 'Please answer all required farming questions before completing.',
      statusCode: HTTP_STATUS.BAD_REQUEST,
      details: farmingContext.dataQuality.missingFields.map((field) => ({
        field,
        message: `Missing required field: ${field}`,
      })),
    });
  }

  return {
    schemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
    farmingContext,
    warnings: [...validation.warnings, ...farmingContext.dataQuality.warnings],
  };
}

export function getQuestionnaireOptions() {
  return getPublicReferenceOptions();
}
