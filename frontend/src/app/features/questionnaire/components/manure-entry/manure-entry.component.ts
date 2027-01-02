import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DynamicQuestionOption,
  OrganicApplicationEntry,
} from '../../models/questionnaire-api.model';
import { IconComponent } from '../../../../shared';

@Component({
  selector: 'app-manure-entry',
  standalone: true,
  imports: [LocalizePipe, FormsModule, IconComponent],
  template: `
    <div class="space-y-4">
      @if (entries().length > 0) {
        <div class="space-y-2.5">
          @for (entry of entries(); track $index; let idx = $index) {
            <div class="flex flex-col justify-between gap-2 rounded-xl border border-[#E2E8E0] bg-[#F0FDF4] p-3.5 sm:flex-row sm:items-center">
              <div class="text-sm">
                <p class="font-semibold text-[#166534]">{{ manureLabel(entry.manureType) | localize }}</p>
                <p class="text-xs text-[#64748B]">
                  {{ (entry.quantity ?? '?') | localize }} {{ entry.unit | localize }}
                  @if (entry.approximateWeightKg) {
                    (~{{ entry.approximateWeightKg }} {{ 'kg)' | localize }}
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

      @if (showForm()) {
        <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 sm:p-5 space-y-4">
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="manure-type" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Manure Type *' | localize }}
              </label>
              <select
                id="manure-type"
                [ngModel]="draft().manureType"
                (ngModelChange)="patchDraft({ manureType: $event })"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="">{{ 'Select manure type' | localize }}</option>
                @for (opt of manureOptions(); track opt.value) {
                  <option [value]="opt.value">{{ opt.label | localize }}</option>
                }
              </select>
            </div>

            <div>
              <label for="manure-period" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Application Timing' | localize }}
              </label>
              <select
                id="manure-period"
                [ngModel]="draft().applicationPeriod"
                (ngModelChange)="patchDraft({ applicationPeriod: $event })"
                class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="before_sowing">{{ 'Before sowing' | localize }}</option>
                <option value="before_sampling">{{ 'Before soil sampling' | localize }}</option>
                <option value="after_sampling">{{ 'After soil sampling' | localize }}</option>
                <option value="unknown">{{ 'Not Sure' | localize }}</option>
              </select>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label for="manure-qty" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Quantity' | localize }}
              </label>
              <div class="mt-1 flex gap-2">
                <input
                  id="manure-qty"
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
                  aria-label="{{ 'Manure quantity unit' | localize }}"
                  class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium"
                >
                  @for (u of unitOptions(); track u) {
                    <option [value]="u">{{ u | localize }}</option>
                  }
                </select>
              </div>
            </div>

            @if (draft().unit === 'tractor_loads' || draft().unit === 'carts') {
              <div>
                <label for="manure-approx-kg" class="block text-xs font-semibold text-[#17251B]">
                  {{ 'Approx. Total Weight (kg, Optional)' | localize }}
                </label>
                <input
                  id="manure-approx-kg"
                  type="number"
                  min="0"
                  step="any"
                  [ngModel]="draft().approximateWeightKg"
                  (ngModelChange)="patchDraft({ approximateWeightKg: $event !== null && $event !== '' ? +$event : null })"
                  placeholder="{{ 'Optional' | localize }}"
                  class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                />
              </div>
            }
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
          {{ '+ Add Another Organic Input' | localize }}
        </button>
      }
    </div>
  `,
})
export class ManureEntryComponent {
  readonly entries = input<OrganicApplicationEntry[]>([]);
  readonly manureOptions = input<DynamicQuestionOption[]>([]);
  readonly unitOptions = input<string[]>([
    'kg',
    'tonnes',
    'kg/acre',
    'tonnes/acre',
    'tonnes/hectare',
    'tractor_loads',
    'carts',
  ]);

  readonly entriesChanged = output<OrganicApplicationEntry[]>();

  readonly showForm = signal(true);
  readonly draftError = signal<string | null>(null);
  readonly draft = signal<OrganicApplicationEntry>(this.createEmptyDraft());

  private createEmptyDraft(): OrganicApplicationEntry {
    return {
      manureType: '',
      quantity: null,
      unit: 'tonnes/acre',
      approximateWeightKg: null,
      applicationPeriod: 'before_sowing',
    };
  }

  patchDraft(partial: Partial<OrganicApplicationEntry>): void {
    this.draft.update((d) => ({ ...d, ...partial }));
  }

  openNewDraft(): void {
    this.draft.set(this.createEmptyDraft());
    this.draftError.set(null);
    this.showForm.set(true);
  }

  saveDraft(): void {
    const d = this.draft();
    if (!d.manureType) {
      this.draftError.set('Please select an organic manure type.');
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

  manureLabel(value: string): string {
    return this.manureOptions().find((o) => o.value === value)?.label || value;
  }
}
