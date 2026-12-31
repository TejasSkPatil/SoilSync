import { Injectable, computed, signal } from '@angular/core';
import {
  AnalysisResult,
  ExtractedSample,
  ExtractionResponseData,
  FarmDetails,
  SoilParameter,
  SoilReport,
} from '../models';
import { NormalizedFarmingContext } from '../features/questionnaire/models/questionnaire-api.model';
import { UnifiedRecommendationResult } from '../features/recommendations/services/recommendation-api.service';
import {
  SOIL_PARAMETER_DEFINITIONS,
  createEmptySoilParameters,
} from '../core/config/soil-parameters.config';
import {
  DEMO_ANALYSIS_RESULT,
  DEMO_FARM_DETAILS,
  createDemoSoilParameters,
} from '../demo-data/soil-demo.fixtures';

export function createEmptyFarmDetails(): FarmDetails {
  return {
    crop: null,
    area: null,
    areaUnit: 'acres',
    location: { state: '', district: '', village: '' },
    season: '',
    soilTexture: '',
    soilClassification: '',
    irrigationMethod: '',
    previousCrop: '',
    fertilizerHistory: { applied: 'not_sure' },
    organicManure: { applied: 'not_sure' },
    waterAvailability: '',
    farmingProblems: [],
    expectedYield: null,
    expectedYieldUnit: 'quintals/acre',
    expectedYieldNotSure: false,
  };
}

@Injectable({
  providedIn: 'root',
})
export class AnalysisStateService {
  readonly selectedFile = signal<File | null>(null);
  readonly filePreviewUrl = signal<string | null>(null);
  readonly reportSource = signal<'upload' | 'manual' | 'demo' | null>(null);
  readonly consentConfirmed = signal<boolean>(false);
  readonly extractionResult = signal<ExtractionResponseData | null>(null);
  readonly selectedSampleIndex = signal<number>(1);
  readonly soilParameters = signal<SoilParameter[]>(createEmptySoilParameters());
  readonly verifiedByUser = signal<boolean>(false);
  readonly farmDetails = signal<FarmDetails>(createEmptyFarmDetails());
  readonly currentQuestionStep = signal<number>(0);
  readonly analysisResult = signal<AnalysisResult | null>(null);
  readonly pendingField = signal<NormalizedFarmingContext | null>(null);
  readonly unifiedRecommendation = signal<UnifiedRecommendationResult | null>(null);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isDemoActive = signal<boolean>(false);

  readonly hasSoilInput = computed(() => {
    return (
      this.selectedFile() !== null ||
      this.extractionResult() !== null ||
      this.soilParameters().some((p) => p.measurement.value !== null)
    );
  });

  readonly hasVerifiedSoil = computed(() => this.verifiedByUser() && this.hasSoilInput());

  readonly hasFarmDetails = computed(() => {
    const farm = this.farmDetails();
    return Boolean(farm.crop && farm.area && farm.area > 0 && farm.location.state && farm.location.district);
  });

  readonly availableSamples = computed<ExtractedSample[]>(() => {
    return this.extractionResult()?.samples ?? [];
  });

  setUploadedFile(file: File, previewUrl: string | null): void {
    this.clearUploadedFile();
    this.selectedFile.set(file);
    this.filePreviewUrl.set(previewUrl);
    this.reportSource.set('upload');
    this.verifiedByUser.set(false);
    this.isDemoActive.set(false);
    this.invalidateResults();
  }

  clearUploadedFile(): void {
    const currentUrl = this.filePreviewUrl();
    if (currentUrl && currentUrl.startsWith('blob:')) {
      URL.revokeObjectURL(currentUrl);
    }
    this.selectedFile.set(null);
    this.filePreviewUrl.set(null);
  }

  setExtractionResult(data: ExtractionResponseData): void {
    this.extractionResult.set(data);
    this.reportSource.set('upload');
    this.verifiedByUser.set(false);
    this.isDemoActive.set(false);
    const firstSample = data.samples?.[0];
    if (firstSample) {
      this.applySampleToParameters(firstSample.sampleIndex);
    }
    this.invalidateResults();
  }

  applySampleToParameters(sampleIndex: number): void {
    const extraction = this.extractionResult();
    const sample = extraction?.samples.find((s) => s.sampleIndex === sampleIndex);
    if (!sample) return;

    this.selectedSampleIndex.set(sampleIndex);
    const baseParams = createEmptySoilParameters();

    const merged = baseParams.map((base) => {
      const extracted = sample.parameters.find((p) => p.key === base.key);
      if (!extracted) {
        return {
          ...base,
          status: 'missing' as const,
        };
      }

      const def = SOIL_PARAMETER_DEFINITIONS.find((d) => d.key === base.key);
      const numericVal =
        typeof extracted.value === 'number'
          ? extracted.value
          : extracted.value !== null && !Number.isNaN(Number(extracted.value))
            ? Number(extracted.value)
            : null;
      const unit = extracted.unit || def?.defaultUnit || base.measurement.unit;
      const allowedUnits = unit && !base.allowedUnits.includes(unit)
        ? [...base.allowedUnits, unit]
        : base.allowedUnits;

      return {
        ...base,
        originalLabel: extracted.originalLabel ?? null,
        rawValue: extracted.rawValue ?? null,
        basis: extracted.basis ?? null,
        measurementType: extracted.measurementType ?? null,
        qualifier: extracted.qualifier ?? null,
        laboratoryStatus: extracted.laboratoryStatus ?? null,
        sourcePage: extracted.sourcePage ?? null,
        source: extracted.source,
        warnings: extracted.warnings ?? [],
        allowedUnits,
        measurement: {
          value: numericVal,
          unit,
          originalValue: numericVal,
          originalUnit: extracted.originalUnit ?? unit,
        },
        status: extracted.verificationStatus,
      };
    });

    this.soilParameters.set(merged);
    this.verifiedByUser.set(false);
    this.invalidateResults();
  }

  setManualSoilParameters(params: SoilParameter[]): void {
    this.extractionResult.set(null);
    this.soilParameters.set(params);
    this.reportSource.set('manual');
    this.verifiedByUser.set(false);
    this.isDemoActive.set(false);
    this.invalidateResults();
  }

  updateVerifiedParameters(params: SoilParameter[], verified: boolean): void {
    this.soilParameters.set(params);
    this.verifiedByUser.set(verified);
    this.invalidateResults();
  }

  updateFarmDetails(details: Partial<FarmDetails>): void {
    this.farmDetails.update((current) => ({ ...current, ...details }));
    this.invalidateResults();
  }

  loadSampleReportForVerification(): void {
    this.clearUploadedFile();
    this.extractionResult.set(null);
    this.soilParameters.set(createDemoSoilParameters());
    this.reportSource.set('demo');
    this.verifiedByUser.set(false);
    this.isDemoActive.set(true);
    this.invalidateResults();
  }

  loadSampleAnalysisResult(): void {
    this.invalidateResults();
    this.soilParameters.set(createDemoSoilParameters());
    this.farmDetails.set({ ...DEMO_FARM_DETAILS });
    this.verifiedByUser.set(true);
    this.reportSource.set('demo');
    this.isDemoActive.set(true);
    this.analysisResult.set({ ...DEMO_ANALYSIS_RESULT });
  }

  setAnalysisResult(result: AnalysisResult): void {
    this.analysisResult.set(result);
  }

  setUnifiedRecommendation(result: UnifiedRecommendationResult): void {
    this.pendingField.set(null);
    this.unifiedRecommendation.set(result);
    this.isDemoActive.set(false);
  }

  invalidateResults(): void {
    this.pendingField.set(null);
    this.analysisResult.set(null);
    this.unifiedRecommendation.set(null);
  }

  getSoilReportSnapshot(): SoilReport {
    const file = this.selectedFile();
    return {
      fileName: file?.name,
      fileSizeBytes: file?.size,
      fileType: file?.type,
      previewUrl: this.filePreviewUrl() ?? undefined,
      source: this.reportSource() ?? 'manual',
      parameters: this.soilParameters(),
      verifiedByUser: this.verifiedByUser(),
    };
  }

  resetAll(): void {
    this.invalidateResults();
    this.clearUploadedFile();
    this.reportSource.set(null);
    this.consentConfirmed.set(false);
    this.extractionResult.set(null);
    this.selectedSampleIndex.set(1);
    this.soilParameters.set(createEmptySoilParameters());
    this.verifiedByUser.set(false);
    this.farmDetails.set(createEmptyFarmDetails());
    this.currentQuestionStep.set(0);
    this.analysisResult.set(null);
    this.loading.set(false);
    this.errorMessage.set(null);
    this.isDemoActive.set(false);
  }
}
