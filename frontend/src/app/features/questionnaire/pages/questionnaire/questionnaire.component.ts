import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from '../../../../services';
import { AnalysisStateService } from '../../../../state/analysis-state.service';
import {
  ConfirmationDialogComponent,
  DemoBannerComponent,
  IconComponent,
  ProgressStepperComponent,
} from '../../../../shared';
import { QuestionRendererComponent } from '../../components/question-renderer/question-renderer.component';
import { DynamicAnswer } from '../../models/questionnaire-api.model';
import { QuestionnaireApiService } from '../../services/questionnaire-api.service';
import { QuestionnaireStateService } from '../../state/questionnaire-state.service';

@Component({
  selector: 'app-adaptive-questionnaire',
  standalone: true,
  imports: [LocalizePipe,
    ProgressStepperComponent,
    DemoBannerComponent,
    QuestionRendererComponent,
    ConfirmationDialogComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="3" />

      @if (analysisState.isDemoActive()) {
        <app-demo-banner />
      }

      @if (qState.aiFallbackNotice(); as notice) {
        <div
          role="status"
          class="mb-6 flex items-center gap-2.5 rounded-2xl border border-[#2563EB]/25 bg-blue-50/80 px-4 py-3 text-xs font-medium text-[#17251B]"
        >
          <app-icon name="info" sizeClass="h-4 w-4 text-[#2563EB] shrink-0" />
          <span>{{ notice | localize }}</span>
        </div>
      }

      <div class="grid gap-6 lg:grid-cols-12">
        <!-- Verified Soil Summary Sidebar -->
        <aside class="lg:col-span-4 lg:order-2">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-sm font-bold text-[#166534]">
                {{ 'Verified Soil Summary' | localize }}
              </h2>
              <button
                type="button"
                (click)="soilCollapsed.set(!soilCollapsed())"
                class="text-xs font-semibold text-[#166534] lg:hidden"
              >
                {{ (soilCollapsed() ? 'Show' : 'Hide') | localize }}
              </button>
            </div>
            @if (!soilCollapsed()) {
              <dl class="mt-3 space-y-1.5 text-xs">
                @for (p of verifiedSoilParams(); track p.key) {
                  <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1">
                    <dt class="text-[#64748B]">{{ p.label | localize }}</dt>
                    <dd class="font-semibold text-[#17251B]">
                      {{ p.measurement.value }} {{ p.measurement.unit }}
                    </dd>
                  </div>
                } @empty {
                  <p class="text-[#64748B]">{{ 'No soil parameters entered.' | localize }}</p>
                }
              </dl>
            }
          </div>
        </aside>

        <!-- Main Questionnaire Card -->
        <div class="lg:col-span-8 lg:order-1">
          @if (qState.currentQuestion(); as q) {
            <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
              <!-- Dynamic Progress -->
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#64748B]">
                <span>
                  {{ 'Question' | localize }} {{ qState.progress().answered + 1 }} {{ 'of approximately' | localize }} {{ qState.progress().estimatedTotal }}
                </span>
                @if (!q.required) {
                  <span class="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] text-[#166534]">
                    {{ 'Optional' | localize }}
                  </span>
                }
              </div>
              <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DCFCE7]">
                <div
                  class="h-full rounded-full bg-[#166534] transition-all duration-300"
                  [style.width.%]="progressBarPercent()"
                ></div>
              </div>

              <!-- Question Heading -->
              <div class="mt-6">
                <h1 class="font-display text-xl font-bold text-[#17251B] sm:text-2xl">
                  {{ q.title | localize }}
                </h1>
                <p class="mt-1 text-sm text-[#64748B]">{{ q.description | localize }}</p>
              </div>

              @if (stepError()) {
                <div
                  role="alert"
                  class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
                >
                  <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
                  <span>{{ stepError() | localize }}</span>
                </div>
              }

              <!-- Reusable Dynamic Question Renderer -->
              <div class="mt-6">
                <app-question-renderer
                  [question]="q"
                  [answer]="qState.currentAnswer()"
                  (answerChange)="onAnswerChange($event)"
                />
              </div>

              <!-- Loading state during backend/AI transition -->
              @if (qState.loading()) {
                <div class="mt-5 flex items-center gap-2.5 text-xs font-medium text-[#166534]">
                  <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#166534] border-t-transparent"></span>
                  <span>{{ 'Preparing questions based on your farming conditions...' | localize }}</span>
                </div>
              }

              <!-- Navigation Controls -->
              <div class="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    [disabled]="qState.loading()"
                    (click)="onPrevious()"
                    class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-medium text-[#17251B] hover:bg-gray-50 disabled:opacity-60"
                  >
                    <app-icon name="chevron-left" sizeClass="h-4 w-4" />
                    {{ 'Previous' | localize }}
                  </button>

                  <button
                    type="button"
                    [disabled]="qState.loading()"
                    (click)="confirmResetOpen.set(true)"
                    class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DC2626]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                  >
                    {{ 'Reset' | localize }}
                  </button>
                </div>

                <div class="flex flex-wrap gap-2">
                  @if (!q.required) {
                    <button
                      type="button"
                      [disabled]="qState.loading()"
                      (click)="skipOptional()"
                      class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-medium text-[#64748B] hover:bg-gray-50"
                    >
                      {{ 'Skip' | localize }}
                    </button>
                  }

                  <button
                    type="button"
                    [disabled]="qState.loading()"
                    (click)="onContinue()"
                    class="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
                  >
                    {{ 'Continue' | localize }}
                    <app-icon name="chevron-right" sizeClass="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          } @else {
            <div class="rounded-2xl border border-[#E2E8E0] bg-white p-8 text-center shadow-sm">
              <span class="inline-block h-7 w-7 animate-spin rounded-full border-2 border-[#166534] border-t-transparent"></span>
              <p class="mt-3 text-sm font-medium text-[#64748B]">
                {{ 'Preparing farming questionnaire...' | localize }}
              </p>
            </div>
          }
        </div>
      </div>

      <app-confirmation-dialog
        [open]="confirmResetOpen()"
        title="{{ 'Reset Questionnaire?' | localize }}"
        message="{{ 'This will clear your farming questionnaire answers while keeping your verified soil parameters.' | localize }}"
        confirmLabel="{{ 'Reset Questionnaire' | localize }}"
        [destructive]="true"
        (confirmed)="resetQuestionnaire()"
        (cancelled)="confirmResetOpen.set(false)"
      />
    </section>
  `,
})
export class QuestionnairePageComponent implements OnInit {
  readonly analysisState = inject(AnalysisStateService);
  readonly qState = inject(QuestionnaireStateService);
  private readonly api = inject(QuestionnaireApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly soilCollapsed = signal(false);
  readonly confirmResetOpen = signal(false);
  readonly stepError = signal<string | null>(null);

  readonly verifiedSoilParams = computed(() =>
    this.analysisState.soilParameters().filter((p) => p.measurement.value !== null)
  );

  readonly progressBarPercent = computed(() => {
    const p = this.qState.progress();
    if (!p.estimatedTotal) return 10;
    const pct = Math.round((p.answered / p.estimatedTotal) * 100);
    return Math.min(95, Math.max(8, pct));
  });

  ngOnInit(): void {
    if (!this.qState.currentQuestion()) {
      this.startSession();
    }
  }

  private getSoilContext() {
    return this.api.buildSoilContext(
      this.analysisState.selectedSampleIndex(),
      this.analysisState.soilParameters()
    );
  }

  private startSession(): void {
    this.qState.loading.set(true);
    this.api.start(this.getSoilContext()).subscribe((res) => {
      this.qState.loading.set(false);
      if (res.success && res.data) {
        this.qState.applyStepResponse(res.data);
      } else {
        this.stepError.set(
          res.error?.message || 'Unable to initialize questionnaire from backend.'
        );
      }
    });
  }

  onAnswerChange(answer: DynamicAnswer): void {
    this.stepError.set(null);
    this.qState.upsertAnswer(answer);
  }

  onPrevious(): void {
    this.stepError.set(null);
    const movedBack = this.qState.navigateBackward();
    if (!movedBack) {
      this.router.navigate(['/verify']);
    }
  }

  skipOptional(): void {
    const q = this.qState.currentQuestion();
    if (!q || q.required) return;
    this.qState.upsertAnswer({
      questionId: q.id,
      value: 'unknown',
      isUnknown: true,
    });
    this.advanceToNext();
  }

  onContinue(): void {
    const q = this.qState.currentQuestion();
    if (!q || this.qState.loading()) return;

    const ans = this.qState.currentAnswer();
    if (q.id === 'crop_type' || (q.id === 'previous_crop' && !ans?.isUnknown)) {
      const crop = typeof ans?.value === 'string' ? ans.value.trim() : '';
      if (!crop || /^(other( crop)?|unknown)$/i.test(crop) || !/\p{L}/u.test(crop)) {
        this.stepError.set(q.id === 'previous_crop'
          ? 'Select a previous crop or choose Other and enter its name.'
          : 'Select a crop or enter its name under Other Crop.');
        return;
      }
      if (crop !== ans?.value) this.qState.upsertAnswer({ questionId: q.id, value: crop });
    }
    const err = this.validateCurrentAnswer(q.id, q.required, ans);
    if (err) {
      this.stepError.set(err);
      return;
    }

    this.stepError.set(null);
    this.advanceToNext();
  }

  private advanceToNext(): void {
    this.qState.loading.set(true);
    this.api.next(this.getSoilContext(), this.qState.answers(), true).subscribe((res) => {
      this.qState.loading.set(false);
      if (res.success && res.data) {
        this.qState.applyStepResponse(res.data);
        if (res.data.complete) {
          this.router.navigate(['/questionnaire/review']);
        }
      } else {
        this.stepError.set(
          res.error?.message || 'Unable to advance questionnaire. Please check your answer.'
        );
      }
    });
  }

  resetQuestionnaire(): void {
    this.qState.reset();
    this.confirmResetOpen.set(false);
    this.toast.show('Questionnaire reset.', 'info');
    this.startSession();
  }

  private validateCurrentAnswer(
    questionId: string,
    required: boolean,
    ans: DynamicAnswer | null
  ): string | null {
    if (!ans || (!ans.isUnknown && (ans.value === null || ans.value === undefined || ans.value === ''))) {
      return required ? 'Please provide an answer to continue.' : null;
    }

    if (questionId === 'farm_area' && !ans.isUnknown) {
      const num = Number(ans.value);
      if (Number.isNaN(num) || num <= 0) {
        return 'Farm area must be a positive number greater than 0.';
      }
    }

    if (questionId === 'farm_location') {
      const loc = ans.value as { state?: string; district?: string } | undefined;
      if (!loc?.state || !loc?.district?.trim()) {
        return 'Please select your State and enter your District.';
      }
    }

    if (questionId === 'fertilizer_applications' && Array.isArray(ans.value) && ans.value.length === 0) {
      return 'Please add at least one fertilizer entry or go back and select No.';
    }

    return null;
  }
}
