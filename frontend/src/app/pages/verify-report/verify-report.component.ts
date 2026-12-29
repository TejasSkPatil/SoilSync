import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SoilParameter, SoilUnit } from '../../models';
import { SoilReportService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import {
  DemoBannerComponent,
  IconComponent,
  ProgressStepperComponent,
  SoilParameterFieldComponent,
} from '../../shared';

type ParamFilter = 'all' | 'needs_review' | 'missing' | 'verified';

@Component({
  selector: 'app-verify-report',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    ProgressStepperComponent,
    DemoBannerComponent,
    SoilParameterFieldComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="2" />

      @if (analysisState.isDemoActive()) {
        <app-demo-banner
          message="You are reviewing an illustrative sample soil report. You can edit values or proceed to see how the workflow operates."
        />
      }

      <div class="grid gap-6 lg:grid-cols-12">
        <!-- Uploaded Report Preview (Left on Desktop, Collapsible on Mobile) -->
        @if (analysisState.selectedFile(); as file) {
          <aside class="lg:col-span-5">
            <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm lg:sticky lg:top-24">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-display text-base font-bold text-[#17251B]">
                  Original Report Preview
                </h2>
                <button
                  type="button"
                  (click)="previewCollapsed.set(!previewCollapsed())"
                  class="text-xs font-semibold text-[#166534] lg:hidden"
                >
                  {{ previewCollapsed() ? 'Show' : 'Hide' }}
                </button>
              </div>
              <p class="mt-1 truncate text-xs text-[#64748B]">{{ file.name }}</p>

              @if (!previewCollapsed()) {
                @if (isImageFile(file) && analysisState.filePreviewUrl()) {
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      (click)="zoomOut()"
                      class="rounded-lg border border-[#E2E8E0] px-2.5 py-1 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
                    >
                      Zoom -
                    </button>
                    <button
                      type="button"
                      (click)="zoomIn()"
                      class="rounded-lg border border-[#E2E8E0] px-2.5 py-1 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
                    >
                      Zoom +
                    </button>
                    <button
                      type="button"
                      (click)="rotatePreview()"
                      class="rounded-lg border border-[#E2E8E0] px-2.5 py-1 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
                    >
                      Rotate 90&deg;
                    </button>
                  </div>
                  <div class="mt-3 overflow-auto rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-2 max-h-[28rem]">
                    <img
                      [src]="analysisState.filePreviewUrl()"
                      [alt]="'Uploaded soil report ' + file.name"
                      class="mx-auto transition-transform duration-200"
                      [style.transform]="'scale(' + zoomScale() + ') rotate(' + rotationDeg() + 'deg)'"
                    />
                  </div>
                } @else {
                  <div class="mt-4 flex flex-col items-center justify-center rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-8 text-center">
                    <app-icon name="file-text" sizeClass="h-10 w-10 text-[#166534]" />
                    <p class="mt-2 text-sm font-semibold text-[#17251B]">{{ file.name }}</p>
                    <p class="mt-1 text-xs text-[#64748B]">
                      PDF document uploaded. Review all extracted values and units on the right against your PDF.
                    </p>
                  </div>
                }
              }
            </div>
          </aside>
        }

        <!-- Extraction Summary & Editable Soil Parameters -->
        <div [class]="analysisState.selectedFile() ? 'lg:col-span-7' : 'lg:col-span-12'">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
            <h1 class="font-display text-2xl font-bold text-[#17251B]">
              Verify Soil Parameters
            </h1>
            <p class="mt-1.5 text-sm text-[#64748B]">
              Review each reading and measurement unit carefully. You can edit any value or restore the original extracted value.
            </p>

            <!-- Extraction Summary -->
            <div class="mt-5 grid grid-cols-3 gap-3 rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 text-center">
              <div>
                <p class="font-display text-xl font-bold text-[#166534]">{{ detectedCount() }}</p>
                <p class="text-xs text-[#64748B]">Parameters Detected</p>
              </div>
              <div>
                <p class="font-display text-xl font-bold text-[#D97706]">{{ needsReviewCount() }}</p>
                <p class="text-xs text-[#64748B]">Need Review</p>
              </div>
              <div>
                <p class="font-display text-xl font-bold text-[#64748B]">{{ missingCount() }}</p>
                <p class="text-xs text-[#64748B]">Missing</p>
              </div>
            </div>

            <!-- Multiple Sample Selector -->
            @if (analysisState.availableSamples().length > 1) {
              <div class="mt-5 rounded-xl border border-[#D97706]/30 bg-amber-50/70 p-4">
                <p class="text-xs font-bold uppercase tracking-wide text-[#92400E]">
                  Multiple Soil Samples Detected ({{ analysisState.availableSamples().length }})
                </p>
                <p class="mt-0.5 text-xs text-[#17251B]">
                  Your report contains multiple soil samples. Select the sample you want to analyze:
                </p>
                <div class="mt-3 flex flex-wrap gap-2">
                  @for (sample of analysisState.availableSamples(); track sample.sampleIndex) {
                    <button
                      type="button"
                      (click)="selectSample(sample.sampleIndex)"
                      class="min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                      [class]="
                        analysisState.selectedSampleIndex() === sample.sampleIndex
                          ? 'border-[#166534] bg-[#166534] text-white'
                          : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]'
                      "
                    >
                      {{ sample.sampleLabel || ('Sample ' + sample.sampleIndex) }}
                    </button>
                  }
                </div>
              </div>
            }

            <!-- Filter Tabs -->
            <div class="mt-5 flex flex-wrap gap-2">
              @for (tab of filterTabs; track tab.id) {
                <button
                  type="button"
                  (click)="activeFilter.set(tab.id)"
                  class="min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  [class]="
                    activeFilter() === tab.id
                      ? 'bg-[#166534] text-white'
                      : 'border border-[#E2E8E0] bg-white text-[#64748B] hover:bg-[#F0FDF4]'
                  "
                >
                  {{ tab.label }}
                </button>
              }
            </div>

            @if (validationError()) {
              <div
                role="alert"
                class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
              >
                <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
                <span>{{ validationError() }}</span>
              </div>
            }

            <!-- Reusable Soil Parameter Fields -->
            <div class="mt-5 space-y-3">
              @for (param of filteredParams(); track param.key) {
                <app-soil-parameter-field
                  [parameter]="param"
                  [showRestore]="hasChangedFromOriginal(param)"
                  [validationError]="getFieldValidationError(param)"
                  (valueChanged)="onValueChange(param.key, $event)"
                  (unitChanged)="onUnitChange(param.key, $event)"
                  (restoreRequested)="restoreOriginal(param.key)"
                />
              }
            </div>

            <!-- Confirmation Checkbox -->
            <div class="mt-6 rounded-xl border border-[#E2E8E0] bg-[#F0FDF4] p-4">
              <label class="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  [ngModel]="confirmedCheckbox()"
                  (ngModelChange)="confirmedCheckbox.set($event)"
                  class="mt-1 h-4 w-4 rounded border-[#166534] text-[#166534] focus:ring-[#166534]"
                />
                <span class="text-sm font-medium text-[#17251B]">
                  I have reviewed the soil measurements and their units against my original report.
                </span>
              </label>
            </div>

            <!-- Actions -->
            <div class="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
              <div class="flex flex-wrap gap-3">
                <a
                  routerLink="/upload"
                  class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
                >
                  Back to Upload
                </a>
                <a
                  routerLink="/manual-entry"
                  class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#166534] hover:bg-[#F0FDF4]"
                >
                  Enter Missing Values
                </a>
              </div>

              <button
                type="button"
                [disabled]="validating()"
                (click)="confirmAndContinue()"
                class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
              >
                {{ validating() ? 'Validating...' : 'Confirm and Continue' }}
                <app-icon name="chevron-right" sizeClass="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class VerifyReportComponent implements OnInit {
  readonly analysisState = inject(AnalysisStateService);
  private readonly soilReportService = inject(SoilReportService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly editableParams = signal<SoilParameter[]>([]);
  readonly confirmedCheckbox = signal(false);
  readonly previewCollapsed = signal(false);
  readonly validationError = signal<string | null>(null);
  readonly validating = signal(false);
  readonly activeFilter = signal<ParamFilter>('all');
  readonly zoomScale = signal(1);
  readonly rotationDeg = signal(0);

  readonly filterTabs: readonly { id: ParamFilter; label: string }[] = [
    { id: 'all', label: 'All Parameters' },
    { id: 'needs_review', label: 'Needs Review' },
    { id: 'missing', label: 'Missing' },
    { id: 'verified', label: 'Verified' },
  ];

  readonly detectedCount = computed(
    () => this.editableParams().filter((p) => p.measurement.value !== null).length
  );
  readonly needsReviewCount = computed(
    () =>
      this.editableParams().filter((p) =>
        ['needs_review', 'ambiguous', 'unreadable', 'invalid', 'unverified', 'extracted'].includes(p.status)
      ).length
  );
  readonly missingCount = computed(
    () => this.editableParams().filter((p) => p.measurement.value === null).length
  );

  readonly filteredParams = computed(() => {
    const filter = this.activeFilter();
    const list = this.editableParams();
    switch (filter) {
      case 'needs_review':
        return list.filter((p) =>
          ['needs_review', 'ambiguous', 'unreadable', 'invalid', 'unverified', 'extracted'].includes(p.status)
        );
      case 'missing':
        return list.filter((p) => p.measurement.value === null);
      case 'verified':
        return list.filter((p) => ['verified', 'corrected', 'entered_manually'].includes(p.status));
      default:
        return list;
    }
  });

  ngOnInit(): void {
    this.syncFromState();
  }

  private syncFromState(): void {
    const cloned = this.analysisState.soilParameters().map((p) => ({
      ...p,
      measurement: { ...p.measurement },
      warnings: p.warnings ? [...p.warnings] : [],
    }));
    this.editableParams.set(cloned);
    this.confirmedCheckbox.set(this.analysisState.verifiedByUser());
  }

  selectSample(sampleIndex: number): void {
    this.analysisState.applySampleToParameters(sampleIndex);
    this.syncFromState();
    this.toast.show(`Switched to Sample ${sampleIndex}.`, 'info');
  }

  zoomIn(): void {
    this.zoomScale.update((s) => Math.min(2.2, Number((s + 0.2).toFixed(1))));
  }

  zoomOut(): void {
    this.zoomScale.update((s) => Math.max(0.6, Number((s - 0.2).toFixed(1))));
  }

  rotatePreview(): void {
    this.rotationDeg.update((deg) => (deg + 90) % 360);
  }

  onValueChange(key: string, rawValue: number | string | null): void {
    this.editableParams.update((list) =>
      list.map((item) => {
        if (item.key !== key) return item;
        const hasVal = rawValue !== null && rawValue !== undefined && rawValue !== '';
        const val = hasVal ? Number(rawValue) : null;
        const changedFromOriginal =
          item.measurement.originalValue !== null &&
          item.measurement.originalValue !== undefined &&
          val !== item.measurement.originalValue;

        return {
          ...item,
          measurement: { ...item.measurement, value: val },
          source: changedFromOriginal ? 'user_corrected' : item.source,
          status: !hasVal ? 'missing' : changedFromOriginal ? 'corrected' : 'verified',
          warnings: [],
        };
      })
    );
  }

  onUnitChange(key: string, unit: string): void {
    this.editableParams.update((list) =>
      list.map((item) =>
        item.key === key
          ? {
              ...item,
              measurement: { ...item.measurement, unit: unit as SoilUnit },
              status: item.measurement.value !== null ? 'corrected' : 'missing',
            }
          : item
      )
    );
  }

  hasChangedFromOriginal(param: SoilParameter): boolean {
    return (
      param.measurement.value !== param.measurement.originalValue ||
      param.measurement.unit !== param.measurement.originalUnit
    );
  }

  restoreOriginal(key: string): void {
    this.editableParams.update((list) =>
      list.map((item) => {
        if (item.key !== key) return item;
        const origVal = item.measurement.originalValue ?? null;
        const origUnit = item.measurement.originalUnit ?? item.measurement.unit;
        return {
          ...item,
          measurement: {
            ...item.measurement,
            value: origVal,
            unit: origUnit,
          },
          status: origVal !== null ? 'extracted' : 'missing',
        };
      })
    );
  }

  getFieldValidationError(p: SoilParameter): string | null {
    const val = p.measurement.value;
    if (val === null) return null;
    if (Number.isNaN(val)) return 'Must be a valid number.';
    if (p.min !== undefined && val < p.min) return `Cannot be less than ${p.min}.`;
    if (p.max !== undefined && val > p.max) return `Cannot exceed ${p.max}.`;
    return null;
  }

  confirmAndContinue(): void {
    const params = this.editableParams();
    for (const p of params) {
      const err = this.getFieldValidationError(p);
      if (err) {
        this.validationError.set(`${p.label}: ${err}`);
        return;
      }
    }

    if (!params.some((p) => p.measurement.value !== null)) {
      this.validationError.set('Please enter at least one soil parameter before continuing.');
      return;
    }

    if (!this.confirmedCheckbox()) {
      this.validationError.set(
        'Please check the confirmation box: "I have reviewed the soil measurements and their units against my original report."'
      );
      return;
    }

    this.validationError.set(null);
    this.validating.set(true);

    const payload = this.soilReportService.toValidationPayload(params);
    this.soilReportService.validateReviewedParameters(payload).subscribe((res) => {
      this.validating.set(false);
      if (!res.success) {
        if (res.error?.code === 'BACKEND_UNAVAILABLE') {
          // Proceed with local client-side verified parameters if backend is offline
          const verifiedLocal: SoilParameter[] = params.map((p) => ({
            ...p,
            status: p.measurement.value !== null ? 'verified' : 'missing',
          }));
          this.analysisState.updateVerifiedParameters(verifiedLocal, true);
          this.toast.show('Verified locally (backend validation endpoint unreachable).', 'warning');
          this.router.navigate(['/questionnaire']);
          return;
        }
        this.validationError.set(
          res.error?.message || 'Please review highlighted measurement errors.'
        );
        return;
      }

      const verifiedParams: SoilParameter[] = params.map((p) => ({
        ...p,
        status:
          p.measurement.value === null
            ? 'missing'
            : p.source === 'user_corrected'
              ? 'corrected'
              : 'verified',
      }));
      this.analysisState.updateVerifiedParameters(verifiedParams, true);
      this.toast.show('Soil parameters verified.', 'success');
      this.router.navigate(['/questionnaire']);
    });
  }

  isImageFile(file: File): boolean {
    return file.type.startsWith('image/') || /\.(jpg|jpeg|png)$/i.test(file.name);
  }
}
