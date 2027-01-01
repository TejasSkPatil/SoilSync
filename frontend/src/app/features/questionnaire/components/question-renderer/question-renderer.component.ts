import { LanguageService } from '../../../../core/i18n/language.service';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, inject, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SUPPORTED_CROPS } from '../../../../core';
import {
  DynamicAnswer,
  DynamicQuestion,
  FertilizerApplicationEntry,
  OrganicApplicationEntry,
} from '../../models/questionnaire-api.model';
import { FertilizerEntryComponent } from '../fertilizer-entry/fertilizer-entry.component';
import { ManureEntryComponent } from '../manure-entry/manure-entry.component';

@Component({
  selector: 'app-question-renderer',
  standalone: true,
  imports: [LocalizePipe, FormsModule, FertilizerEntryComponent, ManureEntryComponent],
  template: `
    @let q = question();
    <div class="space-y-5">
      @if (q.whyAsking) {
        <div>
          <button
            type="button"
            (click)="showWhy.set(!showWhy())"
            class="text-xs font-semibold text-[#166534] hover:underline"
          >
            {{ (showWhy() ? 'Hide explanation' : "Why we're asking") | localize }}
          </button>
          @if (showWhy()) {
            <p class="mt-1.5 rounded-xl border border-[#166534]/15 bg-[#F0FDF4] px-3.5 py-2.5 text-xs text-[#17251B]">
              {{ q.whyAsking | localize }}
            </p>
          }
        </div>
      }

      @switch (q.type) {
        @case ('crop_select') {
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (opt of q.options; track opt.value) {
              <button
                type="button"
                (click)="selectCrop(opt.value)"
                [attr.aria-pressed]="selectedOption() === opt.value"
                class="overflow-hidden rounded-2xl border-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534]"
                [class]="
                  selectedOption() === opt.value
                    ? 'border-[#166534] bg-[#F0FDF4] ring-2 ring-[#DCFCE7]'
                    : 'border-[#E2E8E0] bg-white hover:border-[#166534]/50'
                "
              >
                @if (cropImage(opt.value); as imgSrc) {
                  <img [src]="imgSrc" [alt]="opt.label | localize" class="h-28 w-full object-cover" />
                } @else {
                  <div class="flex h-28 items-center justify-center bg-[#F8FAF5] text-xs font-semibold text-[#64748B]">
                    {{ 'Enter your own crop' | localize }}
                  </div>
                }
                <div class="p-3.5 flex items-center justify-between gap-2">
                  <span class="font-display text-base font-bold text-[#17251B]">{{ opt.label | localize }}</span>
                </div>
              </button>
            }
          </div>
        }

        @case ('single_select') {
          <div class="grid gap-3 sm:grid-cols-2">
            @for (opt of q.options; track opt.value) {
              <button
                type="button"
                (click)="emitSimple(opt.value, opt.value === 'unknown')"
                class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors"
                [class]="
                  answer()?.value === opt.value
                    ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                    : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                "
              >
                {{ opt.label | localize }}
              </button>
            }
          </div>
        }

        @case ('yes_no') {
          <div class="grid gap-3 sm:grid-cols-3">
            @for (opt of q.options; track opt.value) {
              <button
                type="button"
                (click)="emitSimple(opt.value, opt.value === 'unknown')"
                class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-colors"
                [class]="
                  answer()?.value === opt.value
                    ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                    : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                "
              >
                {{ opt.label | localize }}
              </button>
            }
          </div>
        }

        @case ('multi_select') {
          <div class="grid gap-3 sm:grid-cols-2">
            @for (opt of q.options; track opt.value) {
              <button
                type="button"
                (click)="toggleMultiOption(opt.value)"
                class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors"
                [class]="
                  isMultiSelected(opt.value)
                    ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                    : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                "
              >
                {{ opt.label | localize }}
              </button>
            }
          </div>
        }

        @case ('searchable_select') {
          <div class="space-y-3">
            <input
              type="search"
              [ngModel]="searchFilter()"
              (ngModelChange)="searchFilter.set($event)"
              [placeholder]="(q.id === 'previous_crop' ? 'Search crops or choose Other' : 'Search options...') | localize"
              aria-label="{{ 'Search options' | localize }}"
              class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
            />
            <div class="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
              @for (opt of filteredOptions(); track opt.value) {
                <button
                  type="button"
                  (click)="q.id === 'previous_crop' ? selectCrop(opt.value) : emitSimple(opt.value, opt.value === 'unknown')"
                  [attr.aria-pressed]="selectedOption() === opt.value"
                  class="min-h-[44px] rounded-xl border-2 px-3.5 py-2 text-left text-sm font-medium"
                  [class]="
                    selectedOption() === opt.value
                      ? 'border-[#166534] bg-[#F0FDF4] text-[#166534] font-semibold'
                      : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                  "
                >
                  {{ opt.label | localize }}
                </button>
              }
            </div>
          </div>
        }

        @case ('numeric_with_unit') {
          <div class="space-y-3">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label [for]="'num-' + q.id" class="block text-sm font-semibold text-[#17251B]">
                  {{ 'Value' | localize }}
                </label>
                <input
                  [id]="'num-' + q.id"
                  type="number"
                  min="0"
                  step="any"
                  [disabled]="!!answer()?.isUnknown"
                  [ngModel]="answer()?.isUnknown ? null : answer()?.value"
                  (ngModelChange)="onNumericChange($event)"
                  placeholder="{{ 'Enter value' | localize }}"
                  class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm disabled:bg-gray-100"
                />
              </div>
              <div>
                <label [for]="'unit-' + q.id" class="block text-sm font-semibold text-[#17251B]">
                  {{ 'Unit' | localize }}
                </label>
                <select
                  [id]="'unit-' + q.id"
                  [disabled]="!!answer()?.isUnknown"
                  [ngModel]="answer()?.unit || q.units?.[0]"
                  (ngModelChange)="onUnitChange($event)"
                  class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm disabled:bg-gray-100"
                >
                  @for (u of q.units; track u) {
                    <option [value]="u">{{ u | localize }}</option>
                  }
                </select>
              </div>
            </div>

            @if (q.allowUnknown) {
              <label class="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#17251B]">
                <input
                  type="checkbox"
                  [ngModel]="!!answer()?.isUnknown"
                  (ngModelChange)="toggleUnknown($event)"
                  class="h-4 w-4 rounded border-[#166534] text-[#166534]"
                />
                {{ 'Not Sure' | localize }}
              </label>
            }
          </div>
        }

        @case ('location_select') {
          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label for="loc-state" class="block text-sm font-semibold text-[#17251B]">{{ 'State / UT *' | localize }}</label>
              <select
                id="loc-state"
                [ngModel]="locationValue().state"
                (ngModelChange)="patchLocation({ state: $event })"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="">{{ 'Select state' | localize }}</option>
                @for (st of q.options; track st.value) {
                  <option [value]="st.value">{{ st.label | localize }}</option>
                }
              </select>
            </div>
            <div>
              <label for="loc-district" class="block text-sm font-semibold text-[#17251B]">{{ 'District *' | localize }}</label>
              <input
                id="loc-district"
                type="text"
                [ngModel]="locationValue().district"
                (ngModelChange)="patchLocation({ district: $event })"
                placeholder="{{ 'e.g. Pune' | localize }}"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="loc-village" class="block text-sm font-semibold text-[#17251B]">{{ 'Village (Optional)' | localize }}</label>
              <input
                id="loc-village"
                type="text"
                [ngModel]="locationValue().village"
                (ngModelChange)="patchLocation({ village: $event })"
                placeholder="{{ 'Optional' | localize }}"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3.5 text-sm"
              />
            </div>
          </div>
        }

        @case ('text') {
          <div class="space-y-3">
            <input
              type="text"
              [disabled]="!!answer()?.isUnknown"
              [ngModel]="answer()?.isUnknown ? '' : answer()?.value"
              (ngModelChange)="emitSimple($event)"
              placeholder="{{ 'Enter response...' | localize }}"
              class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm disabled:bg-gray-100"
            />
            @if (q.allowUnknown) {
              <label class="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#17251B]">
                <input
                  type="checkbox"
                  [ngModel]="!!answer()?.isUnknown"
                  (ngModelChange)="toggleUnknown($event)"
                  class="h-4 w-4 rounded border-[#166534] text-[#166534]"
                />
                {{ 'Not Sure' | localize }}
              </label>
            }
          </div>
        }

        @case ('date') {
          <div class="space-y-3">
            <input
              type="date"
              [disabled]="!!answer()?.isUnknown"
              [ngModel]="answer()?.isUnknown ? '' : answer()?.value"
              (ngModelChange)="emitSimple($event)"
              class="min-h-[44px] w-full max-w-xs rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm disabled:bg-gray-100"
            />
            @if (q.allowUnknown) {
              <div>
                <label class="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#17251B]">
                  <input
                    type="checkbox"
                    [ngModel]="!!answer()?.isUnknown"
                    (ngModelChange)="toggleUnknown($event)"
                    class="h-4 w-4 rounded border-[#166534] text-[#166534]"
                  />
                  {{ 'Not Sure' | localize }}
                </label>
              </div>
            }
          </div>
        }

        @case ('repeatable_group') {
          @if (q.id === 'fertilizer_applications') {
            <app-fertilizer-entry
              [entries]="fertilizerEntries()"
              [productOptions]="q.options || []"
              [unitOptions]="q.units || []"
              (entriesChanged)="emitSimple($event)"
            />
          } @else {
            <app-manure-entry
              [entries]="manureEntries()"
              [manureOptions]="q.options || []"
              [unitOptions]="q.units || []"
              (entriesChanged)="emitSimple($event)"
            />
          }
        }
      }

      @if (isCropQuestion() && selectedOption() === 'other') {
        <label class="block text-sm font-semibold text-[#17251B]">
          {{ (q.id === 'previous_crop' ? 'Previous crop name' : 'Crop name') | localize }}
          <input required maxlength="80" [placeholder]="(q.id === 'previous_crop' ? 'e.g. Groundnut' : 'e.g. Sugarcane') | localize"
            class="mt-2 block min-h-11 w-full rounded-xl border border-[#E2E8E0] px-3 focus:border-[#166534]"
            [ngModel]="answer()?.value" (ngModelChange)="emitSimple($event)" />
        </label>
      }
    </div>
  `,
})
export class QuestionRendererComponent {
  private readonly language = inject(LanguageService);
  readonly question = input.required<DynamicQuestion>();
  readonly answer = input<DynamicAnswer | null>(null);

  readonly answerChange = output<DynamicAnswer>();

  readonly showWhy = signal(false);
  readonly searchFilter = signal('');

  readonly filteredOptions = computed(() => {
    const q = this.searchFilter().trim().toLowerCase();
    return (this.question().options || []).filter(
      (o) => !q || o.label.toLowerCase().includes(q) || this.language.localize(o.label).toLowerCase().includes(q) ||
        (this.question().id === 'previous_crop' && o.value === 'other')
    );
  });

  readonly isCropQuestion = computed(() => ['crop_type', 'previous_crop'].includes(this.question().id));
  private readonly editingCrop = signal<string | null>(null);
  readonly selectedOption = computed(() => {
    const value = this.answer()?.value;
    if (typeof value !== 'string') return null;
    if (!this.isCropQuestion()) return value;
    if (this.editingCrop() === this.question().id || !this.question().options?.some(option => option.value === value)) {
      return 'other';
    }
    return value;
  });

  selectCrop(value: string): void {
    if (this.selectedOption() === value) return;
    const custom = value === 'other';
    this.editingCrop.set(custom ? this.question().id : null);
    const search = this.searchFilter().trim();
    this.searchFilter.set('');
    const name = this.filteredOptions().some(opt => opt.label.toLowerCase() === search.toLowerCase() || this.language.localize(opt.label).toLowerCase() === search.toLowerCase())
      ? '' : search.slice(0, 80);
    this.emitSimple(custom ? name : value, value === 'unknown');
  }

  cropImage(cropId: string): string | null {
    return SUPPORTED_CROPS.find((c) => c.id === cropId)?.imagePath ?? null;
  }

  emitSimple(value: unknown, isUnknown = false): void {
    this.answerChange.emit({
      questionId: this.question().id,
      value,
      unit: this.answer()?.unit ?? this.question().units?.[0] ?? null,
      isUnknown,
    });
  }

  onNumericChange(raw: number | string | null): void {
    const hasVal = raw !== null && raw !== undefined && raw !== '';
    this.answerChange.emit({
      questionId: this.question().id,
      value: hasVal ? Number(raw) : null,
      unit: this.answer()?.unit ?? this.question().units?.[0] ?? null,
      isUnknown: false,
    });
  }

  onUnitChange(unit: string): void {
    this.answerChange.emit({
      questionId: this.question().id,
      value: this.answer()?.value ?? null,
      unit,
      isUnknown: this.answer()?.isUnknown ?? false,
    });
  }

  toggleUnknown(checked: boolean): void {
    this.answerChange.emit({
      questionId: this.question().id,
      value: checked ? 'unknown' : null,
      unit: this.answer()?.unit ?? this.question().units?.[0] ?? null,
      isUnknown: checked,
    });
  }

  isMultiSelected(optValue: string): boolean {
    const val = this.answer()?.value;
    return Array.isArray(val) && val.includes(optValue);
  }

  toggleMultiOption(optValue: string): void {
    const current = Array.isArray(this.answer()?.value)
      ? (this.answer()!.value as string[])
      : [];

    if (optValue === 'none' || optValue === 'unknown') {
      this.emitSimple([optValue], optValue === 'unknown');
      return;
    }

    const cleaned = current.filter((v) => v !== 'none' && v !== 'unknown');
    const updated = cleaned.includes(optValue)
      ? cleaned.filter((v) => v !== optValue)
      : [...cleaned, optValue];

    this.emitSimple(updated, false);
  }

  locationValue(): { state: string; district: string; village: string } {
    const val = this.answer()?.value as { state?: string; district?: string; village?: string } | undefined;
    return {
      state: val?.state ?? '',
      district: val?.district ?? '',
      village: val?.village ?? '',
    };
  }

  patchLocation(partial: { state?: string; district?: string; village?: string }): void {
    const next = { ...this.locationValue(), ...partial };
    this.emitSimple(next, false);
  }

  fertilizerEntries(): FertilizerApplicationEntry[] {
    const val = this.answer()?.value;
    return Array.isArray(val) ? (val as FertilizerApplicationEntry[]) : [];
  }

  manureEntries(): OrganicApplicationEntry[] {
    const val = this.answer()?.value;
    return Array.isArray(val) ? (val as OrganicApplicationEntry[]) : [];
  }
}
