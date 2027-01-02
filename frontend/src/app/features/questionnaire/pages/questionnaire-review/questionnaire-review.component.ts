import { LanguageService } from '../../../../core/i18n/language.service';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../services';
import { AnalysisStateService } from '../../../../state/analysis-state.service';
import { DemoBannerComponent, IconComponent, ProgressStepperComponent } from '../../../../shared';
import { QuestionnaireApiService } from '../../services/questionnaire-api.service';
import { QuestionnaireStateService } from '../../state/questionnaire-state.service';

@Component({
  selector: 'app-questionnaire-review',
  standalone: true,
  imports: [LocalizePipe, FormsModule, RouterLink, ProgressStepperComponent, DemoBannerComponent, IconComponent],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="3" />

      @if (analysisState.isDemoActive()) {
        <app-demo-banner />
      }

      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
          {{ 'Review Your Farm Details' | localize }}
        </h1>
        <p class="mt-1.5 text-sm text-[#64748B]">
          {{ 'Please check your information before we prepare your fertilizer plan.' | localize }}
        </p>

        @if (errorMsg()) {
          <div
            role="alert"
            class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
            <span>{{ errorMsg() | localize }}</span>
          </div>
        }

        <div class="mt-8 grid gap-6 md:grid-cols-2">
          <!-- Section 1: Soil Report -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">{{ '1. Soil Report (Sample' | localize }} {{ analysisState.selectedSampleIndex() }})</h2>
              <a routerLink="/verify" class="text-xs font-semibold text-[#166534] hover:underline">{{ 'Edit' | localize }}</a>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              @for (p of verifiedSoil(); track p.key) {
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                  <dt class="text-[#64748B]">{{ p.label | localize }}</dt>
                  <dd class="font-semibold text-[#17251B]">{{ p.measurement.value }} {{ p.measurement.unit }}</dd>
                </div>
              }
            </dl>
          </div>

          <!-- Section 2: Crop Details -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">{{ '2. Crop Details' | localize }}</h2>
              <button type="button" (click)="editQuestion('crop_type')" class="text-xs font-semibold text-[#166534] hover:underline">{{ 'Edit' | localize }}</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Crop' | localize }}</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ (answerValue('crop_type') || 'Not specified') | localize }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Crop Stage' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ (answerValue('crop_stage') || 'Not specified') | localize }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">{{ 'Variety' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ (answerValue('crop_variety') || 'Not specified') | localize }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 3: Farm Information -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">{{ '3. Farm Information' | localize }}</h2>
              <button type="button" (click)="editQuestion('farm_area')" class="text-xs font-semibold text-[#166534] hover:underline">{{ 'Edit' | localize }}</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Total Area' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ areaSummary() | localize }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Location' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ locationSummary() }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">{{ 'Season' | localize }}</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ (answerValue('farming_season') || 'Not specified') | localize }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 4: Irrigation -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">{{ '4. Irrigation & Water' | localize }}</h2>
              <button type="button" (click)="editQuestion('irrigation_method')" class="text-xs font-semibold text-[#166534] hover:underline">{{ 'Edit' | localize }}</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Method' | localize }}</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ (answerValue('irrigation_method') || 'Not specified') | localize }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Water Availability' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ (answerValue('water_availability') || 'Not specified') | localize }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">{{ 'Frequency' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ (answerValue('irrigation_frequency') || 'Not applicable / Not specified') | localize }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 5: Previous Farming History -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">{{ '5. Farming History' | localize }}</h2>
              <button type="button" (click)="editQuestion('previous_crop')" class="text-xs font-semibold text-[#166534] hover:underline">{{ 'Edit' | localize }}</button>
            </div>
            <dl class="mt-3 space-y-1.5 text-sm">
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Previous Crop' | localize }}</dt>
                <dd class="font-semibold capitalize text-[#17251B]">{{ (answerValue('previous_crop') || 'Not specified') | localize }}</dd>
              </div>
              <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                <dt class="text-[#64748B]">{{ 'Fertilizers Applied' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ fertilizerCountLabel() | localize }}</dd>
              </div>
              <div class="flex justify-between pb-1">
                <dt class="text-[#64748B]">{{ 'Organic Manure' | localize }}</dt>
                <dd class="font-semibold text-[#17251B]">{{ manureCountLabel() | localize }}</dd>
              </div>
            </dl>
          </div>

          <!-- Section 6 & 7: Problems & Missing Information -->
          <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-base font-bold text-[#166534]">{{ '6. Conditions & Missing Info' | localize }}</h2>
            </div>
            <p class="mt-3 text-sm text-[#17251B]">
              <span class="text-[#64748B]">{{ 'Reported Problems:' | localize }}</span>
              {{ problemsSummary() | localize }}
            </p>
            @if (missingSoilParams().length > 0) {
              <p class="mt-2 text-xs font-medium text-[#92400E]">
                {{ 'Missing core soil readings:' | localize }} {{ missingNames() }}
              </p>
            } @else {
              <p class="mt-2 text-xs font-medium text-[#166534]">
                {{ 'All core soil parameters (N, P, K, pH, OC) are present.' | localize }}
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
              {{ 'I have reviewed my soil and farming information and confirm that the details are correct to the best of my knowledge. Send my verified readings, crop, district, field conditions and input history to an external service for a fertilizer proposal.' | localize }}
            </span>
          </label>
        </div>

        <!-- Actions -->
        <div class="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
          <a
            routerLink="/questionnaire"
            class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
          >
            {{ 'Back to Questions' | localize }}
          </a>

          <button
            type="button"
            [disabled]="submitting()"
            (click)="confirmAndComplete()"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
          >
            {{ (submitting() ? 'Preparing Your Fertilizer Plan...' : 'Prepare My Fertilizer Plan') | localize }}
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
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly confirmed = signal(false);
  readonly submitting = signal(false);
  readonly errorMsg = signal<string | null>(null);

  private readonly language = inject(LanguageService);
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
    if (this.language.currentLanguage() === 'en') return String(ans.value);
    const question = this.qState.questionHistory().find(q => q.id === questionId);
    return question?.options?.find(option => option.value === ans.value)?.label ?? String(ans.value);
  }

  missingNames(): string {
    return this.missingSoilParams().map(label => this.language.localize(label)).join(', ');
  }

  areaSummary(): string {
    const ans = this.qState.answerMap().get('farm_area');
    if (!ans?.value) return 'Not specified';
    return `${ans.value} ${this.language.localize(ans.unit || 'acres')}`;
  }

  locationSummary(): string {
    const ans = this.qState.answerMap().get('farm_location');
    const loc = ans?.value as { state?: string; district?: string; village?: string } | undefined;
    if (!loc?.state) return 'Not specified';
    return [loc.village, loc.district, this.language.localize(loc.state)].filter(Boolean).join(', ');
  }

  fertilizerCountLabel(): string {
    const applied = this.answerValue('fertilizer_applied');
    if (applied?.toLowerCase() !== 'yes') return applied || 'Not specified';
    const entries = this.qState.answerMap().get('fertilizer_applications')?.value;
    const count = Array.isArray(entries) ? entries.length : 0;
    return `${this.language.localize('Yes')} (${count} ${this.language.localize(count === 1 ? 'product' : 'products')})`;
  }

  manureCountLabel(): string {
    const applied = this.answerValue('organic_manure_applied');
    if (applied?.toLowerCase() !== 'yes') return applied || 'Not specified';
    const entries = this.qState.answerMap().get('organic_applications')?.value;
    const count = Array.isArray(entries) ? entries.length : 0;
    return `${this.language.localize('Yes')} (${count} ${this.language.localize(count === 1 ? 'entry' : 'entries')})`;
  }

  problemsSummary(): string {
    const val = this.qState.answerMap().get('farming_problems')?.value;
    if (!Array.isArray(val) || val.length === 0) return 'None reported';
    const options = this.qState.questionHistory().find(q => q.id === 'farming_problems')?.options;
    return val.map(v => this.language.localize(options?.find(o => o.value === v)?.label ?? v)).join(', ');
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
        this.analysisState.invalidateResults();
        this.analysisState.pendingField.set(res.data.farmingContext);
        this.submitting.set(false);
        this.router.navigate(['/results']);
      } else {
        this.submitting.set(false);
        this.errorMsg.set(
          res.error?.message || 'Unable to validate farming context with backend.'
        );
      }
    });
  }
}
