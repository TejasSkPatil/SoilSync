import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [LocalizePipe, RouterLink],
  template: `
    <section class="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
      <div class="rounded-2xl border border-[#92400E]/20 bg-white p-8 shadow-sm">
        <p class="font-display text-4xl font-bold text-[#92400E]">404</p>
        <h1 class="mt-3 font-display text-2xl font-bold text-[#1F2937]">
          {{ 'Page Not Found' | localize }}
        </h1>
        <p class="mt-2 text-sm text-[#1F2937]/75">
          {{ 'The page you are looking for does not exist or has moved.' | localize }}
        </p>
        <a
          routerLink="/"
          class="mt-6 inline-flex items-center rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
        >
          {{ 'Return Home' | localize }}
        </a>
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
