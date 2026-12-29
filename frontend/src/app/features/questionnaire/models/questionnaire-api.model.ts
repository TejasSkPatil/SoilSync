export type DynamicQuestionType =
  | 'single_select'
  | 'multi_select'
  | 'numeric'
  | 'numeric_with_unit'
  | 'text'
  | 'searchable_select'
  | 'yes_no'
  | 'date'
  | 'month_year'
  | 'crop_select'
  | 'location_select'
  | 'repeatable_group';

export interface DynamicQuestionOption {
  value: string;
  label: string;
  supported?: boolean;
}

export interface DynamicQuestion {
  id: string;
  category: string;
  title: string;
  description: string;
  whyAsking?: string;
  type: DynamicQuestionType;
  required: boolean;
  priority: number;
  allowUnknown: boolean;
  options?: DynamicQuestionOption[];
  units?: string[];
  schemaVersion?: string;
}

export interface DynamicAnswer {
  questionId: string;
  value: unknown;
  unit?: string | null;
  isUnknown?: boolean;
}

export interface FertilizerApplicationEntry {
  product: string;
  quantity: number | null;
  unit: string;
  bagWeightKg?: number | null;
  areaCovered?: {
    value: number | null;
    unit: 'acre' | 'hectare';
  };
  applicationPeriod?: string;
  samplingRelation?: 'before_sampling' | 'after_sampling' | 'unknown';
}

export interface OrganicApplicationEntry {
  manureType: string;
  quantity: number | null;
  unit: string;
  approximateWeightKg?: number | null;
  areaCovered?: {
    value: number | null;
    unit: 'acre' | 'hectare';
  };
  applicationPeriod?: string;
}

export interface QuestionnaireProgress {
  answered: number;
  remainingRequired: number;
  estimatedTotal: number;
}

export interface QuestionnaireStepData {
  schemaVersion: string;
  currentQuestion: DynamicQuestion | null;
  activeAnswers: DynamicAnswer[];
  removedQuestionIds: string[];
  progress: QuestionnaireProgress;
  selectionSource: 'rules' | 'gemini' | 'deterministic_fallback';
  aiFallbackNotice: string | null;
  complete: boolean;
}

export interface NormalizedFarmingContext {
  schemaVersion: string;
  crop: {
    type: string | null;
    variety: string | null;
    stage: string | null;
    sowingDate: string | null;
    targetYield: { value: number; unit: string | null } | null;
  };
  farm: {
    area: {
      value: number | null;
      unit: string | null;
      areaHectares: number | null;
      conversionStatus: string;
    };
    location: {
      state: string | null;
      district: string | null;
      village: string | null;
    };
    season: string | null;
    rainfallConditions: string | null;
  };
  irrigation: {
    method: string | null;
    frequency: string | null;
    waterAvailability: string | null;
    drainage: string | null;
    source: string | null;
  };
  soil: {
    selectedSampleIndex: number;
    texture: string | null;
    soilType: string | null;
    verifiedParameters: Array<{ key: string; value: number | string | null; unit: string | null }>;
  };
  history: {
    previousCrop: string | null;
    residueHandling: string | null;
    fallowDuration: string | null;
    fertilizerApplied: boolean | 'unknown';
    fertilizerApplications: FertilizerApplicationEntry[];
    organicManureApplied: boolean | 'unknown';
    organicApplications: OrganicApplicationEntry[];
  };
  farmingProblems: string[];
  dataQuality: {
    missingFields: string[];
    warnings: string[];
    questionnaireComplete: boolean;
    recommendationReadiness: 'ready' | 'needs_review' | 'incomplete';
  };
}

export interface QuestionnaireCompleteData {
  schemaVersion: string;
  farmingContext: NormalizedFarmingContext;
  warnings: string[];
}
