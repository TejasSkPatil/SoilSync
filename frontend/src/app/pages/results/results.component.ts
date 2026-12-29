import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="rounded-2xl border border-[#166534]/15 bg-white p-6 shadow-sm sm:p-8">
        <span class="inline-flex rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#166534]">
          Phase 2 Feature
        </span>
        <h1 class="mt-4 font-display text-2xl font-bold text-[#1F2937] sm:text-3xl">
          Fertilizer Recommendations
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/75 sm:text-base">
          Detailed fertilizer dosage, application schedule, and soil health insights will appear here in Phase 2.
        </p>
        <div class="mt-6">
          <a
            routerLink="/"
            class="inline-flex items-center rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Back to Home
          </a>
        </div>
      </div>
    </section>
  `,
})
export class ResultsComponent {}
