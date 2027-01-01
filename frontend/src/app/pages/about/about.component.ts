import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SectionHeaderComponent } from '../../shared';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [LocalizePipe, RouterLink, SectionHeaderComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <app-section-header
        align="left"
        eyebrow="{{ 'About SoilSync' | localize }}"
        title="{{ 'Science-Backed Soil Guidance for Indian Farmers' | localize }}"
        subtitle="{{ 'SoilSync bridges the gap between laboratory soil test numbers and practical, stage-wise fertilizer decisions.' | localize }}"
      />

      <div class="mt-8 space-y-6">
        <article class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <h2 class="font-display text-xl font-bold text-[#166534]">{{ 'Why Soil Testing Matters' | localize }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
            {{ 'Many farmers apply standard fertilizer doses without knowing what nutrients are already present in their soil. Over-applying urea or DAP increases input costs and harms long-term soil health, while under-applying limits crop yield.' | localize }}
          </p>
        </article>

        <article class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <h2 class="font-display text-xl font-bold text-[#166534]">{{ 'How SoilSync Works' | localize }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
            {{ 'SoilSync reads your uploaded report. After you verify the readings and confirm your farm details, SoilSync proposes fertilizers for your crop and answers follow-up questions.' | localize }}
          </p>
        </article>

        <article class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <h2 class="font-display text-xl font-bold text-[#166534]">{{ 'Current Scope & Limitations' | localize }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-[#64748B] sm:text-base">
            {{ 'AI estimates depend on accurate readings and field details. Check the proposed products, rates and timing with a local agronomist before use.' | localize }}
          </p>
        </article>

        <div class="flex flex-wrap gap-3 pt-2">
          <a
            routerLink="/upload"
            class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            {{ 'Start Soil Analysis' | localize }}
          </a>
          <a
            routerLink="/help"
            class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-5 py-2.5 text-sm font-semibold text-[#17251B] hover:bg-[#F0FDF4]"
          >
            {{ 'Read Help & FAQ' | localize }}
          </a>
        </div>
      </div>
    </section>
  `,
})
export class AboutComponent {}
