import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-demo-banner',
  standalone: true,
  imports: [LocalizePipe, IconComponent],
  template: `
    <div
      role="status"
      class="no-print mb-6 flex flex-col gap-2 rounded-2xl border border-[#D97706]/30 bg-amber-50/90 px-4 py-3 text-sm text-[#92400E] sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex items-start gap-2.5 sm:items-center">
        <app-icon name="info" sizeClass="h-5 w-5 shrink-0 mt-0.5 sm:mt-0" />
        <div>
          <span class="mr-2 inline-flex items-center rounded-full bg-[#92400E] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
            {{ 'Demo Mode' | localize }}
          </span>
          <span>{{ message() | localize }}</span>
        </div>
      </div>
    </div>
  `,
})
export class DemoBannerComponent {
  readonly message = input(
    'Showing illustrative sample data only. Live AI extraction and personalized fertilizer calculations are scheduled for Phase 4+.'
  );
}
