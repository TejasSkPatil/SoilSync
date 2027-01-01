import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [LocalizePipe, RouterLink],
  template: `
    <a
      routerLink="/"
      class="inline-flex items-center gap-2.5 text-[#166534] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded-lg"
    >
      <span
        class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534] shadow-sm"
        aria-hidden="true"
      >
        <svg
          class="h-6 w-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      </span>
      <div class="flex flex-col">
        <span class="font-display text-lg font-bold leading-tight tracking-tight text-[#166534]">
          {{ appName() }}
        </span>
        @if (showSubtitle()) {
          <span class="text-[11px] font-medium text-[#92400E]">
            {{ subtitle() | localize }}
          </span>
        }
      </div>
    </a>
  `,
})
export class BrandLogoComponent {
  readonly appName = input('SoilSync');
  readonly subtitle = input('Smart Soil Care');
  readonly showSubtitle = input(true);
}
