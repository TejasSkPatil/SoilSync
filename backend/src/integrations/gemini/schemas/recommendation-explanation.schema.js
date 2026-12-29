import { Type } from '@google/genai';

export const RECOMMENDATION_EXPLANATION_SCHEMA = {
  type: Type.OBJECT,
  required: [
    'summary',
    'soilInsights',
    'fertilizerReasons',
    'scheduleExplanation',
    'irrigationGuidance',
    'organicInputGuidance',
    'precautions',
    'nextSteps',
  ],
  properties: {
    summary: { type: Type.STRING },
    soilInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['factId', 'explanation'],
        properties: {
          factId: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
      },
    },
    fertilizerReasons: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['productId', 'factIds', 'explanation'],
        properties: {
          productId: { type: Type.STRING },
          factIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          explanation: { type: Type.STRING },
        },
      },
    },
    scheduleExplanation: { type: Type.ARRAY, items: { type: Type.STRING } },
    irrigationGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
    organicInputGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
    precautions: { type: Type.ARRAY, items: { type: Type.STRING } },
    nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
};
