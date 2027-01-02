import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { createEmptySoilParameters } from '../../core';
import { SoilParameter, SoilUnit } from '../../models';
import { ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import {
  ConfirmationDialogComponent,
  IconComponent,
  ProgressStepperComponent,
  SoilParameterFieldComponent,
} from '../../shared';

@Component({
  selector: 'app-manual-entry',
  standalone: true,
  imports: [LocalizePipe,
    RouterLink,
    ProgressStepperComponent,
    ConfirmationDialogComponent,
    SoilParameterFieldComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="1" />

      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
          {{ 'Manual Soil Parameter Entry' | localize }}
        </h1>
        <p class="mt-1.5 text-sm text-[#64748B] sm:text-base">
          {{ 'Enter the values from your Soil Health Card or lab report. Keep the original units listed on your report—leave missing fields blank.' | localize }}
        </p>

        @if (formError()) {
          <div
            role="alert"
            class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
            <span>{{ formError() | localize }}</span>
          </div>
        }

        <div class="mt-8 space-y-8">
          <!-- Primary Nutrients -->
          <div>
            <h2 class="font-display text-lg font-bold text-[#166534]">
              {{ 'Primary Nutrients (NPK)' | localize }}
            </h2>
            <div class="mt-4 space-y-3">
              @for (param of primaryParams(); track param.key) {
                <app-soil-parameter-field
                  [parameter]="param"
                  placeholder="{{ 'e.g. 195' | localize }}"
                  [validationError]="getFieldError(param)"
                  (valueChanged)="onValueChange(param.key, $event)"
                  (unitChanged)="onUnitChange(param.key, $event)"
                />
              }
            </div>
          </div>

          <!-- Soil Properties -->
          <div>
            <h2 class="font-display text-lg font-bold text-[#166534]">
              {{ 'Soil Properties' | localize }}
            </h2>
            <div class="mt-4 space-y-3">
              @for (param of propertyParams(); track param.key) {
                <app-soil-parameter-field
                  [parameter]="param"
                  placeholder="{{ 'Optional' | localize }}"
                  [validationError]="getFieldError(param)"
                  (valueChanged)="onValueChange(param.key, $event)"
                  (unitChanged)="onUnitChange(param.key, $event)"
                />
              }
            </div>
          </div>

          <!-- Secondary & Micronutrients (Expandable) -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <button
              type="button"
              (click)="showMicronutrients.set(!showMicronutrients())"
              [attr.aria-expanded]="showMicronutrients()"
              class="flex w-full items-center justify-between text-left font-display text-base font-bold text-[#17251B]"
            >
              <span>{{ 'Secondary & Micronutrients (Optional)' | localize }}</span>
              <span class="text-sm font-semibold text-[#166534]">
                {{ (showMicronutrients() ? 'Hide −' : 'Expand +') | localize }}
              </span>
            </button>

            @if (showMicronutrients()) {
              <div class="mt-4 space-y-3">
                @for (param of microParams(); track param.key) {
                  <app-soil-parameter-field
                    [parameter]="param"
                    placeholder="{{ 'Optional' | localize }}"
                    [validationError]="getFieldError(param)"
                    (valueChanged)="onValueChange(param.key, $event)"
                    (unitChanged)="onUnitChange(param.key, $event)"
                  />
                }
              </div>
            }
          </div>

          <!-- Actions -->
          <div class="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
            <div class="flex gap-3">
              <a
                routerLink="/upload"
                class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
              >
                {{ 'Back' | localize }}
              </a>
              <button
                type="button"
                (click)="confirmClearOpen.set(true)"
                class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DC2626]/30 bg-white px-4 py-2.5 text-sm font-medium text-[#DC2626] hover:bg-red-50"
              >
                {{ 'Clear Form' | localize }}
              </button>
            </div>

            <button
              type="button"
              (click)="onSubmit()"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              {{ 'Continue to Verification' | localize }}
              <app-icon name="chevron-right" sizeClass="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <app-confirmation-dialog
        [open]="confirmClearOpen()"
        title="{{ 'Clear Entered Soil Values?' | localize }}"
        message="{{ 'This will erase all soil measurements you have entered on this form.' | localize }}"
        confirmLabel="{{ 'Clear Form' | localize }}"
        [destructive]="true"
        (confirmed)="clearForm()"
        (cancelled)="confirmClearOpen.set(false)"
      />
    </section>
  `,
})
export class ManualEntryComponent implements OnInit {
  private readonly analysisState = inject(AnalysisStateService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly params = signal<SoilParameter[]>([]);
  readonly showMicronutrients = signal(false);
  readonly confirmClearOpen = signal(false);
  readonly formError = signal<string | null>(null);

  readonly primaryParams = computed(() =>
    this.params().filter((p) => p.category === 'primary')
  );
  readonly propertyParams = computed(() =>
    this.params().filter((p) => p.category === 'property')
  );
  readonly microParams = computed(() =>
    this.params().filter((p) => p.category === 'secondary_micro')
  );

  ngOnInit(): void {
    const existing = this.analysisState.soilParameters();
    this.params.set(
      existing.map((p) => ({
        ...p,
        measurement: { ...p.measurement },
      }))
    );
  }

  onValueChange(key: string, rawVal: number | string | null): void {
    const hasValue = rawVal !== null && rawVal !== undefined && rawVal !== '';
    const numericValue = hasValue ? Number(rawVal) : null;

    this.params.update((list) =>
      list.map((p) =>
        p.key === key
          ? {
              ...p,
              measurement: {
                ...p.measurement,
                value: numericValue,
                originalValue: numericValue,
              },
              source: 'manual',
              status: hasValue ? 'entered_manually' : 'missing',
            }
          : p
      )
    );
  }

  onUnitChange(key: string, unit: string): void {
    this.params.update((list) =>
      list.map((p) =>
        p.key === key
          ? {
              ...p,
              measurement: {
                ...p.measurement,
                unit: unit as SoilUnit,
                originalUnit: unit as SoilUnit,
              },
            }
          : p
      )
    );
  }

  getFieldError(p: SoilParameter): string | null {
    const val = p.measurement.value;
    if (val === null) return null;
    if (Number.isNaN(val)) return 'Please enter a valid number.';
    if (p.min !== undefined && val < p.min) {
      return `Value cannot be less than ${p.min}.`;
    }
    if (p.max !== undefined && val > p.max) {
      return `Value cannot exceed ${p.max}.`;
    }
    return null;
  }

  clearForm(): void {
    this.params.set(createEmptySoilParameters());
    this.formError.set(null);
    this.confirmClearOpen.set(false);
    this.toast.show('Soil entry form cleared.', 'info');
  }

  onSubmit(): void {
    const list = this.params();
    for (const p of list) {
      const err = this.getFieldError(p);
      if (err) {
        this.formError.set(`${p.label}: ${err}`);
        return;
      }
    }

    if (!list.some((p) => p.measurement.value !== null)) {
      this.formError.set('Please enter at least one soil parameter before continuing.');
      return;
    }

    this.formError.set(null);
    this.analysisState.setManualSoilParameters(list);
    this.router.navigate(['/verify']);
  }
}
