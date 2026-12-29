import { GUIDELINE_STATUS } from '../agronomy.constants.js';

export const ICAR_SHC_THRESHOLDS = {
  id: 'icar-shc-soil-classification-v1',
  source: 'ICAR / Soil Health Card Scheme (India)',
  nitrogen_kg_ha: { lowMax: 240, mediumMax: 480 },
  phosphorus_p2o5_kg_ha: { lowMax: 11, mediumMax: 22 },
  potassium_k2o_kg_ha: { lowMax: 110, mediumMax: 280 },
  organic_carbon_pct: { lowMax: 0.5, mediumMax: 0.75 },
  ph: { acidicMax: 6.5, neutralMax: 7.5 },
};

export const GUIDELINE_REGISTRY = [
  {
    id: 'maharashtra-maize-mpkv-v1',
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
    sourceReferences: [
      {
        publisher: 'Mahatma Phule Krishi Vidyapeeth (MPKV), Rahuri',
        title: 'Recommended Dose of Fertilizers for Maize (Maharashtra)',
        notes: 'RDF 120:60:40 kg/ha N:P2O5:K2O; requires formal local agronomist sign-off before production release.',
      },
    ],
  },
  {
    id: 'maharashtra-wheat-mpkv-v1',
    version: '1.0',
    status: GUIDELINE_STATUS.PENDING_REVIEW,
    reviewStatus: GUIDELINE_STATUS.PENDING_REVIEW,
    crop: 'wheat',
    country: 'India',
    state: 'Maharashtra',
    seasons: ['rabi'],
    irrigationMethods: ['drip', 'sprinkler', 'flood', 'furrow'],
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
        fractions: { N: 0.5, P2O5: 1.0, K2O: 1.0 },
      },
      {
        stageId: 'cri',
        stageName: 'Crown Root Initiation / First Irrigation',
        timingDescription: '21–30 days after sowing',
        fractions: { N: 0.5, P2O5: 0, K2O: 0 },
      },
    ],
    sourceReferences: [
      {
        publisher: 'Mahatma Phule Krishi Vidyapeeth (MPKV), Rahuri',
        title: 'General Recommended Dose of Fertilizers for Irrigated Wheat',
        notes: 'GRDF 120:60:40 kg/ha N:P2O5:K2O; requires formal local agronomist sign-off before production release.',
      },
    ],
  },
];

export function getGuidelineById(id) {
  return GUIDELINE_REGISTRY.find((g) => g.id === id) ?? null;
}

export function getCoverageMatrix() {
  const crops = ['maize', 'wheat', 'rice', 'soybean', 'cotton'];
  return crops.map((crop) => {
    const matched = GUIDELINE_REGISTRY.filter((g) => g.crop === crop);
    if (matched.length === 0) {
      return {
        crop,
        region: 'Maharashtra',
        seasons: [],
        guidelineId: null,
        status: GUIDELINE_STATUS.UNSUPPORTED,
      };
    }
    const first = matched[0];
    return {
      crop,
      region: first.state,
      seasons: first.seasons,
      guidelineId: first.id,
      status: first.status,
    };
  });
}
