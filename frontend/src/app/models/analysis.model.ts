import { FarmDetails } from './farm.model';
import { NutrientRating, SoilParameter, SoilUnit } from './soil.model';

export interface NutrientStatus {
  key: string;
  label: string;
  value: number | null;
  unit: SoilUnit;
  rating: NutrientRating;
  referenceRange?: string;
}

export interface FertilizerRecommendation {
  fertilizerName: string;
  nutrientComposition: string;
  quantityPerUnit: number;
  areaUnitLabel: string;
  totalQuantity: number;
  totalUnit: string;
  applicationStage: string;
  applicationMethod: string;
  reason: string;
}

export interface ApplicationSchedule {
  stage: string;
  timing: string;
  fertilizerName: string;
  quantity: string;
  instructions: string;
  precautions?: string;
}

export interface OrganicAlternative {
  name: string;
  suggestedQuantity: string;
  benefit: string;
}

export interface WeatherAdvice {
  irrigationGuidance: string;
  rainfallPrecautions: string;
  waterAvailabilityNotes: string;
  applicationPrecautions: string;
}

export interface AnalysisRequest {
  soilParameters: SoilParameter[];
  farmDetails: FarmDetails;
}

export interface AnalysisResult {
  reportId: string;
  analyzedAt: string;
  isDemo: boolean;
  cropName: string;
  farmAreaLabel: string;
  locationLabel: string;
  nutrientStatuses: NutrientStatus[];
  recommendations: FertilizerRecommendation[];
  schedule: ApplicationSchedule[];
  organicAlternatives: OrganicAlternative[];
  weatherAdvice: WeatherAdvice;
  aiExplanation: string;
  sourcesAndLimitations: {
    guidelineSource: string;
    modelVersion?: string;
    supportedCoverage: string;
    missingInformation: string[];
    validationStatus: string;
    disclaimer: string;
  };
}

export interface ReportHistory {
  id: string;
  analyzedAt: string;
  cropName: string;
  farmAreaLabel: string;
  locationLabel: string;
  status: 'completed' | 'demo_sample' | 'needs_review';
  isDemo: boolean;
  result: AnalysisResult;
}
