import { AnalysisResult, FarmDetails, ReportHistory, SoilParameter } from '../models';
import { createEmptySoilParameters } from '../core/config/soil-parameters.config';

export function createDemoSoilParameters(): SoilParameter[] {
  const params = createEmptySoilParameters();
  const sampleValues: Record<string, { value: number; unit: any; status: any; confidence?: number }> = {
    nitrogen: { value: 195, unit: 'kg/ha', status: 'extracted', confidence: 0.94 },
    phosphorus: { value: 18, unit: 'kg/ha', status: 'extracted', confidence: 0.91 },
    potassium: { value: 210, unit: 'kg/ha', status: 'extracted', confidence: 0.93 },
    ph: { value: 6.8, unit: 'pH', status: 'extracted', confidence: 0.97 },
    organic_carbon: { value: 0.54, unit: '%', status: 'extracted', confidence: 0.89 },
    electrical_conductivity: { value: 0.32, unit: 'dS/m', status: 'needs_review', confidence: 0.76 },
    zinc: { value: 0.58, unit: 'ppm', status: 'extracted', confidence: 0.88 },
  };

  return params.map((p) => {
    const sample = sampleValues[p.key];
    if (!sample) return p;
    return {
      ...p,
      measurement: {
        value: sample.value,
        unit: sample.unit,
        originalValue: sample.value,
        originalUnit: sample.unit,
      },
      status: sample.status,
      confidence: sample.confidence,
    };
  });
}

export const DEMO_FARM_DETAILS: FarmDetails = {
  crop: 'wheat',
  area: 2.5,
  areaUnit: 'acres',
  location: {
    state: 'Maharashtra',
    district: 'Nashik',
    village: 'Niphad',
  },
  season: 'Rabi',
  soilTexture: 'Loamy',
  soilClassification: 'Medium Black / Loamy',
  irrigationMethod: 'Drip Irrigation',
  previousCrop: 'Soybean',
  fertilizerHistory: { applied: 'no' },
  organicManure: {
    applied: 'yes',
    manureType: 'Farmyard Manure (FYM)',
    quantity: 2,
    unit: 'tonnes/acre',
  },
  waterAvailability: 'Sufficient',
  farmingProblems: ['None'],
  expectedYield: 18,
  expectedYieldUnit: 'quintals/acre',
  expectedYieldNotSure: false,
};

export const DEMO_ANALYSIS_RESULT: AnalysisResult = {
  reportId: 'DEMO-2026-001',
  analyzedAt: '2026-12-20T09:30:00.000Z',
  isDemo: true,
  cropName: 'Wheat (Gehu)',
  farmAreaLabel: '2.5 Acres',
  locationLabel: 'Niphad, Nashik, Maharashtra',
  nutrientStatuses: [
    { key: 'ph', label: 'Soil pH', value: 6.8, unit: 'pH', rating: 'adequate', referenceRange: '6.5 – 7.5 pH' },
    { key: 'nitrogen', label: 'Nitrogen (N)', value: 195, unit: 'kg/ha', rating: 'low', referenceRange: '280 – 560 kg/ha' },
    { key: 'phosphorus', label: 'Phosphorus (P)', value: 18, unit: 'kg/ha', rating: 'moderate', referenceRange: '10 – 25 kg/ha' },
    { key: 'potassium', label: 'Potassium (K)', value: 210, unit: 'kg/ha', rating: 'adequate', referenceRange: '110 – 280 kg/ha' },
    { key: 'organic_carbon', label: 'Organic Carbon', value: 0.54, unit: '%', rating: 'moderate', referenceRange: '0.50 – 0.75 %' },
    { key: 'electrical_conductivity', label: 'Electrical Conductivity', value: 0.32, unit: 'dS/m', rating: 'adequate', referenceRange: '< 1.0 dS/m' },
  ],
  recommendations: [
    {
      fertilizerName: 'DAP (Di-Ammonium Phosphate)',
      nutrientComposition: '18-46-0',
      quantityPerUnit: 52,
      areaUnitLabel: 'acre',
      totalQuantity: 130,
      totalUnit: 'kg',
      applicationStage: 'At Sowing (Basal)',
      applicationMethod: 'Band placement 4–5 cm below seed',
      reason: 'Supplies phosphorus requirement and starter nitrogen at root establishment.',
    },
    {
      fertilizerName: 'Urea',
      nutrientComposition: '46-0-0',
      quantityPerUnit: 78,
      areaUnitLabel: 'acre',
      totalQuantity: 195,
      totalUnit: 'kg',
      applicationStage: 'Split: Sowing, Crown Root, Booting',
      applicationMethod: 'Broadcast before light irrigation / drip fertigation',
      reason: 'Addresses low available nitrogen (195 kg/ha) across key wheat growth stages.',
    },
    {
      fertilizerName: 'MOP (Muriate of Potash)',
      nutrientComposition: '0-0-60',
      quantityPerUnit: 20,
      areaUnitLabel: 'acre',
      totalQuantity: 50,
      totalUnit: 'kg',
      applicationStage: 'At Sowing (Basal)',
      applicationMethod: 'Incorporate into topsoil before sowing',
      reason: 'Maintains potassium balance and supports grain filling and stalk strength.',
    },
  ],
  schedule: [
    {
      stage: 'Before Sowing',
      timing: '7–10 days prior to sowing',
      fertilizerName: 'Well-decomposed FYM / Compost',
      quantity: '2 tonnes/acre (5 tonnes total)',
      instructions: 'Spread evenly and incorporate during final harrowing.',
      precautions: 'Ensure manure is fully decomposed to avoid termite attraction.',
    },
    {
      stage: 'At Sowing',
      timing: 'Day 0 (Basal Dose)',
      fertilizerName: 'DAP + MOP + 1/3 Urea',
      quantity: '130 kg DAP + 50 kg MOP + 65 kg Urea (total)',
      instructions: 'Place DAP and MOP in seed furrows slightly below seed depth.',
      precautions: 'Avoid direct seed-to-fertilizer contact.',
    },
    {
      stage: 'Vegetative Stage',
      timing: '21–25 days after sowing (CRI stage)',
      fertilizerName: 'Urea (Top Dressing 1)',
      quantity: '65 kg total',
      instructions: 'Apply after first crown root initiation irrigation.',
      precautions: 'Do not apply on standing water or wet foliage.',
    },
    {
      stage: 'Later Growth Stage',
      timing: '45–50 days after sowing (Tillering / Booting)',
      fertilizerName: 'Urea (Top Dressing 2)',
      quantity: '65 kg total',
      instructions: 'Apply evenly before irrigation to support panicle development.',
    },
  ],
  organicAlternatives: [
    {
      name: 'Farmyard Manure (FYM)',
      suggestedQuantity: '2–3 tonnes per acre',
      benefit: 'Improves soil organic carbon (currently 0.54%) and moisture retention.',
    },
    {
      name: 'Vermicompost',
      suggestedQuantity: '500 kg per acre',
      benefit: 'Provides micronutrients and enhances microbial activity around wheat roots.',
    },
  ],
  weatherAdvice: {
    irrigationGuidance: 'Schedule drip irrigation cycles around split nitrogen applications so nutrients reach the active root zone.',
    rainfallPrecautions: 'Avoid top-dressing urea immediately before heavy rainfall to prevent surface runoff and leaching.',
    waterAvailabilityNotes: 'With sufficient irrigation available, splitting nitrogen into three doses improves uptake efficiency.',
    applicationPrecautions: 'Apply fertilizers during cooler morning or late afternoon hours.',
  },
  aiExplanation:
    'SAMPLE EXPLANATION (DEMO MODE): Your illustrative soil sample shows neutral pH (6.8) and adequate potassium (210 kg/ha), while available nitrogen (195 kg/ha) is low. Splitting urea across sowing, crown root initiation, and tillering stages helps wheat absorb nitrogen efficiently while DAP and MOP provide balanced phosphorus and potassium at sowing.',
  sourcesAndLimitations: {
    guidelineSource: 'Demonstration Fixture (ICAR / State Agricultural University reference format)',
    modelVersion: 'Demo Mode (ML & Gemini integration scheduled for Phase 4+)',
    supportedCoverage: 'Illustrative Wheat (Rabi) sample for Maharashtra',
    missingInformation: ['Live backend calculation not invoked in Demo Mode'],
    validationStatus: 'Sample Demonstration Only — Not Personalized Advice',
    disclaimer:
      'This is an illustrative demonstration report. Always verify soil test units and consult your local Krishi Vigyan Kendra (KVK) or agronomist before field application.',
  },
};

export const DEMO_HISTORY_REPORTS: ReportHistory[] = [
  {
    id: 'DEMO-2026-001',
    analyzedAt: '2026-12-20T09:30:00.000Z',
    cropName: 'Wheat (Gehu)',
    farmAreaLabel: '2.5 Acres',
    locationLabel: 'Niphad, Nashik, Maharashtra',
    status: 'demo_sample',
    isDemo: true,
    result: DEMO_ANALYSIS_RESULT,
  },
  {
    id: 'DEMO-2026-002',
    analyzedAt: '2026-11-12T14:15:00.000Z',
    cropName: 'Maize (Makka)',
    farmAreaLabel: '1.5 Hectares',
    locationLabel: 'Davangere, Karnataka',
    status: 'demo_sample',
    isDemo: true,
    result: {
      ...DEMO_ANALYSIS_RESULT,
      reportId: 'DEMO-2026-002',
      analyzedAt: '2026-11-12T14:15:00.000Z',
      cropName: 'Maize (Makka)',
      farmAreaLabel: '1.5 Hectares',
      locationLabel: 'Davangere, Karnataka',
    },
  },
];
