import { GUIDELINE_STATUS } from './legacy-constants.js';

export const GUIDELINE_REGISTRY = [
  {
    id: 'synthetic-test-only',
    version: '1.0',
    status: GUIDELINE_STATUS.PENDING_REVIEW,
    reviewStatus: GUIDELINE_STATUS.PENDING_REVIEW,
    crop: 'maize',
    country: 'India',
    state: 'Maharashtra',
    seasons: ['kharif', 'rabi'],
    irrigationMethods: ['drip', 'sprinkler', 'flood', 'furrow', 'rainfed'],
    methodology: 'regional_recommended_dose',
    nutrientBasis: ['N', 'P2O5', 'K2O'],
    requiredMeasurements: ['ph', 'nitrogen', 'phosphorus', 'potassium'],
    nutrientRequirementsKgHa: {
      N: 120,
      P2O5: 60,
      K2O: 40,
    },
    stageSplit: [
      {
        stageId: 'basal',
        stageName: 'At Sowing (Basal Dose)',
        timingDescription: 'Day 0 at sowing',
        fractions: { N: 0.33, P2O5: 1.0, K2O: 1.0 },
      },
      {
        stageId: 'knee_high',
        stageName: 'Knee-High Stage',
        timingDescription: '25–30 days after sowing',
        fractions: { N: 0.34, P2O5: 0, K2O: 0 },
      },
      {
        stageId: 'tasseling',
        stageName: 'Pre-Tasseling Stage',
        timingDescription: '45–50 days after sowing',
        fractions: { N: 0.33, P2O5: 0, K2O: 0 },
      },
    ],
    sourceReferences: [],
  },
];
