export type SoilUnit =
  | 'kg/ha'
  | 'kg/acre'
  | 'g/kg'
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
  'pending' | 'processing' | 'extracted' | 'partial' | 'needs_review' | 'unsupported' | 'failed';

export type NutrientRating =
  'low' | 'moderate' | 'adequate' | 'high' | 'needs_review' | 'not_available';

export type ParameterCategory =
  | 'primary'
  | 'property'
  | 'secondary'
  | 'micronutrient'
  | 'secondary_micro'
  | 'additional';

export interface AdditionalParameterItem {
  id: string;
  originalLabel: string;
  value: number | string | null;
  unit: string | null;
  sourcePage?: number | null;
  source: 'extracted' | 'manual';
  excluded?: boolean;
  warnings?: string[];
  evidence?: readonly SourceEvidence[];
}

export interface SoilMeasurement {
  value: number | null;
  unit: SoilUnit | string | null;
  originalValueText?: string | null;
  basis?: string | null;
  fraction?: string | null;
  qualifier?: string | null;
  originalValue?: number | null;
  originalUnit?: SoilUnit | string | null;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface SourceEvidence {
  evidenceId: string;
  cellId?: string | null;
  role?: 'name' | 'value' | 'unit' | 'sample' | 'basis' | 'qualifier';
  pageNumber: number;
  originalText?: string | null;
  boundingBox?: BoundingBox | null;
  coordinateSystem: 'normalized';
  origin: 'top-left';
  rotation?: number | null;
  ocrConfidence?: number | null;
}

export interface ExtractionMetadata {
  provider: string;
  durationMs: number;
  pageCount: number | null;
  fileMimeType: string;
  model?: string;
  promptVersion?: string;
  schemaVersion?: string;
}

interface ReadingContext {
  key: string;
  readingId?: string;
  sampleId?: string;
  originalLabel?: string | null;
  rawValue?: string | null;
  basis?: string | null;
  originalBasis?: string | null;
  fraction?: string | null;
  measurementType?: string | null;
  qualifier?: string | null;
  laboratoryStatus?: string | null;
  sourcePage?: number | null;
  evidence?: readonly SourceEvidence[];
  confidence?: number | null;
  mappingConfidence?: number | null;
  source?: 'provider_extracted' | 'gemini' | 'manual' | 'user_corrected' | 'demo';
}

export interface SoilParameter extends ReadingContext {
  label: string;
  symbol?: string;
  category: ParameterCategory;
  measurement: SoilMeasurement;
  status: ParameterVerificationStatus;
  warnings?: string[];
  allowedUnits: readonly string[];
  helperText: string;
  required?: boolean;
  min?: number;
  max?: number;
}

export interface ExtractedSampleParameter extends ReadingContext {
  displayName: string;
  symbol?: string | null;
  value: number | string | null;
  unit: string | null;
  originalUnit?: string | null;
  measurement?: SoilMeasurement;
  verificationStatus: ParameterVerificationStatus;
  warnings: string[];
}

export interface ExtractedSample {
  sampleId?: string;
  additionalParameters?: ExtractedSampleParameter[];
  sampleIndex: number;
  sampleLabel?: string | null;
  parameters: ExtractedSampleParameter[];
  missingParameters: string[];
  warnings: string[];
}

export interface ExtractionResponseData {
  schemaVersion?: string;
  processing?: ExtractionMetadata;
  warnings?: string[];
  documentType: string;
  language?: string | null;
  extractionStatus: ExtractionStatus;
  reportMetadata: {
    sampleDate?: string | null;
    reportDate?: string | null;
    reportNumber?: string | null;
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
