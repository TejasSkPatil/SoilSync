import { FieldDetailsComponent } from '../../features/recommendations/components/field-details.component';
import { RecommendationApiService } from '../../features/recommendations/services/recommendation-api.service';
import { ResultChatComponent } from '../../features/recommendations/components/result-chat.component';
import { DatePipe, JsonPipe } from '@angular/common';
import { Component, Input, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { environment } from '../../../environments/environment';
import { DocumentDownloadService } from '../../features/documents/services/document-download.service';
import { PdfPreviewModalComponent } from '../../features/documents/components/pdf-preview-modal/pdf-preview-modal.component';
import { SaveReportDialogComponent } from '../../features/history/components/save-report-dialog/save-report-dialog.component';
import { ReportHistoryService } from '../../features/history/services/report-history.service';
import { NutrientRating } from '../../models';
import { RecommendationService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import {
  ChartContainerComponent,
  ConfirmationDialogComponent,
  DemoBannerComponent,
  IconComponent,
  ProgressStepperComponent,
} from '../../shared';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [
    FieldDetailsComponent,
    ResultChatComponent,
    DatePipe,
    JsonPipe,
    RouterLink,
    ProgressStepperComponent,
    DemoBannerComponent,
    ChartContainerComponent,
    ConfirmationDialogComponent,
    SaveReportDialogComponent,
    PdfPreviewModalComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper class="no-print" [currentStep]="4" />

      @if (!historicalMode && analysisState.pendingField(); as field) {
        <section class="rounded-2xl border border-green-200 bg-white p-6 shadow-sm" aria-live="polite">
          <h1 class="font-display text-2xl font-bold text-green-900">Gemini field analysis</h1>
          <p class="mt-4 ml-auto w-fit rounded-xl bg-green-800 px-4 py-3 text-white">
            Recommend fertilizer for my {{ field.farm.area.value }} {{ field.farm.area.unit }} field of {{ field.crop.type }}.
          </p>
          @if (planError()) {
            <p role="alert" class="my-4 text-amber-900">{{ planError() }}</p>
            <button type="button" class="rounded-xl bg-green-800 px-5 py-3 text-white" (click)="generatePlan()">Try again</button>
            <a routerLink="/questionnaire" class="ml-4 text-green-800 underline">Review details</a>
          } @else {
            <p class="mt-5 text-green-800">Gemini is analyzing your soil readings and farm details…</p>
          }
        </section>
      } @else if (unifiedResult(); as rec) {
        @if (!rec.actionable) {
          <div class="rounded-2xl border border-green-200 bg-white p-6 shadow-sm sm:p-8">
            @if (rec.provenance.selectionSource === 'gemini') {
              <p class="text-xs font-bold uppercase tracking-wider text-green-700">Gemini field analysis · AI estimate</p>
              <h1 class="mt-2 font-display text-2xl font-bold text-green-950 sm:text-3xl">
                Fertilizer recommendation for {{ rec.farmSummary.crop }}
              </h1>
              <p class="mt-2 text-sm text-slate-600">
                {{ rec.farmSummary.area.value }} {{ rec.farmSummary.area.unit }}
                @if (rec.farmSummary.location?.district) { · {{ rec.farmSummary.location?.district }} }
                @if (rec.farmSummary.location?.state) { · {{ rec.farmSummary.location?.state }} }
                @if (rec.farmSummary.season) { · {{ rec.farmSummary.season }} }
              </p>
              <article class="mt-4 rounded-xl bg-green-50 p-4 text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere]">
                @for (product of rec.agronomy.fertilizers; track product.productId) {
                  <div class="mb-3 rounded-xl border border-green-200 bg-white p-4">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <h3 class="font-display text-base font-bold text-green-950">{{ product.fertilizerName }} · {{ product.grade }}</h3>
                      <span class="rounded-lg bg-green-100 px-3 py-1 font-bold text-green-900">{{ product.totalFieldKg }} kg for this field</span>
                    </div>
                    <p class="mt-1 text-slate-600">{{ product.kgPerHectare }} kg/ha · {{ product.kgPerAcre }} kg/acre</p>
                    <p class="mt-3">{{ product.reason }}</p>
                    <p class="mt-2"><strong>Timing</strong> · {{ product.timing }}</p>
                    @if (product.method) { <p class="mt-2"><strong>Method</strong> · {{ product.method }}</p> }
                  </div>
                } @empty {
                  <p class="mb-3 font-semibold">Gemini could not estimate a reliable quantity from these readings.</p>
                }
                <p class="mt-2 whitespace-pre-line">{{ rec.explanation.summary }}</p>
                <ul class="mt-3 list-disc space-y-1 pl-5">
                  @for (point of rec.explanation.precautions; track $index) { <li>{{ point }}</li> }
                </ul>
                <p class="mt-3 font-medium text-amber-900">AI estimates can be wrong. Confirm products and rates with a local agronomist before applying fertilizer.</p>
              </article>
            } @else {
              <h1 class="font-display text-2xl font-bold">Soil analysis · {{ rec.status }}</h1>
              <p class="mt-2 text-sm text-slate-700">{{ rec.explanation.summary }}</p>
            }

            @if (rec.warnings.length > 0) {
              <div class="mt-6 space-y-2.5">
                @for (w of rec.warnings; track w.code + w.message) {
                  <div class="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-[#92400E]">
                    <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p class="font-semibold">{{ w.code }}</p>
                      <p class="text-xs">{{ w.message }}</p>
                    </div>
                  </div>
                }
              </div>
            }

            @if (!historicalMode && rec.analysisId) {
              <app-result-chat [analysisId]="rec.analysisId" />
            }

            @if (rec.explanation.sections?.length) {
              <app-field-details [result]="rec" />
            } @else if (rec.soilAnalysis.classifications.length > 0) {
              <div class="mt-6">
                <h2 class="font-display text-base font-bold text-[#17251B]">Verified soil readings</h2>
                <div class="mt-3 grid gap-3 sm:grid-cols-3">
                  @for (item of rec.soilAnalysis.classifications; track item.key) {
                    <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-3.5 text-sm">
                      <p class="font-semibold capitalize text-[#17251B]">{{ item.key }}</p>
                      <p class="mt-1 text-xs text-[#64748B]">
                        {{ item.value ?? 'N/A' }} {{ item.unit || '' }}
                        @if (item.classification) { <strong> · {{ item.classification }}</strong> }
                      </p>
                    </div>
                  }
                </div>
              </div>
            }

            <div class="mt-8 flex flex-wrap gap-3 border-t border-[#E2E8E0] pt-6">
              @if (!historicalMode && rec.analysisId) {
                @if (savedId(); as sid) {
                  <a
                    [routerLink]="['/history', sid]"
                    class="inline-flex min-h-[44px] items-center rounded-xl bg-[#DCFCE7] px-4 py-2 text-sm font-semibold text-[#166534]"
                  >
                    Saved &bull; View Report
                  </a>
                } @else {
                  <button
                    type="button"
                    (click)="openSaveDialog()"
                    class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
                  >
                    Save Report
                  </button>
                }
                <button
                  type="button"
                  (click)="downloadUnifiedPdf(rec)"
                  [disabled]="pdfGenerating()"
                  class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-50"
                >
                  {{ pdfGenerating() ? 'Preparing PDF...' : 'Download PDF' }}
                </button>
              }
              <a
                routerLink="/verify"
                class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50"
              >
                Edit Soil Details
              </a>
              <a
                routerLink="/questionnaire/review"
                class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#166534] hover:bg-[#F0FDF4]"
              >
                Edit Farming Details
              </a>
              @if (demoEnabled) {
                <button
                  type="button"
                  (click)="loadDemoResult()"
                  class="inline-flex min-h-[44px] items-center rounded-xl bg-[#92400E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#78350F]"
                >
                  View Sample Results (Demo Mode)
                </button>
              }
            </div>
          </div>
        } @else {
          <!-- Approved Actionable Unified Recommendation -->
          <header class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
            <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#166534]">
                    Verified Plan &bull; {{ rec.provenance.guidelineId }}
                  </span>
                  <span class="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#2563EB]">
                    Explanation: {{ rec.explanation.source === 'gemini' ? 'Gemini AI' : 'Deterministic Template' }}
                  </span>
                </div>
                <h1 class="mt-3 font-display text-2xl font-bold capitalize text-[#17251B] sm:text-3xl">
                  Fertilizer Plan: {{ rec.farmSummary.crop }}
                </h1>
                <p class="mt-1 text-sm text-[#64748B]">
                  Field Area: {{ rec.farmSummary.area.value }} {{ rec.farmSummary.area.unit }} ({{ rec.farmSummary.area.hectares }} ha)
                </p>
              </div>
              <div class="no-print flex flex-wrap gap-2">
                @if (!historicalMode && rec.analysisId) {
                  @if (savedId(); as sid) {
                    <a
                      [routerLink]="['/history', sid]"
                      class="inline-flex min-h-[44px] items-center rounded-xl bg-[#DCFCE7] px-4 py-2 text-sm font-semibold text-[#166534]"
                    >
                      Saved &bull; View Report
                    </a>
                  } @else {
                    <button
                      type="button"
                      (click)="openSaveDialog()"
                      class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
                    >
                      Save Report
                    </button>
                  }
                  <button
                    type="button"
                    (click)="previewUnifiedPdf(rec)"
                    [disabled]="pdfGenerating()"
                    class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-50"
                  >
                    Preview PDF
                  </button>
                  <button
                    type="button"
                    (click)="downloadUnifiedPdf(rec)"
                    [disabled]="pdfGenerating()"
                    class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-50"
                  >
                    {{ pdfGenerating() ? 'Preparing PDF...' : 'Download PDF' }}
                  </button>
                }
                <button
                  type="button"
                  (click)="printReport()"
                  class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B]"
                >
                  <app-icon name="printer" sizeClass="h-4 w-4" />
                  Print
                </button>
                @if (!historicalMode) {
                  <button
                    type="button"
                    (click)="confirmResetOpen.set(true)"
                    class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Start New Analysis
                  </button>
                }
              </div>
            </div>
          </header>

          <!-- Personalized Summary -->
          <section class="mt-8 rounded-2xl border border-[#166534]/20 bg-[#F0FDF4] p-6 shadow-sm">
            <h2 class="font-display text-lg font-bold text-[#166534]">Personalized Summary</h2>
            <p class="mt-2 text-sm leading-relaxed text-[#17251B]">{{ rec.explanation.summary }}</p>
          </section>

          @if (!historicalMode && rec.analysisId) {
            <app-result-chat [analysisId]="rec.analysisId" />
          }

          @if (rec.agronomy.nutrientRequirements; as req) {
            <section class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
              <h2 class="font-display text-xl font-bold text-[#17251B]">Nutrient Requirements (kg/ha)</h2>
              <div class="mt-4 overflow-x-auto">
                <table class="min-w-full divide-y divide-[#E2E8E0] text-left text-sm">
                  <thead class="bg-[#F8FAF5] text-xs font-semibold uppercase text-[#64748B]">
                    <tr>
                      <th class="px-4 py-3">Nutrient</th>
                      <th class="px-4 py-3">Baseline</th>
                      <th class="px-4 py-3">Credits</th>
                      <th class="px-4 py-3">Remaining</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#E2E8E0]">
                    <tr>
                      <td class="px-4 py-3 font-semibold">Nitrogen (N)</td>
                      <td class="px-4 py-3">{{ req.baseline.N }} kg/ha</td>
                      <td class="px-4 py-3">{{ req.previousCredits.N }} kg/ha</td>
                      <td class="px-4 py-3 font-bold text-[#166534]">{{ req.remaining.N }} kg/ha</td>
                    </tr>
                    <tr>
                      <td class="px-4 py-3 font-semibold">Phosphate (P₂O₅)</td>
                      <td class="px-4 py-3">{{ req.baseline.P2O5 }} kg/ha</td>
                      <td class="px-4 py-3">{{ req.previousCredits.P2O5 }} kg/ha</td>
                      <td class="px-4 py-3 font-bold text-[#166534]">{{ req.remaining.P2O5 }} kg/ha</td>
                    </tr>
                    <tr>
                      <td class="px-4 py-3 font-semibold">Potash (K₂O)</td>
                      <td class="px-4 py-3">{{ req.baseline.K2O }} kg/ha</td>
                      <td class="px-4 py-3">{{ req.previousCredits.K2O }} kg/ha</td>
                      <td class="px-4 py-3 font-bold text-[#166534]">{{ req.remaining.K2O }} kg/ha</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          }

          <section class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="font-display text-xl font-bold text-[#17251B]">Recommended Fertilizers</h2>
              <div class="flex rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-1 text-xs font-semibold">
                <button
                  type="button"
                  (click)="displayUnit.set('acre')"
                  class="rounded-lg px-3 py-1"
                  [class]="displayUnit() === 'acre' ? 'bg-[#166534] text-white' : 'text-[#64748B]'"
                >
                  Per Acre
                </button>
                <button
                  type="button"
                  (click)="displayUnit.set('hectare')"
                  class="rounded-lg px-3 py-1"
                  [class]="displayUnit() === 'hectare' ? 'bg-[#166534] text-white' : 'text-[#64748B]'"
                >
                  Per Hectare
                </button>
                <button
                  type="button"
                  (click)="displayUnit.set('total')"
                  class="rounded-lg px-3 py-1"
                  [class]="displayUnit() === 'total' ? 'bg-[#166534] text-white' : 'text-[#64748B]'"
                >
                  Field Total
                </button>
              </div>
            </div>
            <div class="mt-4 overflow-x-auto">
              <table class="min-w-full divide-y divide-[#E2E8E0] text-left text-sm">
                <thead class="bg-[#F8FAF5] text-xs font-semibold uppercase text-[#64748B]">
                  <tr>
                    <th class="px-4 py-3">Fertilizer</th>
                    <th class="px-4 py-3">Grade</th>
                    <th class="px-4 py-3">Quantity</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#E2E8E0]">
                  @for (prod of rec.agronomy.fertilizers; track prod.productId) {
                    <tr>
                      <td class="px-4 py-3 font-semibold text-[#17251B]">{{ prod.fertilizerName }}</td>
                      <td class="px-4 py-3 text-[#64748B]">{{ prod.grade }}</td>
                      <td class="px-4 py-3 font-bold text-[#166534]">
                        @if (displayUnit() === 'acre') {
                          {{ prod.kgPerAcre }} kg/acre
                        } @else if (displayUnit() === 'hectare') {
                          {{ prod.kgPerHectare }} kg/ha
                        } @else {
                          {{ prod.totalFieldKg }} kg total
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
            <button
              type="button"
              (click)="showTrace.set(!showTrace())"
              class="flex w-full items-center justify-between text-left font-display text-base font-bold text-[#17251B]"
            >
              <span>How Your Fertilizer Plan Was Calculated</span>
              <span class="text-xs font-semibold text-[#166534]">
                {{ showTrace() ? 'Hide −' : 'Show +' }}
              </span>
            </button>
            @if (showTrace()) {
              <pre class="mt-4 overflow-x-auto rounded-xl bg-[#F8FAF5] p-4 text-xs text-[#17251B]">{{ rec.calculationTrace | json }}</pre>
            }
          </section>
        }
      } @else if (result(); as data) {
        @if (data.isDemo) {
          <app-demo-banner
            message="DEMONSTRATION REPORT: These values and fertilizer recommendations are illustrative sample fixtures, not personalized agricultural advice."
          />
        }

        <!-- Section 1: Report Header -->
        <header class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
          <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#166534]">
                  Report ID: {{ data.reportId }}
                </span>
                <span class="text-xs text-[#64748B]">
                  Analyzed {{ data.analyzedAt | date: 'mediumDate' }}
                </span>
              </div>
              <h1 class="mt-3 font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
                Soil Analysis &amp; Fertilizer Plan: {{ data.cropName }}
              </h1>
              <p class="mt-1 text-sm text-[#64748B]">
                {{ data.farmAreaLabel }} &bull; {{ data.locationLabel }}
              </p>
            </div>

            <div class="no-print flex flex-wrap gap-2.5">
              <button
                type="button"
                (click)="printReport()"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50"
              >
                <app-icon name="printer" sizeClass="h-4 w-4" />
                Print Report
              </button>
              <button
                type="button"
                disabled
                title="Server-generated PDF download is scheduled for Phase 8"
                class="inline-flex min-h-[44px] cursor-not-allowed items-center gap-2 rounded-xl border border-[#E2E8E0] bg-gray-100 px-4 py-2 text-sm font-medium text-[#64748B]"
              >
                <app-icon name="download" sizeClass="h-4 w-4" />
                Download PDF (Phase 8)
              </button>
              <button
                type="button"
                (click)="saveReport(data)"
                [disabled]="saving()"
                class="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#166534]/30 bg-[#F0FDF4] px-4 py-2 text-sm font-semibold text-[#166534] hover:bg-[#DCFCE7] disabled:opacity-60"
              >
                {{ saving() ? 'Saving...' : 'Save Report' }}
              </button>
              <button
                type="button"
                (click)="confirmResetOpen.set(true)"
                class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
              >
                Start New Analysis
              </button>
            </div>
          </div>
        </header>

        <!-- Section 2: Soil Health Overview -->
        <section class="mt-8 print-break-inside-avoid">
          <h2 class="font-display text-xl font-bold text-[#17251B]">Soil Health Overview</h2>
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            @for (item of data.nutrientStatuses; track item.key) {
              <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-sm font-semibold text-[#17251B]">{{ item.label }}</p>
                  <span
                    class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    [class]="ratingClasses(item.rating)"
                  >
                    {{ ratingLabel(item.rating) }}
                  </span>
                </div>
                <p class="mt-2 font-display text-2xl font-bold text-[#17251B]">
                  {{ item.value !== null ? item.value : 'N/A' }}
                  <span class="text-xs font-normal text-[#64748B]">{{ item.unit }}</span>
                </p>
                @if (item.referenceRange) {
                  <p class="mt-1 text-xs text-[#64748B]">
                    Reference range: {{ item.referenceRange }}
                  </p>
                }
              </div>
            }
          </div>
        </section>

        <!-- Section 3: Nutrient Analysis Charts -->
        <section class="mt-8 grid gap-6 lg:grid-cols-2 print-break-inside-avoid">
          <app-chart-container
            title="Primary Macronutrients (NPK)"
            subtitle="Measured soil availability in kg/ha (compatible units)"
            [config]="npkChartConfig()"
          />
          <app-chart-container
            title="Nutrient Status Distribution"
            subtitle="Count of measured soil parameters by status category"
            [config]="statusChartConfig()"
          />
        </section>

        <!-- Section 4: Recommended Fertilizers -->
        <section class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm print-break-inside-avoid">
          <h2 class="font-display text-xl font-bold text-[#17251B]">Recommended Fertilizers</h2>
          <p class="mt-1 text-sm text-[#64748B]">
            {{ data.isDemo ? 'Illustrative demonstration quantities only.' : 'Calculated fertilizer schedule.' }}
          </p>

          <div class="mt-4 overflow-x-auto">
            <table class="min-w-full divide-y divide-[#E2E8E0] text-left text-sm">
              <thead class="bg-[#F8FAF5] text-xs font-semibold uppercase text-[#64748B]">
                <tr>
                  <th class="px-4 py-3">Fertilizer</th>
                  <th class="px-4 py-3">Grade</th>
                  <th class="px-4 py-3">Per {{ data.recommendations[0]?.areaUnitLabel || 'acre' }}</th>
                  <th class="px-4 py-3">Total</th>
                  <th class="px-4 py-3">Stage</th>
                  <th class="px-4 py-3">Method &amp; Reason</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E2E8E0]">
                @for (rec of data.recommendations; track rec.fertilizerName) {
                  <tr>
                    <td class="px-4 py-3.5 font-semibold text-[#17251B]">{{ rec.fertilizerName }}</td>
                    <td class="px-4 py-3.5 text-[#64748B]">{{ rec.nutrientComposition }}</td>
                    <td class="px-4 py-3.5 font-medium text-[#17251B]">
                      {{ rec.quantityPerUnit }} {{ rec.totalUnit }}
                    </td>
                    <td class="px-4 py-3.5 font-bold text-[#166534]">
                      {{ rec.totalQuantity }} {{ rec.totalUnit }}
                    </td>
                    <td class="px-4 py-3.5 text-[#17251B]">{{ rec.applicationStage }}</td>
                    <td class="px-4 py-3.5 text-xs text-[#64748B]">
                      <p class="font-medium text-[#17251B]">{{ rec.applicationMethod }}</p>
                      <p class="mt-0.5">{{ rec.reason }}</p>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <!-- Section 5: Application Schedule Timeline -->
        <section class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm print-break-inside-avoid">
          <h2 class="font-display text-xl font-bold text-[#17251B]">Stage-Wise Application Schedule</h2>
          <ol class="mt-5 space-y-5 border-l-2 border-[#DCFCE7] pl-5">
            @for (item of data.schedule; track item.stage) {
              <li class="relative">
                <span class="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-[#166534] ring-4 ring-[#DCFCE7]"></span>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-display text-base font-bold text-[#166534]">{{ item.stage }}</span>
                  <span class="rounded-full bg-[#F8FAF5] px-2.5 py-0.5 text-xs font-medium text-[#64748B] border border-[#E2E8E0]">
                    {{ item.timing }}
                  </span>
                </div>
                <p class="mt-1 text-sm font-semibold text-[#17251B]">
                  {{ item.fertilizerName }} &mdash; {{ item.quantity }}
                </p>
                <p class="mt-1 text-sm text-[#64748B]">{{ item.instructions }}</p>
                @if (item.precautions) {
                  <p class="mt-1 text-xs font-medium text-[#92400E]">
                    Precaution: {{ item.precautions }}
                  </p>
                }
              </li>
            }
          </ol>
        </section>

        <!-- Section 6 & 7: Organic Alternatives + Irrigation & Weather Advice -->
        <section class="mt-8 grid gap-6 lg:grid-cols-2 print-break-inside-avoid">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
            <h2 class="font-display text-lg font-bold text-[#17251B]">Organic Alternatives</h2>
            <div class="mt-4 space-y-3">
              @for (org of data.organicAlternatives; track org.name) {
                <div class="rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4">
                  <div class="flex items-center justify-between gap-2">
                    <p class="font-semibold text-[#166534]">{{ org.name }}</p>
                    <span class="text-xs font-semibold text-[#92400E]">{{ org.suggestedQuantity }}</span>
                  </div>
                  <p class="mt-1 text-xs text-[#64748B]">{{ org.benefit }}</p>
                </div>
              }
            </div>
          </div>

          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
            <h2 class="font-display text-lg font-bold text-[#17251B]">Irrigation &amp; Weather Advice</h2>
            <dl class="mt-4 space-y-3 text-sm">
              <div>
                <dt class="font-semibold text-[#166534]">Irrigation Guidance</dt>
                <dd class="mt-0.5 text-xs leading-relaxed text-[#64748B]">{{ data.weatherAdvice.irrigationGuidance }}</dd>
              </div>
              <div>
                <dt class="font-semibold text-[#166534]">Rainfall Precautions</dt>
                <dd class="mt-0.5 text-xs leading-relaxed text-[#64748B]">{{ data.weatherAdvice.rainfallPrecautions }}</dd>
              </div>
              <div>
                <dt class="font-semibold text-[#166534]">Water Availability Notes</dt>
                <dd class="mt-0.5 text-xs leading-relaxed text-[#64748B]">{{ data.weatherAdvice.waterAvailabilityNotes }}</dd>
              </div>
              <div>
                <dt class="font-semibold text-[#166534]">Application Precautions</dt>
                <dd class="mt-0.5 text-xs leading-relaxed text-[#64748B]">{{ data.weatherAdvice.applicationPrecautions }}</dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- Section 8: AI Explanation -->
        <section class="mt-8 rounded-2xl border border-[#166534]/20 bg-[#F0FDF4] p-6 shadow-sm print-break-inside-avoid">
          <h2 class="font-display text-lg font-bold text-[#166534]">
            Understanding Your Recommendations
          </h2>
          <p class="mt-2 text-sm leading-relaxed text-[#17251B]">
            {{ data.aiExplanation }}
          </p>
        </section>

        <!-- Section 9: Sources & Limitations -->
        <section class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm print-break-inside-avoid">
          <h2 class="font-display text-base font-bold text-[#17251B]">
            Recommendation Sources &amp; Limitations
          </h2>
          <dl class="mt-3 grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt class="font-semibold text-[#64748B]">Guideline Source</dt>
              <dd class="mt-0.5 text-[#17251B]">{{ data.sourcesAndLimitations.guidelineSource }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-[#64748B]">Model / Engine Version</dt>
              <dd class="mt-0.5 text-[#17251B]">{{ data.sourcesAndLimitations.modelVersion }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-[#64748B]">Validation Status</dt>
              <dd class="mt-0.5 font-semibold text-[#92400E]">{{ data.sourcesAndLimitations.validationStatus }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-[#64748B]">Coverage</dt>
              <dd class="mt-0.5 text-[#17251B]">{{ data.sourcesAndLimitations.supportedCoverage }}</dd>
            </div>
          </dl>
          <p class="mt-4 border-t border-[#E2E8E0] pt-3 text-xs text-[#64748B]">
            <strong>Disclaimer:</strong> {{ data.sourcesAndLimitations.disclaimer }}
          </p>
        </section>
      }

      <app-confirmation-dialog
        [open]="confirmResetOpen()"
        title="Start a New Soil Analysis?"
        message="This will clear your current uploaded file, entered parameters, and results from memory."
        confirmLabel="Start New Analysis"
        (confirmed)="startNewAnalysis()"
        (cancelled)="confirmResetOpen.set(false)"
      />

      <app-save-report-dialog
        [open]="saveDialogOpen()"
        [defaultTitle]="defaultReportTitle()"
        [saving]="saving()"
        [errorMessage]="saveError()"
        (confirmed)="confirmSaveUnified($event)"
        (cancelled)="saveDialogOpen.set(false)"
      />

      <app-pdf-preview-modal
        [open]="pdfModalOpen()"
        [title]="defaultReportTitle()"
        [filename]="pdfModalFilename()"
        [pdfBlob]="pdfModalBlob()"
        [loading]="pdfGenerating()"
        [errorMessage]="pdfError()"
        (downloadClicked)="downloadModalPdf()"
        (closed)="pdfModalOpen.set(false)"
      />
    </section>
  `,
})
export class ResultsComponent {
  readonly analysisState = inject(AnalysisStateService);
  private readonly api = inject(RecommendationApiService);
  readonly planError = signal('');
  private planRequest?: { unsubscribe(): void };

  ngOnInit(): void {
    if (!this.historicalMode) this.generatePlan();
  }

  ngOnDestroy(): void {
    this.planRequest?.unsubscribe();
  }

  generatePlan(): void {
    const field = this.analysisState.pendingField();
    if (!field) return;
    this.planError.set('');
    this.planRequest = this.api.generate(field).subscribe(response => {
      if (this.analysisState.pendingField() !== field) return;
      if (response.success && response.data) {
        this.analysisState.setUnifiedRecommendation(response.data);
        return;
      }
      const code = response.error?.code;
      this.planError.set(code === 'PLAN_DISABLED' ? 'Gemini is not configured on this server.'
        : code === 'PLAN_UNAVAILABLE' ? 'Gemini is unavailable. Please try again.'
        : response.error?.message || 'Unable to generate your recommendation.');
    });
  }

  private readonly recommendationService = inject(RecommendationService);
  private readonly historyApi = inject(ReportHistoryService);
  private readonly docService = inject(DocumentDownloadService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  @Input() historicalMode = false;
  @Input() savedReportId: string | null = null;

  readonly demoEnabled = environment.demoMode;
  readonly result = this.analysisState.analysisResult;
  readonly unifiedResult = this.analysisState.unifiedRecommendation;
  readonly confirmResetOpen = signal(false);
  readonly saving = signal(false);
  readonly saveDialogOpen = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly savedId = signal<string | null>(null);
  readonly pdfGenerating = signal(false);
  readonly pdfModalOpen = signal(false);
  readonly pdfModalFilename = signal('SoilSync_Report.pdf');
  readonly pdfModalBlob = signal<Blob | null>(null);
  readonly pdfError = signal<string | null>(null);
  readonly showTrace = signal(false);
  readonly displayUnit = signal<'acre' | 'hectare' | 'total'>('acre');
  private pendingIdempotencyKey: string | null = null;

  readonly defaultReportTitle = computed(() => {
    const rec = this.unifiedResult();
    if (!rec) return 'Soil Analysis Report';
    const crop = rec.farmSummary.crop
      ? rec.farmSummary.crop.charAt(0).toUpperCase() + rec.farmSummary.crop.slice(1)
      : 'Soil';
    const season = rec.farmSummary.season ? ` — ${rec.farmSummary.season}` : '';
    return `${crop} Soil Analysis${season}`;
  });

  readonly npkChartConfig = computed<ChartConfiguration>(() => {
    const statuses = this.result()?.nutrientStatuses ?? [];
    const npk = statuses.filter(
      (s) => (s.key === 'nitrogen' || s.key === 'phosphorus' || s.key === 'potassium') && s.unit === 'kg/ha'
    );

    return {
      type: 'bar',
      data: {
        labels: npk.map((n) => n.label),
        datasets: [
          {
            label: 'Measured (kg/ha)',
            data: npk.map((n) => n.value ?? 0),
            backgroundColor: ['#D97706', '#2563EB', '#166534'],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    };
  });

  readonly statusChartConfig = computed<ChartConfiguration>(() => {
    const statuses = this.result()?.nutrientStatuses ?? [];
    const counts = {
      adequate: statuses.filter((s) => s.rating === 'adequate').length,
      moderate: statuses.filter((s) => s.rating === 'moderate').length,
      low: statuses.filter((s) => s.rating === 'low').length,
      other: statuses.filter((s) => !['adequate', 'moderate', 'low'].includes(s.rating)).length,
    };

    return {
      type: 'doughnut',
      data: {
        labels: ['Adequate', 'Moderate', 'Low', 'Other / N/A'],
        datasets: [
          {
            data: [counts.adequate, counts.moderate, counts.low, counts.other],
            backgroundColor: ['#22C55E', '#2563EB', '#D97706', '#94A3B8'],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    };
  });

  loadDemoResult(): void {
    this.analysisState.loadSampleAnalysisResult();
  }

  printReport(): void {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }

  openSaveDialog(): void {
    this.saveError.set(null);
    if (!this.pendingIdempotencyKey) {
      this.pendingIdempotencyKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `save_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    }
    this.saveDialogOpen.set(true);
  }

  confirmSaveUnified(payload: { title: string; saveConsent: true }): void {
    const rec = this.unifiedResult();
    if (!rec?.analysisId) return;

    this.saving.set(true);
    this.saveError.set(null);

    this.historyApi
      .saveReport({
        analysisId: rec.analysisId,
        title: payload.title,
        saveConsent: true,
        idempotencyKey: this.pendingIdempotencyKey || undefined,
      })
      .subscribe((res) => {
        this.saving.set(false);
        if (res.success && res.data) {
          this.savedId.set(res.data.reportId);
          this.saveDialogOpen.set(false);
          this.pendingIdempotencyKey = null;
          this.toast.show('Report saved to your history.', 'success');
        } else {
          this.saveError.set(
            res.error?.message ||
              "Your analysis is still available, but we couldn't save the report. Please try again."
          );
        }
      });
  }

  downloadUnifiedPdf(rec: NonNullable<ReturnType<typeof this.unifiedResult>>): void {
    const sid = this.savedReportId || this.savedId();
    const obs$ = sid
      ? this.docService.fetchSavedReportPdf(sid, false)
      : rec.analysisId
        ? this.docService.fetchAnalysisPdf(rec.analysisId)
        : null;
    if (!obs$) return;

    this.pdfGenerating.set(true);
    obs$.subscribe({
      next: ({ blob, filename }) => {
        this.pdfGenerating.set(false);
        this.docService.triggerBrowserDownload(blob, filename);
        this.toast.show('Your SoilSync report is ready.', 'success');
      },
      error: () => {
        this.pdfGenerating.set(false);
        this.toast.show('Your PDF could not be generated. Please try again.', 'warning');
      },
    });
  }

  previewUnifiedPdf(rec: NonNullable<ReturnType<typeof this.unifiedResult>>): void {
    const sid = this.savedReportId || this.savedId();
    const obs$ = sid
      ? this.docService.fetchSavedReportPdf(sid, true)
      : rec.analysisId
        ? this.docService.fetchAnalysisPdf(rec.analysisId)
        : null;
    if (!obs$) return;

    this.pdfModalBlob.set(null);
    this.pdfError.set(null);
    this.pdfGenerating.set(true);
    this.pdfModalOpen.set(true);

    obs$.subscribe({
      next: ({ blob, filename }) => {
        this.pdfGenerating.set(false);
        this.pdfModalFilename.set(filename);
        this.pdfModalBlob.set(blob);
      },
      error: () => {
        this.pdfGenerating.set(false);
        this.pdfError.set('Your PDF could not be generated. Please try again.');
      },
    });
  }

  downloadModalPdf(): void {
    const blob = this.pdfModalBlob();
    if (blob) {
      this.docService.triggerBrowserDownload(blob, this.pdfModalFilename());
      this.toast.show('Your SoilSync report is ready.', 'success');
    }
  }

  saveReport(data: NonNullable<ReturnType<typeof this.result>>): void {
    this.saving.set(true);
    this.recommendationService.saveReport(data).subscribe((res) => {
      this.saving.set(false);
      if (res.success) {
        this.toast.show('Report saved to your history.', 'success');
      } else {
        this.toast.show(res.error?.message || 'Report persistence is scheduled for Phase 8.', 'warning');
      }
    });
  }

  startNewAnalysis(): void {
    this.analysisState.resetAll();
    this.confirmResetOpen.set(false);
    this.router.navigate(['/upload']);
  }

  ratingLabel(rating: NutrientRating): string {
    switch (rating) {
      case 'low':
        return 'Low';
      case 'moderate':
        return 'Moderate';
      case 'adequate':
        return 'Adequate';
      case 'high':
        return 'High';
      case 'needs_review':
        return 'Needs Review';
      default:
        return 'Not Available';
    }
  }

  ratingClasses(rating: NutrientRating): string {
    switch (rating) {
      case 'adequate':
        return 'bg-[#DCFCE7] text-[#166534]';
      case 'moderate':
        return 'bg-blue-100 text-[#2563EB]';
      case 'low':
      case 'needs_review':
        return 'bg-amber-100 text-[#92400E]';
      case 'high':
        return 'bg-red-100 text-[#DC2626]';
      default:
        return 'bg-gray-100 text-[#64748B]';
    }
  }
}
