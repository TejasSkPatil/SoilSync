import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, SoilParameter } from '../../../models';
import {
  DynamicAnswer,
  QuestionnaireCompleteData,
  QuestionnaireStepData,
} from '../models/questionnaire-api.model';

export interface SoilContextPayload {
  sampleIndex: number;
  parameters: Array<{
    key: string;
    value: number | string | null;
    unit: string | null;
    basis?: string | null;
    fraction?: string | null;
    qualifier?: string | null;
    laboratoryStatus?: string | null;
    verificationStatus: string;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class QuestionnaireApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  buildSoilContext(sampleIndex: number, params: SoilParameter[]): SoilContextPayload {
    return {
      sampleIndex,
      parameters: params
        .filter((p) => p.measurement.value !== null)
        .map((p) => ({
          key: p.key,
          value: p.measurement.value,
          unit: p.measurement.unit ?? null,
          basis: p.basis,
          fraction: p.fraction,
          qualifier: p.qualifier,
          laboratoryStatus: p.laboratoryStatus,
          verificationStatus: p.status,
        })),
    };
  }

  start(soilReport: SoilContextPayload): Observable<ApiResponse<QuestionnaireStepData>> {
    return this.http
      .post<ApiResponse<QuestionnaireStepData>>(`${this.baseUrl}/questionnaire/start`, {
        schemaVersion: '1.0',
        soilReport,
        answers: [],
      })
      .pipe(catchError((err: HttpErrorResponse) => of(this.mapError(err))));
  }

  next(
    soilReport: SoilContextPayload,
    answers: DynamicAnswer[],
    useAi = true
  ): Observable<ApiResponse<QuestionnaireStepData>> {
    return this.http
      .post<ApiResponse<QuestionnaireStepData>>(`${this.baseUrl}/questionnaire/next`, {
        schemaVersion: '1.0',
        soilReport,
        answers,
        useAi,
      })
      .pipe(catchError((err: HttpErrorResponse) => of(this.mapError(err))));
  }

  complete(
    soilReport: SoilContextPayload,
    answers: DynamicAnswer[]
  ): Observable<ApiResponse<QuestionnaireCompleteData>> {
    return this.http
      .post<ApiResponse<QuestionnaireCompleteData>>(`${this.baseUrl}/questionnaire/complete`, {
        schemaVersion: '1.0',
        soilReport,
        answers,
      })
      .pipe(catchError((err: HttpErrorResponse) => of(this.mapError(err))));
  }

  private mapError(err: HttpErrorResponse): ApiResponse<never> {
    const apiErr = err?.error?.error;
    return {
      success: false,
      error: {
        code: apiErr?.code || 'BACKEND_UNAVAILABLE',
        message:
          apiErr?.message ||
          'Unable to reach the questionnaire service. Please check your connection and try again.',
        details: apiErr?.details,
      },
    };
  }
}
