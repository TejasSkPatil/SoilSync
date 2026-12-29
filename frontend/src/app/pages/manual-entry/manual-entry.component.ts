import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SOIL_PARAMETER_DEFINITIONS, SoilParameterDefinition } from '../../core';
import { SoilParameter, SoilUnit } from '../../models';
import { ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import {
  ConfirmationDialogComponent,
  IconComponent,
  ProgressStepperComponent,
} from '../../shared';

function optionalNumericRangeValidator(min?: number, max?: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }
    const num = Number(raw);
    if (Number.isNaN(num)) {
      return { invalidNumber: true };
    }
    if (min !== undefined && num < min) {
      return { minVal: { min } };
    }
    if (max !== undefined && num > max) {
      return { maxVal: { max } };
    }
    return null;
  };
}

@Component({
  selector: 'app-manual-entry',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ProgressStepperComponent,
    ConfirmationDialogComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="1" />

      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
          Manual Soil Parameter Entry
        </h1>
        <p class="mt-1.5 text-sm text-[#64748B] sm:text-base">
          Enter the values from your Soil Health Card or lab report. Keep the original units listed on your report—leave missing fields blank.
        </p>

        @if (formError()) {
          <div
            role="alert"
            class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
            <span>{{ formError() }}</span>
          </div>
        }

        <form [formGroup]="soilForm" (ngSubmit)="onSubmit()" class="mt-8 space-y-8">
          <!-- Primary Nutrients -->
          <div>
            <h2 class="font-display text-lg font-bold text-[#166534]">
              Primary Nutrients (NPK)
            </h2>
            <div class="mt-4 grid gap-4 sm:grid-cols-3">
              @for (def of primaryDefs; track def.key) {
                <ng-container
                  [formGroupName]="def.key"
                >
                  <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
                    <label [for]="'input-' + def.key" class="block text-sm font-semibold text-[#17251B]">
                      {{ def.label }}
                    </label>
                    <div class="mt-2 flex gap-2">
                      <input
                        [id]="'input-' + def.key"
                        type="number"
                        step="any"
                        formControlName="value"
                        placeholder="e.g. 195"
                        class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                      />
                      <select
                        formControlName="unit"
                        [attr.aria-label]="def.label + ' unit'"
                        class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium text-[#17251B] focus:border-[#166534] focus:outline-none"
                      >
                        @for (u of def.allowedUnits; track u) {
                          <option [value]="u">{{ u }}</option>
                        }
                      </select>
                    </div>
                    <p class="mt-1.5 text-xs text-[#64748B]">{{ def.helperText }}</p>
                    @if (getFieldError(def.key); as err) {
                      <p class="mt-1 text-xs font-medium text-[#DC2626]">{{ err }}</p>
                    }
                  </div>
                </ng-container>
              }
            </div>
          </div>

          <!-- Soil Properties -->
          <div>
            <h2 class="font-display text-lg font-bold text-[#166534]">
              Soil Properties
            </h2>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              @for (def of propertyDefs; track def.key) {
                <div [formGroupName]="def.key" class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
                  <label [for]="'input-' + def.key" class="block text-sm font-semibold text-[#17251B]">
                    {{ def.label }}
                  </label>
                  <div class="mt-2 flex gap-2">
                    <input
                      [id]="'input-' + def.key"
                      type="number"
                      step="any"
                      formControlName="value"
                      placeholder="Leave blank if unavailable"
                      class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                    />
                    <select
                      formControlName="unit"
                      [attr.aria-label]="def.label + ' unit'"
                      class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium text-[#17251B] focus:border-[#166534] focus:outline-none"
                    >
                      @for (u of def.allowedUnits; track u) {
                        <option [value]="u">{{ u }}</option>
                      }
                    </select>
                  </div>
                  <p class="mt-1.5 text-xs text-[#64748B]">{{ def.helperText }}</p>
                  @if (getFieldError(def.key); as err) {
                    <p class="mt-1 text-xs font-medium text-[#DC2626]">{{ err }}</p>
                  }
                </div>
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
              <span>Secondary &amp; Micronutrients (Optional)</span>
              <span class="text-sm font-semibold text-[#166534]">
                {{ showMicronutrients() ? 'Hide −' : 'Expand +' }}
              </span>
            </button>

            @if (showMicronutrients()) {
              <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                @for (def of microDefs; track def.key) {
                  <div [formGroupName]="def.key" class="rounded-xl border border-[#E2E8E0] bg-white p-4">
                    <label [for]="'input-' + def.key" class="block text-sm font-semibold text-[#17251B]">
                      {{ def.label }}
                    </label>
                    <div class="mt-2 flex gap-2">
                      <input
                        [id]="'input-' + def.key"
                        type="number"
                        step="any"
                        formControlName="value"
                        placeholder="Optional"
                        class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] px-3 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                      />
                      <select
                        formControlName="unit"
                        [attr.aria-label]="def.label + ' unit'"
                        class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] px-2.5 text-xs font-medium text-[#17251B]"
                      >
                        @for (u of def.allowedUnits; track u) {
                          <option [value]="u">{{ u }}</option>
                        }
                      </select>
                    </div>
                    <p class="mt-1.5 text-xs text-[#64748B]">{{ def.helperText }}</p>
                    @if (getFieldError(def.key); as err) {
                      <p class="mt-1 text-xs font-medium text-[#DC2626]">{{ err }}</p>
                    }
                  </div>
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
                Back
              </a>
              <button
                type="button"
                (click)="confirmClearOpen.set(true)"
                class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DC2626]/30 bg-white px-4 py-2.5 text-sm font-medium text-[#DC2626] hover:bg-red-50"
              >
                Clear Form
              </button>
            </div>

            <button
              type="submit"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              Continue to Verification
              <app-icon name="chevron-right" sizeClass="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      <app-confirmation-dialog
        [open]="confirmClearOpen()"
        title="Clear Entered Soil Values?"
        message="This will erase all soil measurements you have entered on this form."
        confirmLabel="Clear Form"
        [destructive]="true"
        (confirmed)="clearForm()"
        (cancelled)="confirmClearOpen.set(false)"
      />
    </section>
  `,
})
export class ManualEntryComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly analysisState = inject(AnalysisStateService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly primaryDefs = SOIL_PARAMETER_DEFINITIONS.filter((d) => d.category === 'primary');
  readonly propertyDefs = SOIL_PARAMETER_DEFINITIONS.filter((d) => d.category === 'property');
  readonly microDefs = SOIL_PARAMETER_DEFINITIONS.filter((d) => d.category === 'secondary_micro');

  readonly showMicronutrients = signal(false);
  readonly confirmClearOpen = signal(false);
  readonly formError = signal<string | null>(null);

  soilForm!: FormGroup;

  ngOnInit(): void {
    const existing = this.analysisState.soilParameters();
    const group: Record<string, FormGroup> = {};

    for (const def of SOIL_PARAMETER_DEFINITIONS) {
      const current = existing.find((p) => p.key === def.key);
      group[def.key] = this.fb.group({
        value: [
          current?.measurement.value ?? null,
          [optionalNumericRangeValidator(def.min, def.max)],
        ],
        unit: [current?.measurement.unit ?? def.defaultUnit, [Validators.required]],
      });
    }

    this.soilForm = this.fb.group(group);
  }

  getFieldError(key: string): string | null {
    const control = this.soilForm.get(`${key}.value`);
    if (!control || !control.errors) return null;
    if (control.errors['invalidNumber']) return 'Please enter a valid number.';
    if (control.errors['minVal']) {
      return `Value cannot be less than ${control.errors['minVal'].min}.`;
    }
    if (control.errors['maxVal']) {
      return `Value cannot exceed ${control.errors['maxVal'].max}.`;
    }
    return 'Invalid value.';
  }

  clearForm(): void {
    for (const def of SOIL_PARAMETER_DEFINITIONS) {
      this.soilForm.get(def.key)?.patchValue({
        value: null,
        unit: def.defaultUnit,
      });
    }
    this.formError.set(null);
    this.confirmClearOpen.set(false);
    this.toast.show('Soil entry form cleared.', 'info');
  }

  onSubmit(): void {
    if (this.soilForm.invalid) {
      this.soilForm.markAllAsTouched();
      this.formError.set('Please fix the highlighted validation errors before continuing.');
      return;
    }

    const updatedParams: SoilParameter[] = SOIL_PARAMETER_DEFINITIONS.map(
      (def: SoilParameterDefinition) => {
        const rawVal = this.soilForm.get(`${def.key}.value`)?.value;
        const unit = this.soilForm.get(`${def.key}.unit`)?.value as SoilUnit;
        const hasValue = rawVal !== null && rawVal !== undefined && rawVal !== '';
        const numericValue = hasValue ? Number(rawVal) : null;

        return {
          key: def.key,
          label: def.label,
          symbol: def.symbol,
          category: def.category,
          measurement: {
            value: numericValue,
            unit,
            originalValue: numericValue,
            originalUnit: unit,
          },
          status: hasValue ? 'entered_manually' : 'missing',
          allowedUnits: def.allowedUnits,
          helperText: def.helperText,
          min: def.min,
          max: def.max,
        };
      }
    );

    const anyEntered = updatedParams.some((p) => p.measurement.value !== null);
    if (!anyEntered) {
      this.formError.set('Please enter at least one soil parameter before continuing.');
      return;
    }

    this.formError.set(null);
    this.analysisState.setManualSoilParameters(updatedParams);
    this.router.navigate(['/verify']);
  }
}
