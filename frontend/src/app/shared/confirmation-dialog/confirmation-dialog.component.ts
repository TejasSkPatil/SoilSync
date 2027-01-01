import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input, output } from '@angular/core';

@Component({
  imports: [LocalizePipe],
  selector: 'app-confirmation-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title() | localize"
      >
        <div class="w-full max-w-md rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-xl">
          <h3 class="font-display text-lg font-bold text-[#17251B]">{{ title() | localize }}</h3>
          <p class="mt-2 text-sm text-[#64748B]">{{ message() | localize }}</p>
          <div class="mt-6 flex justify-end gap-3">
            <button
              type="button"
              (click)="cancelled.emit()"
              class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-medium text-[#17251B] hover:bg-gray-50"
            >
              {{ cancelLabel() | localize }}
            </button>
            <button
              type="button"
              (click)="confirmed.emit()"
              class="min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white"
              [class]="destructive() ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#166534] hover:bg-[#14532D]'"
            >
              {{ confirmLabel() | localize }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmationDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirm Action');
  readonly message = input('Are you sure you want to continue?');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly destructive = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
