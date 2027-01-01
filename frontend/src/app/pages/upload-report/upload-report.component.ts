import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SoilReportService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { IconComponent, ProgressStepperComponent } from '../../shared';

@Component({
  selector: 'app-upload-report',
  standalone: true,
  imports: [LocalizePipe, FormsModule, RouterLink, ProgressStepperComponent, IconComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="1" />

      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
              {{ 'Upload Your Soil Report' | localize }}
            </h1>
            <p class="mt-1.5 text-sm text-[#64748B] sm:text-base">
              {{ 'Upload your soil testing report and let SoilSync extract your soil measurements for review.' | localize }}
            </p>
          </div>
          @if (demoEnabled) {
            <button
              type="button"
              [disabled]="extracting()"
              (click)="useSampleReport()"
              class="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[#92400E]/30 bg-amber-50 px-4 py-2 text-xs font-semibold text-[#92400E] hover:bg-amber-100 disabled:opacity-60"
            >
              {{ 'Try Sample Report (Demo)' | localize }}
            </button>
          }
        </div>

        <!-- Drag & Drop Zone -->
        <div
          class="mt-6 rounded-2xl border-2 border-dashed p-8 text-center transition-colors"
          [class]="
            isDragging()
              ? 'border-[#166534] bg-[#F0FDF4]'
              : validationError()
                ? 'border-[#DC2626] bg-red-50/40'
                : 'border-[#E2E8E0] bg-[#F8FAF5] hover:border-[#166534]/50'
          "
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave($event)"
          (drop)="onDrop($event)"
        >
          <input
            #fileInput
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            class="hidden"
            (change)="onFileSelected($event)"
          />

          <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#166534]">
            <app-icon name="upload" sizeClass="h-7 w-7" />
          </span>

          <p class="mt-4 font-display text-base font-semibold text-[#17251B]">
            {{ 'Drag and drop your soil report here' | localize }}
          </p>
          <p class="mt-1 text-xs text-[#64748B]">
            {{ 'Supported formats: PDF, JPG, JPEG, PNG • Max size:' | localize }} {{ maxSizeMb | localize }} MB
          </p>

          <button
            type="button"
            [disabled]="extracting()"
            (click)="fileInput.click()"
            class="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
          >
            {{ 'Browse Files' | localize }}
          </button>
        </div>

        <!-- Validation / Extraction Error -->
        @if (validationError()) {
          <div
            role="alert"
            class="mt-4 rounded-xl border border-[#DC2626]/30 bg-red-50 p-4 text-sm text-[#DC2626]"
          >
            <div class="flex items-start gap-2.5">
              <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0 mt-0.5" />
              <div class="flex-1">
                <p class="font-semibold">{{ validationError() | localize }}</p>
                @if (extractionFailed()) {
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      (click)="extractSoilValues()"
                      class="min-h-[40px] rounded-xl bg-[#DC2626] px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      {{ 'Retry Extraction' | localize }}
                    </button>
                    <a
                      routerLink="/manual-entry"
                      class="inline-flex min-h-[40px] items-center rounded-xl border border-[#166534]/30 bg-white px-4 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#F0FDF4]"
                    >
                      {{ 'Enter Values Manually' | localize }}
                    </a>
                  </div>
                }
              </div>
            </div>
          </div>
        }

        <!-- Selected File Preview -->
        @if (analysisState.selectedFile(); as file) {
          <div class="mt-6 rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 sm:p-5">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3.5 min-w-0">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                  <app-icon name="file-text" sizeClass="h-5 w-5" />
                </span>
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-[#17251B]">{{ file.name }}</p>
                  <p class="text-xs text-[#64748B]">
                    {{ formatFileSize(file.size) }} &bull; {{ (file.type || 'Document') | localize }}
                  </p>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  [disabled]="extracting()"
                  (click)="fileInput.click()"
                  class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-60"
                >
                  {{ 'Replace File' | localize }}
                </button>
                <button
                  type="button"
                  [disabled]="extracting()"
                  (click)="removeFile()"
                  class="min-h-[40px] rounded-xl border border-[#DC2626]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 disabled:opacity-60"
                >
                  {{ 'Remove' | localize }}
                </button>
              </div>
            </div>

            @if (isImageFile(file) && analysisState.filePreviewUrl()) {
              <div class="mt-4 overflow-hidden rounded-xl border border-[#E2E8E0] bg-white">
                <img
                  [src]="analysisState.filePreviewUrl()"
                  [alt]="'Preview of ' + file.name"
                  class="max-h-72 w-full object-contain"
                />
              </div>
            }
          </div>
        }

        <!-- User Consent & Privacy Notice -->
        <div class="mt-6 rounded-2xl border border-[#2563EB]/25 bg-blue-50/70 p-4 sm:p-5">
          <p class="text-xs leading-relaxed text-[#17251B] sm:text-sm">
            @if (provider()) {
              {{ 'An external service will extract measurements from your soil report.' | localize }}
            } @else if (provider() === null) {
              {{ 'Report processing is unavailable. Reload to retry or enter measurements manually.' | localize }}
            } @else {
              {{ 'Checking the report processor…' | localize }}
            }
            {{ 'Please remove personal information that is not required for analysis.' | localize }}
          </p>

          <button
            type="button"
            (click)="showPrivacyDetails.set(!showPrivacyDetails())"
            class="mt-2 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {{ (showPrivacyDetails() ? 'Hide privacy details' : 'How your document is handled') | localize }}
          </button>

          @if (showPrivacyDetails() && provider()) {
            <p class="mt-2 text-xs leading-relaxed text-[#64748B]">
              @if (provider()?.name === 'nvidia') {
                {{ 'SoilSync reads the uploaded document in memory, removes unnecessary personal details, and sends structured report text to NVIDIA for measurement extraction. Saving an analysis is a separate step.' | localize }}
              } @else {
                {{ 'SoilSync sends the selected document to Google for measurement extraction. SoilSync processes the upload in memory. Saving an analysis is a separate step.' | localize }}
              }
            </p>
          }

          <label class="mt-3 flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              [ngModel]="analysisState.consentConfirmed()"
              (ngModelChange)="analysisState.consentConfirmed.set($event)"
              [disabled]="extracting() || !provider()"
              class="mt-0.5 h-4 w-4 rounded border-[#166534] text-[#166534] focus:ring-[#166534]"
            />
            <span class="text-xs font-semibold text-[#17251B] sm:text-sm">
              {{ 'I agree to share this soil report with an external service for extraction.' | localize }}
            </span>
          </label>
        </div>

        <!-- Processing State -->
        @if (extracting()) {
          <div
            role="status"
            aria-live="polite"
            class="mt-6 rounded-2xl border border-[#166534]/25 bg-[#F0FDF4] p-5"
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3">
                <span class="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#166534] border-t-transparent"></span>
                <div>
                  <p class="font-display text-sm font-bold text-[#166534]">
                    {{ processingStageLabel() | localize }}
                  </p>
                  <p class="text-xs text-[#64748B]">
                    {{ 'Your report is being processed. You will be able to review and correct the extracted values.' | localize }}
                  </p>
                </div>
              </div>

              <button
                type="button"
                (click)="cancelExtraction()"
                class="min-h-[40px] shrink-0 rounded-xl border border-[#DC2626]/30 bg-white px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
              >
                {{ 'Cancel' | localize }}
              </button>
            </div>
          </div>
        }

        <!-- Actions -->
        <div class="mt-8 flex flex-col-reverse items-stretch justify-between gap-4 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
          <a
            routerLink="/manual-entry"
            class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#166534] hover:bg-[#F0FDF4]"
          >
            {{ 'Enter Values Manually' | localize }}
          </a>

          <button
            type="button"
            [disabled]="extracting()"
            (click)="extractSoilValues()"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
          >
            {{ (extracting() ? 'Extracting...' : 'Extract Soil Values') | localize }}
            <app-icon name="chevron-right" sizeClass="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  `,
})
export class UploadReportComponent implements OnDestroy {
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly analysisState = inject(AnalysisStateService);
  private readonly soilReportService = inject(SoilReportService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly provider = toSignal(this.soilReportService.getExtractionProvider());
  readonly maxSizeMb = environment.maxUploadSizeMb;
  readonly demoEnabled = environment.demoMode;
  readonly isDragging = signal(false);
  readonly validationError = signal<string | null>(null);
  readonly extractionFailed = signal(false);
  readonly extracting = signal(false);
  readonly showPrivacyDetails = signal(false);
  readonly processingStageLabel = signal('Preparing your report');

  private activeExtractionSub: Subscription | null = null;

  ngOnDestroy(): void {
    this.analysisState.consentConfirmed.set(false);
    this.activeExtractionSub?.unsubscribe();
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file) {
      this.handleFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file) {
      this.handleFile(file);
    }
    input.value = '';
  }

  private handleFile(file: File): void {
    this.extractionFailed.set(false);
    const error = this.soilReportService.validateReportFile(file, this.maxSizeMb);
    if (error) {
      this.validationError.set(error);
      return;
    }

    this.validationError.set(null);
    this.soilReportService.createBlobPreviewUrl(file).subscribe((url) => {
      this.analysisState.setUploadedFile(file, url);
    });
  }

  removeFile(): void {
    this.analysisState.clearUploadedFile();
    this.validationError.set(null);
    this.extractionFailed.set(false);
  }

  extractSoilValues(): void {
    if (this.extracting()) return;

    const file = this.analysisState.selectedFile();
    if (!file) {
      this.extractionFailed.set(false);
      this.validationError.set('Please select a soil report file or enter values manually.');
      return;
    }

    const processor = this.provider();
    if (!processor || !this.analysisState.consentConfirmed()) {
      this.extractionFailed.set(false);
      this.validationError.set(
        'Please confirm permission to share your report with the external service.',
      );
      return;
    }

    this.validationError.set(null);
    this.extractionFailed.set(false);
    this.extracting.set(true);
    this.processingStageLabel.set('Preparing your report');

    this.activeExtractionSub = this.soilReportService
      .extractReport(file, true, processor.name)
      .subscribe((event) => {
        if (event.stage === 'uploading') {
          this.processingStageLabel.set(
            event.uploadPercent !== undefined
              ? `Uploading document (${event.uploadPercent}%)`
              : 'Uploading document',
          );
          return;
        }

        if (event.stage === 'processing') {
          this.processingStageLabel.set('Analyzing your soil report…');
          return;
        }

        if (event.stage === 'done') {
          this.extracting.set(false);
          const res = event.response;
          if (res?.success && res.data) {
            this.processingStageLabel.set('Preparing your review');
            this.analysisState.setExtractionResult(res.data);
            this.toast.show('Soil measurements extracted for your review.', 'success');
            this.router.navigate(['/verify']);
          } else {
            this.extractionFailed.set(true);
            this.validationError.set(
              res?.error?.message ||
                'Report reading is temporarily unavailable. You can still enter your soil values manually.',
            );
          }
        }
      });
  }

  cancelExtraction(): void {
    this.activeExtractionSub?.unsubscribe();
    this.activeExtractionSub = null;
    this.extracting.set(false);
    this.toast.show('Extraction cancelled.', 'info');
  }

  useSampleReport(): void {
    this.analysisState.loadSampleReportForVerification();
    this.toast.show('Loaded illustrative sample soil report (Demo Mode).', 'info');
    this.router.navigate(['/verify']);
  }

  isImageFile(file: File): boolean {
    return file.type.startsWith('image/') || /\.(jpg|jpeg|png)$/i.test(file.name);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}
