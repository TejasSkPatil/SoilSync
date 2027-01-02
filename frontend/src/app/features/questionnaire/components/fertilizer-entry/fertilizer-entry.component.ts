import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DynamicQuestionOption,
  FertilizerApplicationEntry,
} from '../../models/questionnaire-api.model';
import { IconComponent } from '../../../../shared';

@Component({
  selector: 'app-fertilizer-entry',
  standalone: true,
  imports: [LocalizePipe, FormsModule, IconComponent],
  template: `
    <div class="space-y-4">
      <!-- Existing Saved Entries -->
      @if (entries().length > 0) {
        <div class="space-y-2.5">
          @for (entry of entries(); track $index; let idx = $index) {
            <div class="flex flex-col justify-between gap-2 rounded-xl border border-[#E2E8E0] bg-[#F0FDF4] p-3.5 sm:flex-row sm:items-center">
              <div class="text-sm">
                <p class="font-semibold text-[#166534] capitalize">
                  {{ productLabel(entry.product) | localize }}
                </p>
                <p class="text-xs text-[#64748B]">
                  {{ (entry.quantity ?? '?') | localize }} {{ entry.unit | localize }}
                  @if (entry.unit === 'bags' && entry.bagWeightKg) {
                    ({{ entry.bagWeightKg | localize }} {{ 'kg/bag)' | localize }}
                  }
                  @if (entry.areaCovered?.value) {
                    {{ '• Area:' | localize }} {{ (entry.areaCovered?.value) | localize }} {{ entry.areaCovered?.unit | localize }}
                  }
                  @if (entry.applicationPeriod) {
                    &bull; {{ entry.applicationPeriod | localize }}
                  }
                </p>
              </div>
              <button
                type="button"
                (click)="removeEntry(idx)"
                class="inline-flex min-h-[36px] items-center gap-1 self-start rounded-lg border border-[#DC2626]/30 bg-white px-3 py-1 text-xs font-semibold text-[#DC2626] hover:bg-red-50 sm:self-auto"
              >
                <app-icon name="trash" sizeClass="h-3.5 w-3.5" />
                {{ 'Remove' | localize }}
              </button>
            </div>
          }
        </div>
      }

      <!-- Add / Draft Fertilizer Form -->
      @if (showForm()) {
        <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 sm:p-5 space-y-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="fert-product" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Fertilizer Applied *' | localize }}
              </label>
              <select
                id="fert-product"
                [ngModel]="draft().product"
                (ngModelChange)="patchDraft({ product: $event })"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="">{{ 'Select product' | localize }}</option>
                @for (opt of productOptions(); track opt.value) {
                  <option [value]="opt.value">{{ opt.label | localize }}</option>
                }
              </select>
            </div>

            <div>
              <label for="fert-period" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Application Period' | localize }}
              </label>
              <select
                id="fert-period"
                [ngModel]="draft().applicationPeriod"
                (ngModelChange)="patchDraft({ applicationPeriod: $event })"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="current_season">{{ 'Current Season' | localize }}</option>
                <option value="at_sowing">{{ 'At Sowing (Basal)' | localize }}</option>
                <option value="last_2_weeks">{{ 'Within Last 2 Weeks' | localize }}</option>
                <option value="previous_month">{{ 'Last Month' | localize }}</option>
                <option value="unknown">{{ 'Not Sure' | localize }}</option>
              </select>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="fert-qty" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Quantity *' | localize }}
              </label>
              <div class="mt-1 flex gap-2">
                <input
                  id="fert-qty"
                  type="number"
                  min="0"
                  step="any"
                  [ngModel]="draft().quantity"
                  (ngModelChange)="patchDraft({ quantity: $event !== null && $event !== '' ? +$event : null })"
                  placeholder="{{ 'e.g. 2' | localize }}"
                  class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                />
                <select
                  [ngModel]="draft().unit"
                  (ngModelChange)="patchDraft({ unit: $event })"
                  aria-label="{{ 'Fertilizer quantity unit' | localize }}"
                  class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium"
                >
                  @for (u of unitOptions(); track u) {
                    <option [value]="u">{{ u | localize }}</option>
                  }
                </select>
              </div>
            </div>

            @if (draft().unit === 'bags') {
              <div>
                <label for="fert-bag-weight" class="block text-xs font-semibold text-[#17251B]">
                  {{ 'Weight per Bag (kg, if known)' | localize }}
                </label>
                <input
                  id="fert-bag-weight"
                  type="number"
                  min="1"
                  step="any"
                  [ngModel]="draft().bagWeightKg"
                  (ngModelChange)="patchDraft({ bagWeightKg: $event !== null && $event !== '' ? +$event : null })"
                  placeholder="{{ 'e.g. 45 or 50' | localize }}"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                />
              </div>
            }
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="fert-area" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Area Covered (Optional)' | localize }}
              </label>
              <div class="mt-1 flex gap-2">
                <input
                  id="fert-area"
                  type="number"
                  min="0"
                  step="any"
                  [ngModel]="draft().areaCovered?.value"
                  (ngModelChange)="patchArea($event !== null && $event !== '' ? +$event : null)"
                  placeholder="{{ 'e.g. 2' | localize }}"
                  class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                />
                <select
                  [ngModel]="draft().areaCovered?.unit || 'acre'"
                  (ngModelChange)="patchAreaUnit($event)"
                  aria-label="{{ 'Area covered unit' | localize }}"
                  class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium"
                >
                  <option value="acre">{{ 'Acres' | localize }}</option>
                  <option value="hectare">{{ 'Hectares' | localize }}</option>
                </select>
              </div>
            </div>

            <div>
              <label for="fert-sampling" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Applied Relative to Soil Sampling' | localize }}
              </label>
              <select
                id="fert-sampling"
                [ngModel]="draft().samplingRelation"
                (ngModelChange)="patchDraft({ samplingRelation: $event })"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="after_sampling">{{ 'After soil sampling' | localize }}</option>
                <option value="before_sampling">{{ 'Before soil sampling' | localize }}</option>
                <option value="unknown">{{ 'Not Sure' | localize }}</option>
              </select>
            </div>
          </div>

          @if (draftError()) {
            <p class="text-xs font-semibold text-[#DC2626]">{{ draftError() | localize }}</p>
          }

          <div class="flex justify-end gap-2">
            @if (entries().length > 0) {
              <button
                type="button"
                (click)="showForm.set(false)"
                class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-xs font-semibold text-[#17251B]"
              >
                {{ 'Cancel' | localize }}
              </button>
            }
            <button
              type="button"
              (click)="saveDraft()"
              class="min-h-[40px] rounded-xl bg-[#166534] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
            >
              {{ 'Save Entry' | localize }}
            </button>
          </div>
        </div>
      } @else {
        <button
          type="button"
          (click)="openNewDraft()"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-[#166534]/50 bg-[#F0FDF4] px-4 py-2 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
        >
          {{ '+ Add Another Fertilizer' | localize }}
        </button>
      }
    </div>
  `,
})
export class FertilizerEntryComponent {
  readonly entries = input<FertilizerApplicationEntry[]>([]);
  readonly productOptions = input<DynamicQuestionOption[]>([]);
  readonly unitOptions = input<string[]>(['kg', 'kg/acre', 'kg/hectare', 'bags']);

  readonly entriesChanged = output<FertilizerApplicationEntry[]>();

  readonly showForm = signal(true);
  readonly draftError = signal<string | null>(null);
  readonly draft = signal<FertilizerApplicationEntry>(this.createEmptyDraft());

  private createEmptyDraft(): FertilizerApplicationEntry {
    return {
      product: '',
      quantity: null,
      unit: 'kg/acre',
      bagWeightKg: null,
      areaCovered: { value: null, unit: 'acre' },
      applicationPeriod: 'current_season',
      samplingRelation: 'after_sampling',
    };
  }

  patchDraft(partial: Partial<FertilizerApplicationEntry>): void {
    this.draft.update((d) => ({ ...d, ...partial }));
  }

  patchArea(value: number | null): void {
    this.draft.update((d) => ({
      ...d,
      areaCovered: { value, unit: d.areaCovered?.unit ?? 'acre' },
    }));
  }

  patchAreaUnit(unit: 'acre' | 'hectare'): void {
    this.draft.update((d) => ({
      ...d,
      areaCovered: { value: d.areaCovered?.value ?? null, unit },
    }));
  }

  openNewDraft(): void {
    this.draft.set(this.createEmptyDraft());
    this.draftError.set(null);
    this.showForm.set(true);
  }

  saveDraft(): void {
    const d = this.draft();
    if (!d.product) {
      this.draftError.set('Please select a fertilizer product.');
      return;
    }
    if (d.quantity !== null && d.quantity < 0) {
      this.draftError.set('Quantity cannot be negative.');
      return;
    }

    this.draftError.set(null);
    const updated = [...this.entries(), { ...d }];
    this.entriesChanged.emit(updated);
    this.draft.set(this.createEmptyDraft());
    this.showForm.set(false);
  }

  removeEntry(index: number): void {
    const updated = this.entries().filter((_, i) => i !== index);
    this.entriesChanged.emit(updated);
    if (updated.length === 0) {
      this.showForm.set(true);
    }
  }

  productLabel(value: string): string {
    return this.productOptions().find((o) => o.value === value)?.label || value;
  }
}
