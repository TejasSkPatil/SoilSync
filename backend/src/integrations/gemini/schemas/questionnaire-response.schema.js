import { Type } from '@google/genai';

export const QUESTIONNAIRE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: ['selectedQuestions'],
  properties: {
    selectedQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['questionId', 'priority', 'reason'],
        properties: {
          questionId: { type: Type.STRING },
          priority: { type: Type.INTEGER },
          reason: { type: Type.STRING },
        },
      },
    },
  },
};
