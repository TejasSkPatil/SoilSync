import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SectionHeaderComponent } from '../../shared';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, SectionHeaderComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <app-section-header
        align="left"
        eyebrow="About SoilSync"
        title="Science-Backed Soil Guidance for Indian Farmers"
        subtitle="SoilSync bridges the gap between laboratory soil test numbers and practical, stage-wise fertilizer decisions."
      />

      <div class="mt-8 space-y-6">
        <article class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <h2 class="font-display text-xl font-bold text-[#166534]">Why Soil Testing Matters</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
            Many farmers apply standard fertilizer doses without knowing what nutrients are already present in their soil. Over-applying urea or DAP increases input costs and harms long-term soil health, while under-applying limits crop yield.
          </p>
        </article>

        <article class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <h2 class="font-display text-xl font-bold text-[#166534]">How SoilSync Works</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
            SoilSync combines three complementary layers: Google Gemini AI for reading diverse soil report formats and explaining results in plain language, a Scikit-learn machine learning service for agronomic pattern modeling, and a verified agricultural calculation engine.
          </p>
        </article>

        <article class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <h2 class="font-display text-xl font-bold text-[#166534]">Current Scope &amp; Limitations</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
            In Phase 3, the complete frontend workflow—report upload preview, manual entry, parameter verification, 12-step questionnaire, charts, and print-ready results—is implemented. Live Gemini report extraction (Phase 4), ML model training, and MongoDB report persistence (Phase 8) are scheduled for upcoming phases.
          </p>
        </article>

        <div class="flex flex-wrap gap-3 pt-2">
          <a
            routerLink="/upload"
            class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Start Soil Analysis
          </a>
          <a
            routerLink="/help"
            class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-5 py-2.5 text-sm font-semibold text-[#17251B] hover:bg-[#F0FDF4]"
          >
            Read Help &amp; FAQ
          </a>
        </div>
      </div>
    </section>
  `,
})
export class AboutComponent {}
