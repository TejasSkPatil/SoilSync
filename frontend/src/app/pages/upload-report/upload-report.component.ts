import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { SoilReportService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { IconComponent, ProgressStepperComponent } from '../../shared';

@Component({
  selector: 'app-upload-report',
  standalone: true,
  imports: [RouterLink, ProgressStepperComponent, IconComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="1" />

      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
              Upload Your Soil Report
            </h1>
            <p class="mt-1.5 text-sm text-[#64748B] sm:text-base">
              Select your Soil Health Card or laboratory test report (PDF, JPG, JPEG, or PNG up to {{ maxSizeMb }} MB).
            </p>
          </div>
          @if (demoEnabled) {
            <button
              type="button"
              (click)="useSampleReport()"
              class="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[#92400E]/30 bg-amber-50 px-4 py-2 text-xs font-semibold text-[#92400E] hover:bg-amber-100"
            >
              Try Sample Report (Demo)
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
            Drag and drop your soil report here
          </p>
          <p class="mt-1 text-xs text-[#64748B]">
            Supported formats: PDF, JPG, JPEG, PNG &bull; Max size: {{ maxSizeMb }} MB
          </p>

          <button
            type="button"
            (click)="fileInput.click()"
            class="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Browse Files
          </button>
        </div>

        <!-- Validation Error -->
        @if (validationError()) {
          <div
            role="alert"
            class="mt-4 flex items-center gap-2.5 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
            <span>{{ validationError() }}</span>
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
                  <p class="text-xs text-[#64748B]">{{ formatFileSize(file.size) }} &bull; Ready for parameter review</p>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="fileInput.click()"
                  class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
                >
                  Replace File
                </button>
                <button
                  type="button"
                  (click)="removeFile()"
                  class="min-h-[40px] rounded-xl border border-[#DC2626]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                >
                  Remove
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

        <!-- Privacy & Phase 4 Notice -->
        <div class="mt-6 rounded-xl border border-[#2563EB]/20 bg-blue-50/70 p-4 text-xs leading-relaxed text-[#17251B]">
          <strong class="font-semibold text-[#2563EB]">Privacy &amp; Extraction Note:</strong>
          Future automated AI extraction (Phase 4) may process uploaded reports through Google Gemini via our secure backend. In Phase 3, your selected file stays in browser memory so you can preview it while verifying or entering values.
        </div>

        <!-- Actions -->
        <div class="mt-8 flex flex-col-reverse items-stretch justify-between gap-4 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
          <a
            routerLink="/manual-entry"
            class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#166534] hover:bg-[#F0FDF4]"
          >
            Don't have a report? Enter soil values manually.
          </a>

          <button
            type="button"
            (click)="continueToVerification()"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Continue to Verification
            <app-icon name="chevron-right" sizeClass="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  `,
})
export class UploadReportComponent {
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly analysisState = inject(AnalysisStateService);
  private readonly soilReportService = inject(SoilReportService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly maxSizeMb = environment.maxUploadSizeMb;
  readonly demoEnabled = environment.demoMode;
  readonly isDragging = signal(false);
  readonly validationError = signal<string | null>(null);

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
  }

  continueToVerification(): void {
    if (!this.analysisState.selectedFile()) {
      this.validationError.set('Please select a soil report file or choose manual entry.');
      return;
    }
    this.router.navigate(['/verify']);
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
