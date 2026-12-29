import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../models';
import { NormalizedFarmingContext } from '../../questionnaire/models/questionnaire-api.model';

export interface AgronomicCalculationResult {
  status: 'ready' | 'incomplete' | 'needs_review' | 'unsupported' | 'invalid' | 'experimental';
  actionable: boolean;
  crop: string | null;
  farmArea: {
    value: number | null;
    unit: string | null;
    hectares: number | null;
  };
  guideline: {
    id: string;
    version: string;
    reviewStatus: string;
    methodology: string;
    sourceReferences: Array<{ publisher: string; title: string; notes?: string }>;
  } | null;
  soilInterpretation: Array<{
    key: string;
    value: number | null;
    unit: string | null;
    classification: string;
    laboratoryStatus: string | null;
    classificationSource: string | null;
  }>;
  nutrientRequirements: {
    basis: string;
    baseline: { N: number | null; P2O5: number | null; K2O: number | null };
    previousCredits: { N: number; P2O5: number; K2O: number };
    remaining: { N: number | null; P2O5: number | null; K2O: number | null };
    excess: { N: number; P2O5: number; K2O: number };
  } | null;
  fertilizerProducts: Array<{
    productId: string;
    fertilizerName: string;
    shortName: string;
    grade: string;
    kgPerHectare: number;
    kgPerAcre: number;
    totalFieldKg: number | null;
    restrictions: string[];
  }>;
  applicationSchedule: Array<{
    stageId: string;
    stageName: string;
    timingDescription: string | null;
    skipped: boolean;
    products: Array<{
      productId: string;
      productName: string;
      grade: string;
      kgPerHectare: number;
      totalFieldKg: number | null;
    }>;
    precautions: string[];
  }>;
  warnings: Array<{ code: string; message: string }>;
  calculationTrace: Array<Record<string, unknown>>;
}

@Injectable({
  providedIn: 'root',
})
export class RecommendationApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  calculate(
    farmingContext: NormalizedFarmingContext,
    bagWeightKg: number | null = null
  ): Observable<ApiResponse<AgronomicCalculationResult>> {
    return this.http
      .post<ApiResponse<AgronomicCalculationResult>>(`${this.baseUrl}/agronomy/calculate`, {
        farmingContext,
        bagWeightKg,
      })
      .pipe(
        catchError((err: HttpErrorResponse) => {
          const apiErr = err?.error?.error;
          return of({
            success: false,
            error: {
              code: apiErr?.code || 'AGRONOMY_UNAVAILABLE',
              message:
                apiErr?.message ||
                'Unable to reach the agronomy calculation engine. Please try again later.',
            },
          });
        })
      );
  }
}
