export type SoilUnit =
  | 'kg/ha'
  | 'kg/acre'
  | 'ppm'
  | 'mg/kg'
  | '%'
  | 'dS/m'
  | 'pH';

export type ParameterVerificationStatus =
  | 'entered_manually'
  | 'extracted'
  | 'needs_review'
  | 'missing'
  | 'verified';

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
  unit: SoilUnit;
  originalValue?: number | null;
  originalUnit?: SoilUnit;
}

export interface SoilParameter {
  key: string;
  label: string;
  symbol?: string;
  category: ParameterCategory;
  measurement: SoilMeasurement;
  status: ParameterVerificationStatus;
  confidence?: number;
  allowedUnits: readonly SoilUnit[];
  helperText: string;
  required?: boolean;
  min?: number;
  max?: number;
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
