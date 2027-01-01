import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdditionalParameterItem } from '../../../../models';

@Component({
  selector: 'app-additional-parameters',
  standalone: true,
  imports: [LocalizePipe, FormsModule],
  template: `
    <section class="mt-6 rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="font-display text-sm font-bold uppercase tracking-wide text-[#17251B]">
            {{ 'Additional Laboratory Parameters' | localize }}
          </h2>
          <p class="mt-0.5 text-xs text-[#64748B]">
            {{ 'Unrecognized or supplementary report parameters are kept for review and excluded from agronomy calculations.' | localize }}
          </p>
        </div>
        <button
          type="button"
          (click)="showAddForm.set(!showAddForm())"
          class="min-h-[38px] rounded-xl border border-[#166534]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#F0FDF4]"
        >
          {{ (showAddForm() ? 'Cancel' : '+ Add Parameter') | localize }}
        </button>
      </div>

      @if (showAddForm()) {
        <div class="mt-3 grid gap-2 rounded-xl border border-[#E2E8E0] bg-white p-3 sm:grid-cols-12">
          <input
            type="text"
            maxlength="80"
            [ngModel]="newLabel()"
            (ngModelChange)="newLabel.set($event)"
            placeholder="{{ 'Parameter name (e.g., Silicon)' | localize }}"
            aria-label="{{ 'Additional parameter name' | localize }}"
            class="min-h-[40px] rounded-lg border border-[#E2E8E0] px-3 text-xs sm:col-span-5"
          />
          <input
            type="text"
            maxlength="40"
            [ngModel]="newValue()"
            (ngModelChange)="newValue.set($event)"
            placeholder="{{ 'Value' | localize }}"
            aria-label="{{ 'Additional parameter value' | localize }}"
            class="min-h-[40px] rounded-lg border border-[#E2E8E0] px-3 text-xs sm:col-span-3"
          />
          <input
            type="text"
            maxlength="24"
            [ngModel]="newUnit()"
            (ngModelChange)="newUnit.set($event)"
            placeholder="{{ 'Unit (e.g., mg/kg)' | localize }}"
            aria-label="{{ 'Additional parameter unit' | localize }}"
            class="min-h-[40px] rounded-lg border border-[#E2E8E0] px-3 text-xs sm:col-span-2"
          />
          <button
            type="button"
            (click)="submitAdd()"
            class="min-h-[40px] rounded-lg bg-[#166534] px-3 text-xs font-semibold text-white hover:bg-[#14532D] sm:col-span-2"
          >
            {{ 'Add' | localize }}
          </button>
        </div>
      }

      @if (items().length > 0) {
        <div class="mt-3 space-y-2">
          @for (item of items(); track item.id) {
            <div
              class="flex flex-col gap-2 rounded-xl border border-[#E2E8E0] bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              [class.opacity-60]="item.excluded"
            >
              <div class="min-w-0">
                <p class="text-sm font-semibold text-[#17251B]">{{ item.originalLabel }}</p>
                <p class="text-xs text-[#64748B]">
                  {{ (item.value ?? 'Missing') | localize }} {{ item.unit || '' }}
                  @if (item.sourcePage) { {{ '• Page' | localize }} {{ item.sourcePage }} }
                  @if (item.excluded) { {{ '• Excluded' | localize }} }
                </p>
              </div>
              <div class="flex shrink-0 gap-2">
                @if (item.source === 'extracted') {
                  <button
                    type="button"
                    (click)="toggleExclude.emit(item.id)"
                    class="min-h-[36px] rounded-lg border border-[#E2E8E0] px-2.5 text-xs font-medium text-[#64748B] hover:bg-gray-50"
                  >
                    {{ (item.excluded ? 'Include' : 'Exclude') | localize }}
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="removeManual.emit(item.id)"
                    class="min-h-[36px] rounded-lg border border-[#DC2626]/30 px-2.5 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                  >
                    {{ 'Remove' | localize }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class AdditionalParametersComponent {
  readonly items = input.required<AdditionalParameterItem[]>();
  readonly addManual = output<{ originalLabel: string; value: string | null; unit: string | null }>();
  readonly removeManual = output<string>();
  readonly toggleExclude = output<string>();

  readonly showAddForm = signal(false);
  readonly newLabel = signal('');
  readonly newValue = signal('');
  readonly newUnit = signal('');

  submitAdd(): void {
    const label = this.newLabel().trim().slice(0, 80);
    if (!label) return;
    const rawVal = this.newValue().trim();
    const rawUnit = this.newUnit().trim();
    this.addManual.emit({
      originalLabel: label,
      value: rawVal || null,
      unit: rawUnit || null,
    });
    this.newLabel.set('');
    this.newValue.set('');
    this.newUnit.set('');
    this.showAddForm.set(false);
  }
}
