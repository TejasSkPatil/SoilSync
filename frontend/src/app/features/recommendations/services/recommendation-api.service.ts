import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../models';
import { NormalizedFarmingContext } from '../../questionnaire/models/questionnaire-api.model';

export interface UnifiedRecommendationResult {
  analysisId?: string;
  status: 'ready' | 'incomplete' | 'needs_review' | 'unsupported' | 'invalid' | 'experimental';
  actionable: boolean;
  farmSummary: {
    crop: string | null;
    cropStage: string | null;
    area: { value: number | null; unit: string | null; hectares: number | null };
    location: { state?: string | null; district?: string | null; village?: string | null } | null;
    season: string | null;
    irrigationMethod: string | null;
    selectedSampleIndex: number;
  };
  soilAnalysis: {
    measurements: Array<{ key: string; value: number | string | null; unit: string | null }>;
    classifications: Array<{
      key: string;
      value: number | string | null;
      unit: string | null;
      basis?: string | null;
      qualifier?: string | null;
      classification: string | null;
      laboratoryStatus: string | null;
      classificationSource: string | null;
    }>;
    warnings: Array<{ code: string; message: string }>;
  };
  machineLearning: {
    status: string;
    modelVersion: string | null;
    predictedCategory: string | null;
    usedForSelection: boolean;
    acceptedCandidates: Array<{ label: string; productId: string; displayName: string; grade: string }>;
    rejectedCandidates: Array<{ label: string; reason: string }>;
    warnings: string[];
  };
  agronomy: {
    guideline?: {
      id: string;
      version: string;
      reviewStatus: string;
      methodology: string;
      sourceReferences: Array<{ publisher: string; title: string; notes?: string }>;
    } | null;
    nutrientRequirements: {
      basis: string;
      baseline: { N: number | null; P2O5: number | null; K2O: number | null };
      previousCredits: { N: number; P2O5: number; K2O: number };
      remaining: { N: number | null; P2O5: number | null; K2O: number };
      excess: { N: number; P2O5: number; K2O: number };
    } | null;
    fertilizers: Array<{
      productId: string;
      fertilizerName: string;
      shortName: string;
      grade: string;
      kgPerHectare: number;
      kgPerAcre: number;
      totalFieldKg: number | null;
      restrictions: string[];
      timing?: string;
      method?: string;
      reason?: string;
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
  };
  explanation: {
    source: 'gemini' | 'deterministic_template' | 'unavailable';
    promptVersion: string | null;
    summary: string;
    sections?: Array<{ id: string; title: string; text: string }>;
    soilInsights: Array<{ factId: string; explanation: string }>;
    fertilizerReasons: Array<{ productId: string; factIds: string[]; explanation: string }>;
    scheduleExplanation: string[];
    irrigationGuidance: string[];
    organicInputGuidance: string[];
    precautions: string[];
    nextSteps: string[];
  };
  quality: {
    soilVerified: boolean;
    questionnaireComplete: boolean;
    guidelineApproved?: boolean;
    nutrientBalanceValidated: boolean;
    mlAssistanceAvailable: boolean;
    aiExplanationAvailable: boolean;
  };
  provenance: {
    engineVersion?: string;
    guidelineId?: string | null;
    guidelineVersion?: string | null;
    selectionSource: string;
    mlModelVersion?: string | null;
    explanationSource: string;
    calculatedAt: string;
  };
  warnings: Array<{ code: string; message: string }>;
  requiredActions: string[];
  references: Array<{ publisher: string; title: string; notes?: string }>;
  calculationTrace: Array<Record<string, unknown>>;
}

@Injectable({
  providedIn: 'root',
})
export class RecommendationApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  ask(
    analysisId: string,
    question: string,
    language = 'Auto',
    history: Array<{ question: string; answer: string }> = []
  ): Observable<ApiResponse<{ answer: string }>> {
    return this.http.post<ApiResponse<{ answer: string }>>(
      `${this.baseUrl}/recommendations/chat`,
      { analysisId, question, language, history: history.slice(-4) },
      { withCredentials: true, headers: { 'x-soilsync-request': '1' } }
    );
  }

  generate(
    farmingContext: NormalizedFarmingContext,
    bagWeightKg: number | null = null
  ): Observable<ApiResponse<UnifiedRecommendationResult>> {
    return this.http
      .post<ApiResponse<UnifiedRecommendationResult>>(
        `${this.baseUrl}/recommendations/generate`,
        {
          farmingContext,
          bagWeightKg,
        },
        {
          withCredentials: true,
        }
      )
      .pipe(
        catchError((err: HttpErrorResponse) => {
          const apiErr = err?.error?.error;
          return of({
            success: false,
            error: {
              code: apiErr?.code || 'RECOMMENDATION_UNAVAILABLE',
              message:
                apiErr?.message ||
                'Unable to reach the recommendation service. Please try again later.',
            },
          });
        })
      );
  }
}
