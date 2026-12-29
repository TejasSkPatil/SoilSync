export type SoilUnit =
  | 'kg/ha'
  | 'kg/acre'
  | 'ppm'
  | 'mg/kg'
  | '%'
  | 'dS/m'
  | 'mS/cm'
  | 'µS/cm'
  | 'cmol(+)/kg'
  | 'pH';

export type ParameterVerificationStatus =
  | 'unverified'
  | 'entered_manually'
  | 'extracted'
  | 'needs_review'
  | 'missing'
  | 'unreadable'
  | 'ambiguous'
  | 'invalid'
  | 'corrected'
  | 'verified';

export type ExtractionStatus =
  | 'pending'
  | 'processing'
  | 'extracted'
  | 'partial'
  | 'needs_review'
  | 'unsupported'
  | 'failed';

export type NutrientRating =
  | 'low'
  | 'moderate'
  | 'adequate'
  | 'high'
  | 'needs_review'
  | 'not_available';

export type ParameterCategory = 'primary' | 'property' | 'secondary_micro';

export interface SoilMeasurement {
  value: number | null;
  unit: SoilUnit | string;
  originalValue?: number | null;
  originalUnit?: SoilUnit | string | null;
}

export interface SoilParameter {
  key: string;
  label: string;
  originalLabel?: string | null;
  rawValue?: string | null;
  symbol?: string;
  category: ParameterCategory;
  measurement: SoilMeasurement;
  status: ParameterVerificationStatus;
  basis?: string | null;
  measurementType?: string | null;
  qualifier?: string | null;
  laboratoryStatus?: string | null;
  sourcePage?: number | null;
  source?: 'gemini' | 'manual' | 'user_corrected' | 'demo';
  warnings?: string[];
  confidence?: number;
  allowedUnits: readonly (SoilUnit | string)[];
  helperText: string;
  required?: boolean;
  min?: number;
  max?: number;
}

export interface ExtractedSampleParameter {
  key: string;
  displayName: string;
  originalLabel?: string | null;
  rawValue?: string | null;
  value: number | string | null;
  unit: string | null;
  originalUnit?: string | null;
  basis?: string | null;
  measurementType?: string | null;
  qualifier?: string | null;
  laboratoryStatus?: string | null;
  sourcePage?: number | null;
  source: 'gemini' | 'manual' | 'user_corrected';
  verificationStatus: ParameterVerificationStatus;
  warnings: string[];
}

export interface ExtractedSample {
  sampleIndex: number;
  sampleLabel?: string | null;
  parameters: ExtractedSampleParameter[];
  missingParameters: string[];
  warnings: string[];
}

export interface ExtractionResponseData {
  documentType: string;
  language?: string | null;
  extractionStatus: ExtractionStatus;
  reportMetadata: {
    sampleDate?: string | null;
    reportDate?: string | null;
    laboratoryName?: string | null;
    testingMethod?: string | null;
    samplingDepth?: string | null;
    cropMentioned?: string | null;
  };
  samples: ExtractedSample[];
}

export interface SoilReport {
  id?: string;
  fileName?: string;
  fileSizeBytes?: number;
  fileType?: string;
  previewUrl?: string;
  source: 'upload' | 'manual' | 'demo';
  uploadedAt?: string;
  parameters: SoilParameter[];
  verifiedByUser: boolean;
}
