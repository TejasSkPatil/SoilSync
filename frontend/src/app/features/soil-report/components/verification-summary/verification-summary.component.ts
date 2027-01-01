import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, input, output } from '@angular/core';

export type VerificationFilterTab = 'all' | 'extracted' | 'missing' | 'needs_review' | 'modified';

@Component({
  imports: [LocalizePipe],
  selector: 'app-verification-summary',
  standalone: true,
  template: `
    <div class="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 text-center sm:grid-cols-5">
      <div>
        <p class="font-display text-xl font-bold text-[#17251B]">{{ totalCount() }}</p>
        <p class="text-xs text-[#64748B]">{{ 'Total Registered' | localize }}</p>
      </div>
      <div>
        <p class="font-display text-xl font-bold text-[#166534]">{{ extractedCount() }}</p>
        <p class="text-xs text-[#64748B]">{{ 'Extracted' | localize }}</p>
      </div>
      <div>
        <p class="font-display text-xl font-bold text-[#64748B]">{{ missingCount() }}</p>
        <p class="text-xs text-[#64748B]">{{ 'Missing' | localize }}</p>
      </div>
      <div>
        <p class="font-display text-xl font-bold text-[#D97706]">{{ needsReviewCount() }}</p>
        <p class="text-xs text-[#64748B]">{{ 'Needs Review' | localize }}</p>
      </div>
      <div class="col-span-2 sm:col-span-1">
        <p class="font-display text-xl font-bold text-[#2563EB]">{{ modifiedCount() }}</p>
        <p class="text-xs text-[#64748B]">{{ 'Modified / Manual' | localize }}</p>
      </div>
    </div>

    <div class="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="{{ 'Filter soil parameters' | localize }}">
      @for (tab of filterTabs; track tab.id) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="activeFilter() === tab.id"
          (click)="filterChanged.emit(tab.id)"
          class="min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors"
          [class]="
            activeFilter() === tab.id
              ? 'bg-[#166534] text-white'
              : 'border border-[#E2E8E0] bg-white text-[#64748B] hover:bg-[#F0FDF4]'
          "
        >
          {{ tab.label | localize }}
        </button>
      }
    </div>
  `,
})
export class VerificationSummaryComponent {
  readonly totalCount = input.required<number>();
  readonly extractedCount = input.required<number>();
  readonly missingCount = input.required<number>();
  readonly needsReviewCount = input.required<number>();
  readonly modifiedCount = input.required<number>();
  readonly activeFilter = input.required<VerificationFilterTab>();

  readonly filterChanged = output<VerificationFilterTab>();

  readonly filterTabs: readonly { id: VerificationFilterTab; label: string }[] = [
    { id: 'all', label: 'All Parameters' },
    { id: 'extracted', label: 'Extracted' },
    { id: 'missing', label: 'Missing' },
    { id: 'needs_review', label: 'Needs Review' },
    { id: 'modified', label: 'Modified' },
  ];
}
