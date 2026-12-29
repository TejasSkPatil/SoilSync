import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AnalysisResult, ApiResponse } from '../models';

@Injectable({
  providedIn: 'root',
})
export class RecommendationService {
  private readonly api = inject(ApiService);

  saveReport(result: AnalysisResult): Observable<ApiResponse<{ id: string }>> {
    return this.api.post<AnalysisResult, ApiResponse<{ id: string }>>(
      '/reports',
      result,
      (err) => ({
        success: false,
        error: {
          code: err?.status === 404 ? 'NOT_IMPLEMENTED' : 'BACKEND_UNAVAILABLE',
          message:
            err?.status === 404
              ? 'Saving reports to MongoDB (/api/reports) is scheduled for Phase 8.'
              : 'Unable to reach the backend to save this report.',
        },
      })
    );
  }

  getPdfUrl(reportId: string): string {
    return `/api/reports/${encodeURIComponent(reportId)}/pdf`;
  }
}
