import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { ToastService } from '../../../../services';
import { AnalysisStateService } from '../../../../state/analysis-state.service';
import { DemoBannerComponent, IconComponent, ProgressStepperComponent } from '../../../../shared';
import { QuestionnaireApiService } from '../../services/questionnaire-api.service';
import { QuestionnaireStateService } from '../../state/questionnaire-state.service';
import { RecommendationApiService } from '../../../recommendations/services/recommendation-api.service';

@Component({
  selector: 'app-questionnaire-review',
  standalone: true,
  imports: [FormsModule, RouterLink, ProgressStepperComponent, DemoBannerComponent, IconComponent],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="3" />

      @if (analysisState.isDemoActive()) {
        <app-demo-banner />
      }

      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
          Review Your Farm Details
        </h1>
        <p class="mt-1.5 text-sm text-[#64748B]">
          Please check your information before we prepare your fertilizer plan.
        </p>

        @if (errorMsg()) {
          <div
            role="alert"
            class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
            <span>{{ errorMsg() }}</span>
          </div>
        }

        <div class="mt-8 grid gap-6 md:grid-cols-2">
          <!-- Section 1: Soil Report -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">1. Soil Report (Sample {{ analysisState.selectedSampleIndex() }})</h2>
              <a routerLink="/verify" class="text-xs font-semibold text-[#166534] hover:underline">Edit</a>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              @for (p of verifiedSoil(); track p.key) {
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                  <dt class="text-[#64748B]">{{ p.label }}</dt>
                  <dd class="font-semibold text-[#17251B]">{{ p.measurement.value }} {{ p.measurement.unit }}</dd>
                </div>
              }
            </dl>
          </div>

          <!-- Section 2: Crop Details -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">2. Crop Details</h2>
              <button type="button" (click)="editQuestion('crop_type')" class="text-xs font-semibold text-[#166534] hover:underline">Edit</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Crop</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ answerValue('crop_type') || 'Not specified' }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Crop Stage</dt>
                <dd class="font-semibold text-[#17251B]">{{ answerValue('crop_stage') || 'Not specified' }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">Variety</dt>
                <dd class="font-semibold text-[#17251B]">{{ answerValue('crop_variety') || 'Not specified' }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 3: Farm Information -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">3. Farm Information</h2>
              <button type="button" (click)="editQuestion('farm_area')" class="text-xs font-semibold text-[#166534] hover:underline">Edit</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Total Area</dt>
                <dd class="font-semibold text-[#17251B]">{{ areaSummary() }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Location</dt>
                <dd class="font-semibold text-[#17251B]">{{ locationSummary() }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">Season</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ answerValue('farming_season') || 'Not specified' }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 4: Irrigation -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">4. Irrigation &amp; Water</h2>
              <button type="button" (click)="editQuestion('irrigation_method')" class="text-xs font-semibold text-[#166534] hover:underline">Edit</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Method</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ answerValue('irrigation_method') || 'Not specified' }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Water Availability</dt>
                <dd class="font-semibold text-[#17251B]">{{ answerValue('water_availability') || 'Not specified' }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">Frequency</dt>
                <dd class="font-semibold text-[#17251B]">{{ answerValue('irrigation_frequency') || 'Not applicable / Not specified' }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 5: Previous Farming History -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">5. Farming History</h2>
              <button type="button" (click)="editQuestion('previous_crop')" class="text-xs font-semibold text-[#166534] hover:underline">Edit</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Previous Crop</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ answerValue('previous_crop') || 'Not specified' }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">Fertilizers Applied</dt>
                <dd class="font-semibold text-[#17251B]">{{ fertilizerCountLabel() }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">Organic Manure</dt>
                <dd class="font-semibold text-[#17251B]">{{ manureCountLabel() }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 6 & 7: Problems & Missing Information -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">6. Conditions &amp; Missing Info</h2>
            </div>
            <p class="mt-3 text-sm text-[#17251B]">
              <span class="text-[#64748B]">Reported Problems:</span>
              {{ problemsSummary() }}
            </p>
            @if (missingSoilParams().length > 0) {
              <p class="mt-2 text-xs font-medium text-[#92400E]">
                Missing core soil readings: {{ missingSoilParams().join(', ') }}
              </p>
            } @else {
              <p class="mt-2 text-xs font-medium text-[#166534]">
                All core soil parameters (N, P, K, pH, OC) are present.
              </p>
            }
          </div>
        </div>

        <!-- Final Confirmation Checkbox -->
        <div class="mt-6 rounded-xl border border-[#E2E8E0] bg-[#F0FDF4] p-4">
          <label class="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              [ngModel]="confirmed()"
              (ngModelChange)="confirmed.set($event)"
              class="mt-1 h-4 w-4 rounded border-[#166534] text-[#166534]"
            />
            <span class="text-sm font-medium text-[#17251B]">
              I have reviewed my soil and farming information and confirm that the details are correct to the best of my knowledge.
            </span>
          </label>
        </div>

        <!-- Phase 6 Readiness Banner after submission -->
        @if (qState.normalizedContext(); as ctx) {
          <div class="mt-6 rounded-2xl border border-[#166534]/25 bg-[#F0FDF4] p-5">
            <p class="font-display text-base font-bold text-[#166534]">
              Farming Context Collected &amp; Validated
            </p>
            <p class="mt-1 text-sm text-[#17251B]">
              Normalized area: {{ ctx.farm.area.areaHectares?.toFixed(4) }} hectares &bull;
              Recommendation readiness: <strong class="uppercase">{{ ctx.dataQuality.recommendationReadiness }}</strong>.
              Fertilizer dosage calculations belong to Phase 6.
            </p>
            @if (demoEnabled) {
              <button
                type="button"
                (click)="viewSampleResults()"
                class="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#92400E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#78350F]"
              >
                View Sample Results (Demo Mode)
              </button>
            }
          </div>
        }

        <!-- Actions -->
        <div class="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
          <a
            routerLink="/questionnaire"
            class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
          >
            Back to Questions
          </a>

          <button
            type="button"
            [disabled]="submitting()"
            (click)="confirmAndComplete()"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
          >
            {{ submitting() ? 'Preparing Your Fertilizer Plan...' : 'Generate My Fertilizer Plan' }}
            <app-icon name="chevron-right" sizeClass="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  `,
})
export class QuestionnaireReviewPageComponent implements OnInit {
  readonly analysisState = inject(AnalysisStateService);
  readonly qState = inject(QuestionnaireStateService);
  private readonly api = inject(QuestionnaireApiService);
  private readonly recommendationApi = inject(RecommendationApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly demoEnabled = environment.demoMode;
  readonly confirmed = signal(false);
  readonly submitting = signal(false);
  readonly errorMsg = signal<string | null>(null);

  readonly verifiedSoil = computed(() =>
    this.analysisState.soilParameters().filter((p) => p.measurement.value !== null)
  );

  readonly missingSoilParams = computed(() => {
    const core = ['ph', 'nitrogen', 'phosphorus', 'potassium', 'organic_carbon'];
    const present = new Set(this.verifiedSoil().map((p) => p.key));
    return core.filter((k) => !present.has(k));
  });

  ngOnInit(): void {
    if (this.qState.answers().length === 0) {
      this.router.navigate(['/questionnaire']);
    }
  }

  answerValue(questionId: string): string | null {
    const ans = this.qState.answerMap().get(questionId);
    if (!ans || ans.value === null || ans.value === undefined) return null;
    if (ans.isUnknown || ans.value === 'unknown') return 'Not Sure';
    return String(ans.value);
  }

  areaSummary(): string {
    const ans = this.qState.answerMap().get('farm_area');
    if (!ans?.value) return 'Not specified';
    return `${ans.value} ${ans.unit || 'acres'}`;
  }

  locationSummary(): string {
    const ans = this.qState.answerMap().get('farm_location');
    const loc = ans?.value as { state?: string; district?: string; village?: string } | undefined;
    if (!loc?.state) return 'Not specified';
    return [loc.village, loc.district, loc.state].filter(Boolean).join(', ');
  }

  fertilizerCountLabel(): string {
    const applied = this.answerValue('fertilizer_applied');
    if (applied !== 'yes') return applied || 'Not specified';
    const entries = this.qState.answerMap().get('fertilizer_applications')?.value;
    const count = Array.isArray(entries) ? entries.length : 0;
    return `Yes (${count} product${count === 1 ? '' : 's'})`;
  }

  manureCountLabel(): string {
    const applied = this.answerValue('organic_manure_applied');
    if (applied !== 'yes') return applied || 'Not specified';
    const entries = this.qState.answerMap().get('organic_applications')?.value;
    const count = Array.isArray(entries) ? entries.length : 0;
    return `Yes (${count} entry/entries)`;
  }

  problemsSummary(): string {
    const val = this.qState.answerMap().get('farming_problems')?.value;
    if (!Array.isArray(val) || val.length === 0) return 'None reported';
    return val.join(', ');
  }

  editQuestion(questionId: string): void {
    this.qState.jumpToQuestion(questionId);
    this.router.navigate(['/questionnaire']);
  }

  confirmAndComplete(): void {
    if (!this.confirmed()) {
      this.errorMsg.set(
        'Please check the confirmation box before continuing.'
      );
      return;
    }

    this.errorMsg.set(null);
    this.submitting.set(true);

    const soilContext = this.api.buildSoilContext(
      this.analysisState.selectedSampleIndex(),
      this.analysisState.soilParameters()
    );

    this.api.complete(soilContext, this.qState.answers()).subscribe((res) => {
      if (res.success && res.data) {
        this.qState.normalizedContext.set(res.data.farmingContext);
        this.recommendationApi.generate(res.data.farmingContext).subscribe((recRes) => {
          this.submitting.set(false);
          if (recRes.success && recRes.data) {
            this.analysisState.setUnifiedRecommendation(recRes.data);
            this.router.navigate(['/results']);
          } else {
            this.errorMsg.set(
              recRes.error?.message || 'Unable to generate recommendation right now.'
            );
          }
        });
      } else {
        this.submitting.set(false);
        this.errorMsg.set(
          res.error?.message || 'Unable to validate farming context with backend.'
        );
      }
    });
  }

  viewSampleResults(): void {
    this.analysisState.loadSampleAnalysisResult();
    this.router.navigate(['/results']);
  }
}
