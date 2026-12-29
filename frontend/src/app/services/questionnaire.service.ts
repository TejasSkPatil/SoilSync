import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { ApiService } from './api.service';
import { QUESTIONNAIRE_QUESTIONS } from '../core/config/questionnaire.config';
import { ApiResponse, QuestionnaireQuestion } from '../models';

@Injectable({
  providedIn: 'root',
})
export class QuestionnaireService {
  private readonly api = inject(ApiService);

  getInitialQuestions(): Observable<readonly QuestionnaireQuestion[]> {
    return of(QUESTIONNAIRE_QUESTIONS);
  }

  fetchDynamicQuestions(context: Record<string, unknown>): Observable<ApiResponse<QuestionnaireQuestion[]>> {
    return this.api.post<Record<string, unknown>, ApiResponse<QuestionnaireQuestion[]>>(
      '/questions',
      context,
      () => ({
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Dynamic Gemini-generated questions (/api/questions) are scheduled for Phase 5.',
        },
      })
    );
  }
}
