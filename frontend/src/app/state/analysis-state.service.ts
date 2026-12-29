import { Injectable, computed, signal } from '@angular/core';
import {
  AnalysisResult,
  FarmDetails,
  SoilParameter,
  SoilReport,
} from '../models';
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
  readonly soilParameters = signal<SoilParameter[]>(createEmptySoilParameters());
  readonly verifiedByUser = signal<boolean>(false);
  readonly farmDetails = signal<FarmDetails>(createEmptyFarmDetails());
  readonly currentQuestionStep = signal<number>(0);
  readonly analysisResult = signal<AnalysisResult | null>(null);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isDemoActive = signal<boolean>(false);

  readonly hasSoilInput = computed(() => {
    return (
      this.selectedFile() !== null ||
      this.soilParameters().some((p) => p.measurement.value !== null)
    );
  });

  readonly hasVerifiedSoil = computed(() => this.verifiedByUser() && this.hasSoilInput());

  readonly hasFarmDetails = computed(() => {
    const farm = this.farmDetails();
    return Boolean(farm.crop && farm.area && farm.area > 0 && farm.location.state && farm.location.district);
  });

  setUploadedFile(file: File, previewUrl: string | null): void {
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

  setManualSoilParameters(params: SoilParameter[]): void {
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
    this.soilParameters.set(createDemoSoilParameters());
    this.reportSource.set('demo');
    this.verifiedByUser.set(false);
    this.isDemoActive.set(true);
    this.invalidateResults();
  }

  loadSampleAnalysisResult(): void {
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

  invalidateResults(): void {
    this.analysisResult.set(null);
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
    this.clearUploadedFile();
    this.reportSource.set(null);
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
