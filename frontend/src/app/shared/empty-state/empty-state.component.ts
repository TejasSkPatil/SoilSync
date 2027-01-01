import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [LocalizePipe, IconComponent],
  template: `
    <div class="rounded-2xl border border-dashed border-[#E2E8E0] bg-white p-8 text-center sm:p-10">
      <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#166534]">
        <app-icon [name]="icon()" sizeClass="h-6 w-6" />
      </span>
      <h3 class="mt-4 font-display text-lg font-bold text-[#17251B]">{{ title() | localize }}</h3>
      <p class="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">{{ description() | localize }}</p>
      @if (actionLabel()) {
        <button
          type="button"
          (click)="action.emit()"
          class="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
        >
          {{ actionLabel() | localize }}
        </button>
      }
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('file-text');
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly actionLabel = input('');
  readonly action = output<void>();
}
