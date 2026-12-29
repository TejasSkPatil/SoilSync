import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, ReportHistory } from '../models';

@Injectable({
  providedIn: 'root',
})
export class HistoryService {
  private readonly api = inject(ApiService);

  getReports(): Observable<ApiResponse<ReportHistory[]>> {
    return this.api.get<ApiResponse<ReportHistory[]>>('/reports', (err) => ({
      success: false,
      error: {
        code: err?.status === 404 ? 'NOT_IMPLEMENTED' : 'BACKEND_UNAVAILABLE',
        message:
          err?.status === 404
            ? 'Report history persistence (/api/reports) is scheduled for Phase 8.'
            : 'Unable to fetch report history from the backend.',
      },
    }));
  }

  getReportById(id: string): Observable<ApiResponse<ReportHistory>> {
    return this.api.get<ApiResponse<ReportHistory>>(
      `/reports/${encodeURIComponent(id)}`,
      (err) => ({
        success: false,
        error: {
          code: err?.status === 404 ? 'NOT_IMPLEMENTED' : 'BACKEND_UNAVAILABLE',
          message: 'Report detail endpoint (/api/reports/:id) is not available yet.',
        },
      })
    );
  }

  deleteReport(id: string): Observable<ApiResponse<void>> {
    return this.api.post<{ id: string }, ApiResponse<void>>(
      `/reports/${encodeURIComponent(id)}/delete`,
      { id },
      () => ({
        success: false,
        error: {
          code: 'NOT_IMPLEMENTED',
          message: 'Report deletion is scheduled for Phase 8.',
        },
      })
    );
  }
}
