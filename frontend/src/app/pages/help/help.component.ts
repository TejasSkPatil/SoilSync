import { LanguageService } from '../../core/i18n/language.service';
import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, inject, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent, SectionHeaderComponent } from '../../shared';

interface HelpEntry {
  category: string;
  question: string;
  answer: string;
}

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [LocalizePipe, FormsModule, SectionHeaderComponent, IconComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <app-section-header
        align="left"
        eyebrow="{{ 'Help & FAQ' | localize }}"
        title="{{ 'Farmer Guide & Frequently Asked Questions' | localize }}"
        subtitle="{{ 'Simple explanations of soil testing terms, units, and how to use SoilSync.' | localize }}"
      />

      <!-- Search & Category Filter -->
      <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]">
            <app-icon name="search" sizeClass="h-4 w-4" />
          </span>
          <input
            type="search"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="{{ 'Search topics (e.g., NPK, pH, units, privacy)...' | localize }}"
            aria-label="{{ 'Search help topics' | localize }}"
            class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white pl-10 pr-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
          />
        </div>
        <select
          [ngModel]="selectedCategory()"
          (ngModelChange)="selectedCategory.set($event)"
          aria-label="{{ 'Filter by category' | localize }}"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
        >
          <option value="All">{{ 'All Categories' | localize }}</option>
          @for (cat of categories; track cat) {
            <option [value]="cat">{{ cat | localize }}</option>
          }
        </select>
      </div>

      <!-- FAQ List -->
      <div class="mt-6 space-y-4">
        @for (item of filteredItems(); track item.question) {
          <article
            [id]="item.category === 'Privacy and Data Handling' ? 'privacy' : null"
            class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm"
          >
            <span class="inline-block rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
              {{ item.category | localize }}
            </span>
            <h2 class="mt-2 font-display text-base font-bold text-[#17251B] sm:text-lg">
              {{ item.question | localize }}
            </h2>
            <p class="mt-1.5 text-sm leading-relaxed text-[#64748B]">
              {{ item.answer | localize }}
            </p>
          </article>
        } @empty {
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-8 text-center text-sm text-[#64748B]">
            {{ 'No help topics matched your search. Try clearing the search box or choosing &quot;All Categories&quot;.' | localize }}
          </div>
        }
      </div>
    </section>
  `,
})
export class HelpComponent {
  private readonly language = inject(LanguageService);
  readonly searchQuery = signal('');
  readonly selectedCategory = signal('All');

  readonly categories = [
    'Getting Started',
    'Uploading Soil Reports',
    'Understanding Soil Parameters',
    'Fertilizer Recommendations',
    'Measurement Units',
    'Privacy and Data Handling',
    'Common Errors',
  ] as const;

  readonly entries: readonly HelpEntry[] = [
    {
      category: 'Getting Started',
      question: 'How do I start a soil analysis?',
      answer:
        'Click "Start Analysis" in the top bar. You can upload a PDF or photo of your Soil Health Card, or choose "Enter soil values manually" if you prefer typing the readings yourself.',
    },
    {
      category: 'Uploading Soil Reports',
      question: 'Which file formats and sizes are accepted?',
      answer:
        'SoilSync accepts PDF, JPG, JPEG, and PNG files up to 10 MB. Empty or unsupported files are rejected immediately with a clear error message.',
    },
    {
      category: 'Understanding Soil Parameters',
      question: 'What do NPK, Soil pH, and Organic Carbon mean?',
      answer:
        'NPK stands for Nitrogen (N), Phosphorus (P), and Potassium (K)—the three primary nutrients crops need most. Soil pH (0–14) shows whether soil is acidic (<6.5), neutral (6.5–7.5), or alkaline (>7.5). Organic Carbon (%) reflects soil organic matter and fertility.',
    },
    {
      category: 'Understanding Soil Parameters',
      question: 'Where do I find nutrient values and what if some are missing?',
      answer:
        'Look at the nutrient table on your Soil Health Card or lab sheet. If a micronutrient like Boron or Copper is not listed on your report, leave it blank—optional fields are not required.',
    },
    {
      category: 'Measurement Units',
      question: 'Why does SoilSync ask me to confirm units like kg/ha vs ppm?',
      answer:
        'Different laboratories report Phosphorus and Potassium in kg/ha, kg/acre, ppm, or mg/kg, and may report elemental P/K or P₂O₅/K₂O. Preserving your exact unit prevents calculation mistakes.',
    },
    {
      category: 'Fertilizer Recommendations',
      question: 'How do I enter my farmland area?',
      answer:
        'In Question 2 of the questionnaire, enter your numeric plot size and choose either Acres or Hectares.',
    },
    {
      category: 'Privacy and Data Handling',
      question: 'How is my soil report data handled?',
      answer:
        'SoilSync uses external services to read uploaded reports. After you confirm, it shares your verified readings and farm details to prepare a proposal. SoilSync stores the analysis temporarily for chat and PDF export. You can save it to your report history.',
    },
    {
      category: 'Common Errors',
      question: 'What should I do if a value on my report looks wrong?',
      answer:
        'On the Verify Soil Parameters page, click any parameter field to edit its value or unit, or use the restore button to revert to the original value.',
    },
  ];

  readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.entries.filter((item) => {
      const matchesCat = cat === 'All' || item.category === cat;
      const matchesQuery =
        !q ||
        [item.question, item.answer, item.category].some(text =>
          this.language.localize(text).toLowerCase().includes(q)) ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  });
}
