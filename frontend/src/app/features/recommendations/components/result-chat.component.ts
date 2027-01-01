import { LanguageService } from '../../../core/i18n/language.service';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { Component, Input, inject, linkedSignal, signal } from '@angular/core';
import { RecommendationApiService } from '../services/recommendation-api.service';

@Component({
  imports: [LocalizePipe],
  selector: 'app-result-chat',
  standalone: true,
  template: `
    <section class="no-print mt-6 rounded-2xl border border-green-200 bg-green-50 p-4 sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-display text-lg font-bold text-green-900">{{ 'Ask a follow-up' | localize }}</h2>
        <label class="text-sm font-medium text-green-900">{{ 'Reply language' | localize }}
          <select #language [value]="replyLanguage()" (change)="replyLanguage.set(language.value)" [disabled]="busy()"
            class="ml-1 rounded-lg border border-green-300 bg-white p-2">
            <option value="Auto">{{ 'Auto' | localize }}</option>
            <option value="English">English</option>
            <option value="Hindi">हिन्दी</option>
            <option value="Marathi">मराठी</option>
          </select>
        </label>
      </div>
      <p class="mt-1 text-sm text-slate-700">
        {{ 'SoilSync uses this analysis and your last four exchanges on this page. Leave out personal details.' | localize }}
      </p>
      <div aria-live="polite" class="text-sm [overflow-wrap:anywhere]">
        @for (turn of turns(); track $index) {
          <p class="ml-auto mt-4 w-fit max-w-[90%] rounded-xl bg-green-800 px-4 py-3 text-white">{{ turn.question }}</p>
          <p class="mt-2 whitespace-pre-line rounded-xl bg-white p-4 text-slate-800"><strong class="mb-1 block text-green-800">SoilSync</strong>{{ turn.answer }}</p>
        }
        @if (busy()) { <p class="mt-3 text-green-900">{{ 'Thinking…' | localize }}</p> }
        @if (error()) { <p role="alert" class="mt-3 text-amber-900">{{ error() | localize }}</p> }
      </div>
      <div class="mt-4 flex flex-wrap gap-2">
        @for (prompt of prompts; track prompt) {
          <button type="button" [disabled]="busy()" (click)="box.value = languageService.localize(prompt); ask(box)"
            class="rounded-full border border-green-300 bg-white px-3 py-2 text-sm font-medium text-green-800">{{ prompt | localize }}</button>
        }
      </div>
      <form (submit)="$event.preventDefault(); ask(box)" class="mt-3 flex flex-col gap-2 sm:flex-row">
        <input #box maxlength="500" required [disabled]="busy()" aria-label="{{ 'Question about your soil' | localize }}"
          placeholder="{{ 'Ask about a reading or warning…' | localize }}" class="min-w-0 flex-1 rounded-xl border border-green-200 bg-white p-3 text-base" />
        <button [disabled]="busy()" type="submit" class="rounded-xl bg-green-800 px-5 py-3 font-semibold text-white disabled:opacity-60">{{ 'Ask SoilSync' | localize }}</button>
      </form>
    </section>
  `,
})
export class ResultChatComponent {
  @Input({ required: true }) analysisId!: string;
  private readonly api = inject(RecommendationApiService);
  readonly languageService = inject(LanguageService);
  readonly replyLanguage = linkedSignal<string>(() => {
    const current = this.languageService.currentLanguage();
    return this.languageService.supportedLanguages.find(option => option.code === current)?.label ?? 'English';
  });
  readonly prompts = ['Why these fertilizer choices?', 'What should I verify next?', 'How can I improve my soil?', 'Explain the application schedule'];
  readonly turns = signal<Array<{ question: string; answer: string }>>([]);
  readonly busy = signal(false);
  readonly error = signal('');

  ask(box: HTMLInputElement): void {
    const question = box.value.trim();
    if (!question || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.api.ask(this.analysisId, question, this.replyLanguage(), this.turns()).subscribe({
      next: response => {
        this.busy.set(false);
        const answer = response.data?.answer;
        if (response.success && answer) {
          this.turns.update(turns => [...turns, { question, answer }]);
          box.value = '';
        } else {
          this.error.set('No answer received. Please try again.');
        }
      },
      error: err => {
        this.busy.set(false);
        const code = err.error?.error?.code;
        if (code === 'CHAT_DISABLED') {
          this.error.set('Chat is not configured. You can still review your soil results.');
        } else if ([401, 404, 410].includes(err.status)) {
          this.error.set('This analysis session is unavailable. Please run the analysis again.');
        } else if (err.status === 429) {
          this.error.set('Too many questions. Please wait a few minutes and try again.');
        } else if (code === 'CHAT_INVALID_REPLY') {
          this.error.set('We could not verify the reply. Try asking about a specific soil reading.');
        } else {
          this.error.set('Chat is temporarily unavailable. Please try again later.');
        }
      },
    });
  }
}
