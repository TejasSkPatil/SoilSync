import { Injectable, computed, signal } from '@angular/core';
import {
  DynamicAnswer,
  DynamicQuestion,
  NormalizedFarmingContext,
  QuestionnaireProgress,
  QuestionnaireStepData,
} from '../models/questionnaire-api.model';

@Injectable({
  providedIn: 'root',
})
export class QuestionnaireStateService {
  readonly currentQuestion = signal<DynamicQuestion | null>(null);
  readonly questionHistory = signal<DynamicQuestion[]>([]);
  readonly answers = signal<DynamicAnswer[]>([]);
  readonly progress = signal<QuestionnaireProgress>({
    answered: 0,
    remainingRequired: 1,
    estimatedTotal: 9,
  });
  readonly selectionSource = signal<'rules' | 'gemini' | 'deterministic_fallback'>('rules');
  readonly aiFallbackNotice = signal<string | null>(null);
  readonly complete = signal<boolean>(false);
  readonly normalizedContext = signal<NormalizedFarmingContext | null>(null);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly answerMap = computed(() => {
    const map = new Map<string, DynamicAnswer>();
    for (const a of this.answers()) {
      map.set(a.questionId, a);
    }
    return map;
  });

  readonly currentAnswer = computed<DynamicAnswer | null>(() => {
    const q = this.currentQuestion();
    if (!q) return null;
    return this.answerMap().get(q.id) ?? null;
  });

  applyStepResponse(data: QuestionnaireStepData): void {
    this.answers.set(data.activeAnswers);
    this.progress.set(data.progress);
    this.selectionSource.set(data.selectionSource);
    this.aiFallbackNotice.set(data.aiFallbackNotice);
    this.complete.set(data.complete);

    if (data.currentQuestion) {
      const nextQ = data.currentQuestion;
      this.currentQuestion.set(nextQ);
      this.questionHistory.update((history) => {
        const idx = history.findIndex((item) => item.id === nextQ.id);
        if (idx >= 0) {
          return history.slice(0, idx + 1);
        }
        return [...history, nextQ];
      });
    } else {
      this.currentQuestion.set(null);
    }
  }

  upsertAnswer(answer: DynamicAnswer): void {
    this.answers.update((list) => {
      const filtered = list.filter((a) => a.questionId !== answer.questionId);
      return [...filtered, answer];
    });
    this.normalizedContext.set(null);
  }

  navigateBackward(): boolean {
    const history = this.questionHistory();
    const current = this.currentQuestion();
    if (!current || history.length <= 1) {
      return false;
    }

    const currentIdx = history.findIndex((q) => q.id === current.id);
    if (currentIdx <= 0) {
      return false;
    }

    this.currentQuestion.set(history[currentIdx - 1]);
    this.complete.set(false);
    return true;
  }

  jumpToQuestion(questionId: string): boolean {
    const history = this.questionHistory();
    const match = history.find((q) => q.id === questionId);
    if (!match) return false;
    this.currentQuestion.set(match);
    this.complete.set(false);
    return true;
  }

  reset(): void {
    this.currentQuestion.set(null);
    this.questionHistory.set([]);
    this.answers.set([]);
    this.progress.set({ answered: 0, remainingRequired: 1, estimatedTotal: 9 });
    this.selectionSource.set('rules');
    this.aiFallbackNotice.set(null);
    this.complete.set(false);
    this.normalizedContext.set(null);
    this.loading.set(false);
    this.errorMessage.set(null);
  }
}
