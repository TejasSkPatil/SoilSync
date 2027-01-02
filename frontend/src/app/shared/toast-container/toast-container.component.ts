import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  imports: [LocalizePipe],
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div
      aria-live="polite"
      class="no-print fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg"
          [class]="toastClasses(toast.type)"
        >
          <p class="font-medium">{{ toast.message | localize }}</p>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold opacity-75 hover:opacity-100"
            aria-label="{{ 'Dismiss notification' | localize }}"
          >
            &times;
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  toastClasses(type: 'info' | 'success' | 'warning' | 'error'): string {
    switch (type) {
      case 'success':
        return 'border-[#22C55E]/40 bg-[#F0FDF4] text-[#166534]';
      case 'warning':
        return 'border-[#D97706]/40 bg-amber-50 text-[#92400E]';
      case 'error':
        return 'border-[#DC2626]/40 bg-red-50 text-[#DC2626]';
      default:
        return 'border-[#2563EB]/30 bg-blue-50 text-[#2563EB]';
    }
  }
}
