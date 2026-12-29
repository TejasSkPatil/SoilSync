import { CROP_QUESTIONS } from './crop.questions.js';
import { LOCATION_QUESTIONS } from './location.questions.js';
import { IRRIGATION_QUESTIONS } from './irrigation.questions.js';
import { SOIL_QUESTIONS } from './soil.questions.js';
import { HISTORY_QUESTIONS } from './history.questions.js';
import { FERTILIZER_QUESTIONS } from './fertilizer.questions.js';
import { MANURE_QUESTIONS } from './manure.questions.js';
import { FARMING_CONDITIONS_QUESTIONS } from './farming-conditions.questions.js';
import { QUESTIONNAIRE_SCHEMA_VERSION } from '../questionnaire.constants.js';

export const QUESTION_BANK = [
  ...CROP_QUESTIONS,
  ...LOCATION_QUESTIONS,
  ...IRRIGATION_QUESTIONS,
  ...SOIL_QUESTIONS,
  ...HISTORY_QUESTIONS,
  ...FERTILIZER_QUESTIONS,
  ...MANURE_QUESTIONS,
  ...FARMING_CONDITIONS_QUESTIONS,
].map((q) => ({
  ...q,
  schemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
}));

export const QUESTION_BANK_MAP = new Map(QUESTION_BANK.map((q) => [q.id, q]));

export function getQuestionById(id) {
  return QUESTION_BANK_MAP.get(id) ?? null;
}

export function getPublicReferenceOptions() {
  return {
    schemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
    totalQuestions: QUESTION_BANK.length,
    crops: getQuestionById('crop_type')?.options ?? [],
    states: getQuestionById('farm_location')?.options ?? [],
    fertilizerProducts: getQuestionById('fertilizer_applications')?.options ?? [],
    manureTypes: getQuestionById('organic_applications')?.options ?? [],
  };
}
