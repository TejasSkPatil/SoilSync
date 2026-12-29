import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HealthService } from '../../services/health.service';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <!-- Hero Section -->
    <section class="bg-gradient-to-b from-[#DCFCE7]/50 to-[#F8FAF5] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div class="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
        <div>
          <span class="inline-flex items-center gap-2 rounded-full bg-[#DCFCE7] px-3.5 py-1 text-xs font-semibold text-[#166534]">
            Built for Indian Agriculture
          </span>
          <h1 class="mt-4 font-display text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
            Understand Your Soil.
            <span class="text-[#166534]">Nourish Your Harvest.</span>
          </h1>
          <p class="mt-4 max-w-xl text-base leading-relaxed text-[#1F2937]/80 sm:text-lg">
            Upload your soil health card or lab report, verify key nutrient readings,
            answer a few simple crop questions, and receive clear, science-backed
            fertilizer guidance tailored to your field.
          </p>

          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a
              routerLink="/upload"
              class="inline-flex items-center gap-2 rounded-xl bg-[#166534] px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
            >
              Start Soil Analysis
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </a>
            <a
              href="#how-it-works"
              class="inline-flex items-center rounded-xl border border-[#166534]/25 bg-white px-5 py-3.5 text-base font-medium text-[#166534] shadow-sm transition-colors hover:bg-[#DCFCE7]/40"
            >
              How It Works
            </a>
          </div>
        </div>

        <!-- Agricultural Illustration Card -->
        <div class="rounded-2xl border border-[#166534]/15 bg-white p-6 shadow-sm sm:p-8">
          <div class="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
                Soil Nutrient Overview
              </p>
              <h2 class="mt-1 font-display text-lg font-bold text-[#1F2937]">
                From Lab Report to Field Action
              </h2>
            </div>
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]" aria-hidden="true">
              <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22v-7" />
                <path d="M9 12c-3 0-5-2-5-5 3 0 5 2 5 5Z" />
                <path d="M15 12c3 0 5-2 5-5-3 0-5 2-5 5Z" />
                <path d="M12 15c0-4 2-7 5-8-1 4-2 6-5 8Z" />
              </svg>
            </span>
          </div>

          <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div class="rounded-xl bg-[#F8FAF5] p-3.5 border border-[#166534]/10">
              <p class="text-xs font-medium text-[#1F2937]/70">Nitrogen (N)</p>
              <p class="mt-1 font-semibold text-[#166534]">Extracted &amp; Verified</p>
            </div>
            <div class="rounded-xl bg-[#F8FAF5] p-3.5 border border-[#166534]/10">
              <p class="text-xs font-medium text-[#1F2937]/70">Phosphorus (P)</p>
              <p class="mt-1 font-semibold text-[#166534]">Balanced Dosage</p>
            </div>
            <div class="rounded-xl bg-[#F8FAF5] p-3.5 border border-[#166534]/10 col-span-2 sm:col-span-1">
              <p class="text-xs font-medium text-[#1F2937]/70">Potassium (K)</p>
              <p class="mt-1 font-semibold text-[#166534]">Crop-Matched</p>
            </div>
          </div>

          <div class="mt-5 rounded-xl bg-[#DCFCE7]/50 p-4 text-sm text-[#166534]">
            Combines Gemini AI document understanding, machine learning models, and verified agricultural calculation formulas.
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works Section -->
    <section id="how-it-works" class="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div class="text-center">
        <p class="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
          Simple 4-Step Process
        </p>
        <h2 class="mt-2 font-display text-2xl font-bold text-[#1F2937] sm:text-3xl">
          How SoilSync Works
        </h2>
        <p class="mx-auto mt-2 max-w-2xl text-sm text-[#1F2937]/75 sm:text-base">
          Designed for clarity and ease of use on any mobile phone or computer.
        </p>
      </div>

      <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <article class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] font-display text-sm font-bold text-[#166534]">
            1
          </span>
          <h3 class="mt-4 font-display text-lg font-semibold text-[#1F2937]">
            Upload Soil Report
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/75">
            Upload a photo or PDF of your Soil Health Card or laboratory soil test report.
          </p>
        </article>

        <article class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] font-display text-sm font-bold text-[#166534]">
            2
          </span>
          <h3 class="mt-4 font-display text-lg font-semibold text-[#1F2937]">
            Verify Parameters
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/75">
            Review and confirm extracted pH, organic carbon, N, P, K, and micronutrient values.
          </p>
        </article>

        <article class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] font-display text-sm font-bold text-[#166534]">
            3
          </span>
          <h3 class="mt-4 font-display text-lg font-semibold text-[#1F2937]">
            Answer Field Questions
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/75">
            Share your planned crop, farm area, irrigation method, and regional growing conditions.
          </p>
        </article>

        <article class="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-sm">
          <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] font-display text-sm font-bold text-[#166534]">
            4
          </span>
          <h3 class="mt-4 font-display text-lg font-semibold text-[#1F2937]">
            Get Fertilizer Plan
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/75">
            Receive practical, verified fertilizer quantities and application timing for your crop.
          </p>
        </article>
      </div>
    </section>

    <!-- Key Features Section -->
    <section class="bg-white py-14 border-t border-gray-100">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div class="text-center">
          <p class="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
            Built for Accuracy &amp; Trust
          </p>
          <h2 class="mt-2 font-display text-2xl font-bold text-[#1F2937] sm:text-3xl">
            Key Features
          </h2>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-3">
          <div class="rounded-2xl bg-[#F8FAF5] p-6 border border-[#166534]/10">
            <h3 class="font-display text-lg font-semibold text-[#166534]">
              AI Report Extraction
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/80">
              Reads diverse Indian soil testing formats and lets farmers verify every number before calculation.
            </p>
          </div>

          <div class="rounded-2xl bg-[#F8FAF5] p-6 border border-[#166534]/10">
            <h3 class="font-display text-lg font-semibold text-[#166534]">
              Verified Nutrient Engine
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/80">
              Combines machine learning insights with deterministic agricultural formulas to prevent over-fertilization.
            </p>
          </div>

          <div class="rounded-2xl bg-[#F8FAF5] p-6 border border-[#166534]/10">
            <h3 class="font-display text-lg font-semibold text-[#166534]">
              Farmer-First Experience
            </h3>
            <p class="mt-2 text-sm leading-relaxed text-[#1F2937]/80">
              Clean mobile-friendly interface with clear guidance and saved analysis history for future seasons.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Live System Connectivity Strip -->
    <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#166534]/15 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h3 class="font-display text-sm font-semibold text-[#1F2937]">
            Platform Service Status
          </h3>
          <p class="text-xs text-[#1F2937]/65">
            Live connectivity check for backend, database, and ML services.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <app-status-badge
            [label]="'Backend: ' + backendStatus()"
            [state]="backendStatus() === 'ok' ? 'ok' : 'error'"
          />
          <app-status-badge
            [label]="'Database: ' + dbStatus()"
            [state]="dbStatus() === 'connected' ? 'ok' : 'warn'"
          />
          <app-status-badge
            [label]="'ML Service: ' + mlStatus()"
            [state]="mlStatus() === 'ok' ? 'ok' : 'warn'"
          />
        </div>
      </div>
    </section>
  `,
})
export class HomeComponent implements OnInit {
  private readonly healthService = inject(HealthService);

  readonly backendStatus = signal<string>('checking');
  readonly dbStatus = signal<string>('checking');
  readonly mlStatus = signal<string>('checking');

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
}
