import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ParameterVerificationStatus, SoilParameter, SoilUnit } from '../../models';
import { ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { DemoBannerComponent, IconComponent, ProgressStepperComponent } from '../../shared';

@Component({
  selector: 'app-verify-report',
  standalone: true,
  imports: [FormsModule, RouterLink, ProgressStepperComponent, DemoBannerComponent, IconComponent],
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
            <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between">
                <h2 class="font-display text-base font-bold text-[#17251B]">
                  Uploaded Report Preview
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
                <div class="mt-4">
                  @if (isImageFile(file) && analysisState.filePreviewUrl()) {
                    <img
                      [src]="analysisState.filePreviewUrl()"
                      [alt]="'Uploaded soil report ' + file.name"
                      class="max-h-96 w-full rounded-xl border border-[#E2E8E0] object-contain"
                    />
                  } @else {
                    <div class="flex flex-col items-center justify-center rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-8 text-center">
                      <app-icon name="file-text" sizeClass="h-10 w-10 text-[#166534]" />
                      <p class="mt-2 text-sm font-semibold text-[#17251B]">{{ file.name }}</p>
                      <p class="mt-1 text-xs text-[#64748B]">
                        PDF preview ready. Automated extraction is scheduled for Phase 4; please enter or verify values on the right.
                      </p>
                    </div>
                  }
                </div>
              }
            </div>
          </aside>
        }

        <!-- Editable Soil Parameters -->
        <div [class]="analysisState.selectedFile() ? 'lg:col-span-7' : 'lg:col-span-12'">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
            <h1 class="font-display text-2xl font-bold text-[#17251B]">
              Verify Soil Parameters
            </h1>
            <p class="mt-1.5 text-sm text-[#64748B]">
              Review each reading and measurement unit carefully. You can edit any value or restore the original value.
            </p>

            @if (validationError()) {
              <div
                role="alert"
                class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
              >
                <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
                <span>{{ validationError() }}</span>
              </div>
            }

            <div class="mt-6 space-y-3">
              @for (param of editableParams(); track param.key; let idx = $index) {
                <div
                  class="rounded-xl border p-4 transition-colors"
                  [class]="
                    param.status === 'needs_review'
                      ? 'border-[#D97706]/50 bg-amber-50/40'
                      : param.status === 'missing'
                        ? 'border-[#E2E8E0] bg-[#F8FAF5]/70'
                        : 'border-[#E2E8E0] bg-white'
                  "
                >
                  <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <label [for]="'verify-' + param.key" class="text-sm font-semibold text-[#17251B]">
                          {{ param.label }}
                        </label>
                        <span
                          class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          [class]="statusBadgeClasses(param.status)"
                        >
                          {{ statusLabel(param.status) }}
                        </span>
                        @if (param.confidence !== undefined) {
                          <span class="text-[11px] text-[#64748B]">
                            Confidence: {{ (param.confidence * 100).toFixed(0) }}%
                          </span>
                        }
                      </div>
                      <p class="mt-0.5 text-xs text-[#64748B]">{{ param.helperText }}</p>
                    </div>

                    <div class="flex items-center gap-2 shrink-0">
                      <input
                        [id]="'verify-' + param.key"
                        type="number"
                        step="any"
                        [ngModel]="param.measurement.value"
                        (ngModelChange)="onValueChange(idx, $event)"
                        placeholder="Missing"
                        class="min-h-[44px] w-28 rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                      />
                      <select
                        [ngModel]="param.measurement.unit"
                        (ngModelChange)="onUnitChange(idx, $event)"
                        [attr.aria-label]="param.label + ' unit'"
                        class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium text-[#17251B]"
                      >
                        @for (u of param.allowedUnits; track u) {
                          <option [value]="u">{{ u }}</option>
                        }
                      </select>
                      @if (hasChangedFromOriginal(param)) {
                        <button
                          type="button"
                          (click)="restoreOriginal(idx)"
                          class="min-h-[44px] rounded-xl border border-[#E2E8E0] px-2.5 text-xs font-medium text-[#64748B] hover:bg-gray-50"
                          title="Restore original value"
                        >
                          Restore
                        </button>
                      }
                    </div>
                  </div>
                </div>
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
                  I have reviewed the soil values and measurement units.
                </span>
              </label>
            </div>

            <!-- Actions -->
            <div class="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
              <div class="flex gap-3">
                <a
                  routerLink="/upload"
                  class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
                >
                  Back
                </a>
                <a
                  routerLink="/manual-entry"
                  class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#166534] hover:bg-[#F0FDF4]"
                >
                  Edit Values
                </a>
              </div>

              <button
                type="button"
                (click)="confirmAndContinue()"
                class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
              >
                Confirm and Continue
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
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly editableParams = signal<SoilParameter[]>([]);
  readonly confirmedCheckbox = signal(false);
  readonly previewCollapsed = signal(false);
  readonly validationError = signal<string | null>(null);

  ngOnInit(): void {
    const cloned = this.analysisState.soilParameters().map((p) => ({
      ...p,
      measurement: { ...p.measurement },
    }));
    this.editableParams.set(cloned);
    this.confirmedCheckbox.set(this.analysisState.verifiedByUser());
  }

  onValueChange(index: number, rawValue: number | string | null): void {
    this.editableParams.update((list) =>
      list.map((item, i) => {
        if (i !== index) return item;
        const hasVal = rawValue !== null && rawValue !== undefined && rawValue !== '';
        const val = hasVal ? Number(rawValue) : null;
        return {
          ...item,
          measurement: { ...item.measurement, value: val },
          status: hasVal ? 'verified' : 'missing',
        };
      })
    );
  }

  onUnitChange(index: number, unit: SoilUnit): void {
    this.editableParams.update((list) =>
      list.map((item, i) =>
        i === index
          ? { ...item, measurement: { ...item.measurement, unit } }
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

  restoreOriginal(index: number): void {
    this.editableParams.update((list) =>
      list.map((item, i) => {
        if (i !== index) return item;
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

  confirmAndContinue(): void {
    const params = this.editableParams();
    for (const p of params) {
      const val = p.measurement.value;
      if (val !== null) {
        if (Number.isNaN(val)) {
          this.validationError.set(`${p.label} must be a valid number.`);
          return;
        }
        if (p.min !== undefined && val < p.min) {
          this.validationError.set(`${p.label} cannot be less than ${p.min}.`);
          return;
        }
        if (p.max !== undefined && val > p.max) {
          this.validationError.set(`${p.label} cannot exceed ${p.max}.`);
          return;
        }
      }
    }

    if (!params.some((p) => p.measurement.value !== null)) {
      this.validationError.set('Please enter at least one soil parameter before continuing.');
      return;
    }

    if (!this.confirmedCheckbox()) {
      this.validationError.set('Please check the confirmation box to confirm your soil values and units.');
      return;
    }

    this.validationError.set(null);
    const verifiedParams: SoilParameter[] = params.map((p) => ({
      ...p,
      status: p.measurement.value !== null ? 'verified' : 'missing',
    }));
    this.analysisState.updateVerifiedParameters(verifiedParams, true);
    this.toast.show('Soil parameters verified.', 'success');
    this.router.navigate(['/questionnaire']);
  }

  statusLabel(status: ParameterVerificationStatus): string {
    switch (status) {
      case 'entered_manually':
        return 'Entered Manually';
      case 'extracted':
        return 'Extracted';
      case 'needs_review':
        return 'Needs Review';
      case 'verified':
        return 'Verified';
      default:
        return 'Missing';
    }
  }

  statusBadgeClasses(status: ParameterVerificationStatus): string {
    switch (status) {
      case 'verified':
        return 'bg-[#DCFCE7] text-[#166534]';
      case 'extracted':
        return 'bg-blue-100 text-[#2563EB]';
      case 'entered_manually':
        return 'bg-[#DCFCE7]/70 text-[#166534]';
      case 'needs_review':
        return 'bg-amber-100 text-[#92400E]';
      default:
        return 'bg-gray-100 text-[#64748B]';
    }
  }

  isImageFile(file: File): boolean {
    return file.type.startsWith('image/') || /\.(jpg|jpeg|png)$/i.test(file.name);
  }
}
