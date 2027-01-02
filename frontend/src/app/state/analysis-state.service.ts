import { Injectable, computed, signal } from '@angular/core';
import {
  AdditionalParameterItem,
  AnalysisResult,
  ExtractedSample,
  ExtractionResponseData,
  FarmDetails,
  SoilParameter,
  SoilReport,
} from '../models';
import { NormalizedFarmingContext } from '../features/questionnaire/models/questionnaire-api.model';
import { UnifiedRecommendationResult } from '../features/recommendations/services/recommendation-api.service';
import { createEmptySoilParameters } from '../core/config/soil-parameters.config';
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
  readonly originalReadings = computed(() => {
    const sample = this.extractionResult()?.samples.find(
      (s) => s.sampleIndex === this.selectedSampleIndex(),
    );
    const map = new Map<string, ExtractedSample['parameters'][number]>();
    for (const row of sample?.parameters ?? []) {
      if (row.readingId) map.set(row.readingId, row);
      if (row.key && !map.has(row.key)) map.set(row.key, row);
    }
    return map;
  });
  readonly soilParameters = signal<SoilParameter[]>(createEmptySoilParameters());
  readonly additionalParameters = signal<AdditionalParameterItem[]>([]);
  private readonly sampleDrafts = new Map<
    number,
    { parameters: SoilParameter[]; additionalParameters: AdditionalParameterItem[] }
  >();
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
    return Boolean(
      farm.crop && farm.area && farm.area > 0 && farm.location.state && farm.location.district,
    );
  });

  readonly availableSamples = computed<ExtractedSample[]>(() => {
    return this.extractionResult()?.samples ?? [];
  });

  setUploadedFile(file: File, previewUrl: string | null): void {
    this.clearUploadedFile();
    this.extractionResult.set(null);
    this.sampleDrafts.clear();
    this.soilParameters.set(createEmptySoilParameters());
    this.additionalParameters.set([]);
    this.selectedSampleIndex.set(1);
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
    this.sampleDrafts.clear();
    this.reportSource.set('upload');
    this.verifiedByUser.set(false);
    this.isDemoActive.set(false);
    const firstSample = data.samples?.[0];
    if (firstSample) {
      this.applySampleToParameters(firstSample.sampleIndex);
    } else {
      this.soilParameters.set([]);
      this.additionalParameters.set([]);
    }
    this.invalidateResults();
  }

  saveSampleDraft(
    sampleIndex: number,
    parameters: SoilParameter[],
    additionalParameters: AdditionalParameterItem[],
  ): void {
    this.sampleDrafts.set(sampleIndex, {
      parameters: parameters.map((p) => ({
        ...p,
        measurement: { ...p.measurement },
        warnings: p.warnings ? [...p.warnings] : [],
      })),
      additionalParameters: additionalParameters.map((a) => ({ ...a })),
    });
  }

  applySampleToParameters(sampleIndex: number): void {
    const extraction = this.extractionResult();
    const sample = extraction?.samples.find((s) => s.sampleIndex === sampleIndex);
    if (!sample) return;

    this.selectedSampleIndex.set(sampleIndex);
    const cachedDraft = this.sampleDrafts.get(sampleIndex);
    if (cachedDraft) {
      this.soilParameters.set(cachedDraft.parameters);
      this.additionalParameters.set(cachedDraft.additionalParameters);
      this.verifiedByUser.set(false);
      this.invalidateResults();
      return;
    }

    const readings = new Map<string, ExtractedSample['parameters'][number]>();
    for (const row of sample.parameters) {
      if (
        row.measurementType &&
        !['measured', 'available', 'total', 'exchangeable', 'measurement', 'result'].includes(
          row.measurementType,
        )
      )
        continue;
      if (!readings.has(row.key)) readings.set(row.key, row);
    }
    const merged = createEmptySoilParameters(new Set(readings.keys())).map(
      (base): SoilParameter => {
        const row = readings.get(base.key);
        if (!row)
          return {
            ...base,
            sampleId: sample.sampleId,
            measurement: { value: null, unit: null, originalValue: null, originalUnit: null },
          };
        const legacy =
          row.value === null || String(row.value).trim() === '' ? null : Number(row.value);
        const value = Number.isFinite(legacy) ? legacy : null;
        const measurement = row.measurement ?? {
          value,
          unit: row.unit,
          originalValue: value,
          originalUnit: row.originalUnit === undefined ? row.unit : row.originalUnit,
        };
        const units = new Set(base.allowedUnits);
        if (measurement.unit) units.add(measurement.unit);
        return {
          ...base,
          label: row.fraction === 'total' ? row.displayName : base.label,
          sampleId: sample.sampleId,
          readingId: row.readingId,
          originalLabel: row.originalLabel,
          rawValue: row.rawValue,
          basis: row.basis ?? measurement.basis,
          originalBasis: row.originalBasis,
          fraction: row.fraction ?? measurement.fraction,
          measurementType: row.measurementType,
          qualifier: row.qualifier ?? measurement.qualifier,
          laboratoryStatus: row.laboratoryStatus,
          sourcePage: row.sourcePage,
          evidence: row.evidence,
          confidence: row.confidence,
          mappingConfidence: row.mappingConfidence,
          source: row.source,
          warnings: row.warnings ?? [],
          allowedUnits: [...units],
          measurement: { ...measurement },
          status: row.verificationStatus,
        };
      },
    );

    const extraItems: AdditionalParameterItem[] = (sample.additionalParameters ?? [])
      .filter((row) => !row.measurementType || ['measured', 'measurement', 'result'].includes(row.measurementType))
      .map((row, idx) => ({
        id: row.readingId || `${sample.sampleId || 's' + sampleIndex}-extra-${idx + 1}`,
        originalLabel: row.originalLabel || row.displayName || row.key,
        value: row.value ?? row.measurement?.value ?? null,
        unit: row.unit ?? row.measurement?.unit ?? null,
        sourcePage: row.sourcePage ?? null,
        source: 'extracted',
        excluded: false,
        warnings: row.warnings ?? [],
        evidence: row.evidence ?? [],
      }));

    this.soilParameters.set(merged);
    this.additionalParameters.set(extraItems);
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
