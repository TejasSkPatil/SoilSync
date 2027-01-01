import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { KEY_FEATURES, SUPPORTED_CROPS, WORKFLOW_STEPS } from '../../core';
import { HealthService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { IconComponent, SectionHeaderComponent, StatusBadgeComponent } from '../../shared';

interface HomeFaqItem {
  question: string;
  answer: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [LocalizePipe, RouterLink, StatusBadgeComponent, SectionHeaderComponent, IconComponent],
  template: `
    <!-- Section 1: Hero -->
    <section class="bg-gradient-to-b from-[#DCFCE7]/45 to-[#F8FAF5] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div class="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
        <div>
          <span class="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3.5 py-1 text-xs font-semibold text-[#166534]">
            {{ 'AI-Powered Soil Intelligence' | localize }}
          </span>
          <h1 class="mt-4 font-display text-3xl font-bold tracking-tight text-[#17251B] sm:text-4xl lg:text-5xl">
            {{ 'Understand Your Soil.' | localize }}
            <span class="block text-[#166534]">{{ 'Grow Better Crops.' | localize }}</span>
          </h1>
          <p class="mt-4 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg">
            {{ 'Upload your soil testing report and discover personalized fertilizer recommendations based on your soil health, crop, and farming conditions.' | localize }}
          </p>

          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a
              routerLink="/upload"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#166534] px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
            >
              {{ 'Analyze My Soil' | localize }}
              <app-icon name="chevron-right" sizeClass="h-5 w-5" />
            </a>
            <a
              href="#how-it-works"
              class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-5 py-3.5 text-base font-medium text-[#166534] shadow-sm transition-colors hover:bg-[#F0FDF4]"
            >
              {{ 'How It Works' | localize }}
            </a>
          </div>
        </div>

        <!-- Hero Visual & Illustrative Preview -->
        <div class="relative">
          <div class="overflow-hidden rounded-2xl border border-[#E2E8E0] bg-white shadow-md">
            <img
              src="assets/images/hero-farmland.jpg"
              alt="{{ 'Indian farmer hands holding rich dark soil and a healthy green seedling' | localize }}"
              class="h-64 w-full object-cover sm:h-80"
            />
            <div class="border-t border-[#E2E8E0] bg-white p-5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
                  {{ 'Illustrative Sample Preview' | localize }}
                </span>
                <span class="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                  {{ 'Sample Only' | localize }}
                </span>
              </div>
              <div class="mt-3 grid grid-cols-4 gap-2 text-center">
                <div class="rounded-xl bg-[#F8FAF5] p-2.5 border border-[#E2E8E0]">
                  <p class="text-[11px] text-[#64748B]">pH</p>
                  <p class="mt-0.5 font-display text-sm font-bold text-[#17251B]">6.8</p>
                </div>
                <div class="rounded-xl bg-[#F8FAF5] p-2.5 border border-[#E2E8E0]">
                  <p class="text-[11px] text-[#64748B]">N</p>
                  <p class="mt-0.5 font-display text-sm font-bold text-[#D97706]">195</p>
                </div>
                <div class="rounded-xl bg-[#F8FAF5] p-2.5 border border-[#E2E8E0]">
                  <p class="text-[11px] text-[#64748B]">P</p>
                  <p class="mt-0.5 font-display text-sm font-bold text-[#166534]">18</p>
                </div>
                <div class="rounded-xl bg-[#F8FAF5] p-2.5 border border-[#E2E8E0]">
                  <p class="text-[11px] text-[#64748B]">K</p>
                  <p class="mt-0.5 font-display text-sm font-bold text-[#166534]">210</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 2: How It Works -->
    <section id="how-it-works" class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <app-section-header
        eyebrow="{{ 'Simple 4-Step Workflow' | localize }}"
        title="{{ 'How SoilSync Works' | localize }}"
        subtitle="{{ 'From soil test report to a clear, stage-wise fertilizer plan.' | localize }}"
      />

      <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        @for (step of workflowSteps; track step.stepNumber) {
          <article class="relative rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div class="flex items-center justify-between">
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                <app-icon [name]="stepIcons[step.stepNumber - 1]" sizeClass="h-5 w-5" />
              </span>
              <span class="font-display text-xs font-bold text-[#92400E]">
                {{ 'STEP' | localize }} {{ step.stepNumber }}
              </span>
            </div>
            <h3 class="mt-4 font-display text-lg font-bold text-[#17251B]">
              {{ step.title | localize }}
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-[#64748B]">
              {{ step.description | localize }}
            </p>
          </article>
        }
      </div>
    </section>

    <!-- Section 3: Key Features -->
    <section class="border-y border-[#E2E8E0] bg-white py-16">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <app-section-header
          eyebrow="{{ 'Platform Capabilities' | localize }}"
          title="{{ 'Key Features' | localize }}"
          subtitle="{{ 'From verified soil readings to a fertilizer plan for your field.' | localize }}"
        />

        <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (feature of keyFeatures; track feature.title) {
            <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-6">
              <div class="flex items-center justify-between">
                <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                  <app-icon [name]="feature.icon" sizeClass="h-5 w-5" />
                </span>
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  [class]="
                    feature.status === 'available'
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-amber-100 text-[#92400E]'
                  "
                >
                  {{ (feature.status === 'available' ? 'UI Available' : 'Backend Planned') | localize }}
                </span>
              </div>
              <h3 class="mt-4 font-display text-lg font-bold text-[#17251B]">
                {{ feature.title | localize }}
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-[#64748B]">
                {{ feature.description | localize }}
              </p>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Section 4: Supported Crops -->
    <section class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <app-section-header
        eyebrow="{{ 'Target Crop Coverage' | localize }}"
        title="{{ 'Supported Crops' | localize }}"
        subtitle="{{ 'Primary Indian crops targeted for SoilSync recommendation workflows.' | localize }}"
      />

      <div class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        @for (crop of crops; track crop.id) {
          <article class="overflow-hidden rounded-2xl border border-[#E2E8E0] bg-white shadow-sm">
            <img
              [src]="crop.imagePath"
              [alt]="crop.name | localize"
              loading="lazy"
              class="h-36 w-full object-cover"
            />
            <div class="p-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display text-base font-bold text-[#17251B]">{{ crop.name | localize }}</h3>
                <span class="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-semibold text-[#166534]">
                  {{ 'Supported' | localize }}
                </span>
              </div>
              <p class="mt-1 text-xs text-[#64748B]">{{ crop.localName | localize }} &bull; {{ crop.seasonHint | localize }}</p>
            </div>
          </article>
        }
      </div>
    </section>

    <!-- Section 5: Sample Analysis Preview -->
    <section class="border-y border-[#E2E8E0] bg-[#F0FDF4]/60 py-16">
      <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
          <div class="flex flex-col justify-between gap-4 border-b border-[#E2E8E0] pb-5 sm:flex-row sm:items-center">
            <div>
              <span class="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-[#92400E]">
                {{ 'Illustrative Sample Report (Demo Mode)' | localize }}
              </span>
              <h2 class="mt-2 font-display text-2xl font-bold text-[#17251B]">
                {{ 'Sample Soil Analysis Preview' | localize }}
              </h2>
              <p class="mt-1 text-sm text-[#64748B]">
                {{ 'Example layout for Wheat (Rabi) on 2.5 Acres using demonstration soil readings.' | localize }}
              </p>
            </div>
            <button
              type="button"
              (click)="openSampleResults()"
              class="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              {{ 'View Full Sample Results' | localize }}
              <app-icon name="chevron-right" sizeClass="h-4 w-4" />
            </button>
          </div>

          <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
              <p class="text-xs font-medium text-[#64748B]">{{ 'Soil pH' | localize }}</p>
              <p class="mt-1 font-display text-2xl font-bold text-[#17251B]">6.8 <span class="text-xs font-normal text-[#64748B]">pH</span></p>
              <span class="mt-2 inline-block rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">{{ 'Adequate' | localize }}</span>
            </div>
            <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
              <p class="text-xs font-medium text-[#64748B]">{{ 'Nitrogen (N)' | localize }}</p>
              <p class="mt-1 font-display text-2xl font-bold text-[#17251B]">195 <span class="text-xs font-normal text-[#64748B]">kg/ha</span></p>
              <span class="mt-2 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">{{ 'Low' | localize }}</span>
            </div>
            <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
              <p class="text-xs font-medium text-[#64748B]">{{ 'Phosphorus (P)' | localize }}</p>
              <p class="mt-1 font-display text-2xl font-bold text-[#17251B]">18 <span class="text-xs font-normal text-[#64748B]">kg/ha</span></p>
              <span class="mt-2 inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">{{ 'Moderate' | localize }}</span>
            </div>
            <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
              <p class="text-xs font-medium text-[#64748B]">{{ 'Potassium (K)' | localize }}</p>
              <p class="mt-1 font-display text-2xl font-bold text-[#17251B]">210 <span class="text-xs font-normal text-[#64748B]">kg/ha</span></p>
              <span class="mt-2 inline-block rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">{{ 'Adequate' | localize }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 6: Frequently Asked Questions -->
    <section class="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <app-section-header
        eyebrow="{{ 'Common Questions' | localize }}"
        title="{{ 'Frequently Asked Questions' | localize }}"
        subtitle="{{ 'Honest answers reflecting what SoilSync currently supports.' | localize }}"
      />

      <div class="mt-8 space-y-3">
        @for (item of faqs; track item.question; let idx = $index) {
          <div class="rounded-2xl border border-[#E2E8E0] bg-white">
            <button
              type="button"
              (click)="toggleFaq(idx)"
              [attr.aria-expanded]="openFaqIndex() === idx"
              class="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-semibold text-[#17251B] sm:text-base"
            >
              <span>{{ item.question | localize }}</span>
              <span class="text-lg font-bold text-[#166534]">
                {{ openFaqIndex() === idx ? '−' : '+' }}
              </span>
            </button>
            @if (openFaqIndex() === idx) {
              <div class="border-t border-[#E2E8E0] px-5 py-4 text-sm leading-relaxed text-[#64748B]">
                {{ item.answer | localize }}
              </div>
            }
          </div>
        }
      </div>
    </section>

    <!-- Section 7: Final Call to Action + Live Service Strip -->
    <section class="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
      <div class="rounded-2xl bg-[#166534] px-6 py-10 text-center text-white shadow-md sm:px-12">
        <h2 class="font-display text-2xl font-bold sm:text-3xl">
          {{ 'Ready to understand your soil?' | localize }}
        </h2>
        <p class="mx-auto mt-2 max-w-xl text-sm text-[#DCFCE7] sm:text-base">
          {{ 'Upload your soil testing report or enter values manually to walk through the complete analysis workflow.' | localize }}
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <a
            routerLink="/upload"
            class="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#166534] hover:bg-[#DCFCE7]"
          >
            {{ 'Start Soil Analysis' | localize }}
            <app-icon name="chevron-right" sizeClass="h-4 w-4" />
          </a>
          <a
            routerLink="/manual-entry"
            class="inline-flex min-h-[44px] items-center rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            {{ 'Enter Values Manually' | localize }}
          </a>
        </div>
      </div>

      <!-- Live System Connectivity Strip -->
      <div class="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E2E8E0] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h3 class="font-display text-sm font-semibold text-[#17251B]">
            {{ 'Platform Service Status' | localize }}
          </h3>
          <p class="text-xs text-[#64748B]">
            {{ 'Live connectivity check for backend, database, and ML services.' | localize }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <app-status-badge
            [label]="('Backend' | localize) + ': ' + (backendStatus() | localize)"
            [state]="backendStatus() === 'ok' ? 'ok' : 'error'"
          />
          <app-status-badge
            [label]="('Database' | localize) + ': ' + (dbStatus() | localize)"
            [state]="dbStatus() === 'connected' ? 'ok' : 'warn'"
          />
          <app-status-badge
            [label]="('ML Service' | localize) + ': ' + (mlStatus() | localize)"
            [state]="mlStatus() === 'ok' ? 'ok' : 'warn'"
          />
        </div>
      </div>
    </section>
  `,
})
export class HomeComponent implements OnInit {
  private readonly healthService = inject(HealthService);
  private readonly analysisState = inject(AnalysisStateService);
  private readonly router = inject(Router);

  readonly workflowSteps = WORKFLOW_STEPS;
  readonly keyFeatures = KEY_FEATURES;
  readonly crops = SUPPORTED_CROPS;
  readonly stepIcons = ['upload', 'check-circle', 'sprout', 'calendar'];

  readonly backendStatus = signal<string>('checking');
  readonly dbStatus = signal<string>('checking');
  readonly mlStatus = signal<string>('checking');
  readonly openFaqIndex = signal<number | null>(0);

  readonly faqs: readonly HomeFaqItem[] = [
    {
      question: 'What is SoilSync?',
      answer:
        'SoilSync is an AI-assisted soil analysis and fertilizer recommendation platform designed for Indian farmers to turn Soil Health Card or lab reports into clear, crop-specific nutrient plans.',
    },
    {
      question: 'Do I need a soil testing report?',
      answer:
        'Having a Soil Health Card or lab report gives the best accuracy, but you can also enter soil values manually or explore the sample report demonstration.',
    },
    {
      question: 'Can I enter soil values manually?',
      answer:
        'Yes. The Manual Soil Entry page lets you enter Nitrogen, Phosphorus, Potassium, Soil pH, Organic Carbon, EC, and optional micronutrients while keeping your original units.',
    },
    {
      question: 'Which crops are supported?',
      answer:
        'The questionnaire includes maize, wheat, rice, soybean and cotton.',
    },
    {
      question: 'How are recommendations generated?',
      answer:
        'SoilSync uses your verified readings and farm details to suggest fertilizer products and timing. SoilSync converts proposed rates to your field area. Confirm estimates with an agronomist before use.',
    },
    {
      question: 'Is my soil report stored?',
      answer:
        'SoilSync uses external services to process uploaded reports and field details. SoilSync temporarily stores analyses for chat and PDF export. You can save reports to your history.',
    },
    {
      question: 'Can I download my analysis?',
      answer:
        'You can print or save a print-ready copy directly from your browser on the Results page. Server-generated PDF downloads will be added in Phase 8.',
    },
  ];

  ngOnInit(): void {
    this.healthService.getBackendHealth().subscribe((res) => {
      this.backendStatus.set(res.status);
    });
    this.healthService.getDatabaseHealth().subscribe((res) => {
      this.dbStatus.set(res.connected ? 'connected' : res.status);
    });
    this.healthService.getMlHealth().subscribe((res) => {
      this.mlStatus.set(res.reachable ? res.status : 'unreachable');
    });
  }

  toggleFaq(index: number): void {
    this.openFaqIndex.update((current) => (current === index ? null : index));
  }

  openSampleResults(): void {
    this.analysisState.loadSampleAnalysisResult();
    this.router.navigate(['/results']);
  }
}
