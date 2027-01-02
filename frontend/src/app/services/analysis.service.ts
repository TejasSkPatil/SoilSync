import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { AnalysisRequest, AnalysisResult, ApiResponse } from '../models';

@Injectable({
  providedIn: 'root',
})
export class AnalysisService {
  private readonly api = inject(ApiService);

  analyzeSoil(payload: AnalysisRequest): Observable<ApiResponse<AnalysisResult>> {
    return this.api.post<AnalysisRequest, ApiResponse<AnalysisResult>>(
      '/analyze',
      payload,
      (err) => ({
        success: false,
        error: {
          code: err?.status === 404 ? 'NOT_IMPLEMENTED' : 'BACKEND_UNAVAILABLE',
          message:
            err?.status === 404
              ? 'Soil analysis endpoint (/api/analyze) is not enabled on the backend yet.'
              : 'Unable to reach the SoilSync analysis backend. Please try again later or view sample results.',
        },
      })
    );
  }
}
