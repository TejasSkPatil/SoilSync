import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../models';
import {
  ReportComparisonResult,
  ReportListResponse,
  ReportQueryFilter,
  SavedReportDetail,
  SavedReportSummary,
} from '../models/report.model';

@Injectable({
  providedIn: 'root',
})
export class ReportHistoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private readonly csrfHeaders = { 'X-SoilSync-Request': '1' };

  saveReport(payload: {
    analysisId: string;
    title: string;
    saveConsent: true;
    idempotencyKey?: string;
  }): Observable<
    ApiResponse<{
      reportId: string;
      title: string;
      saved: boolean;
      favorite: boolean;
      duplicate?: boolean;
    }>
  > {
    return this.http
      .post<
        ApiResponse<{
          reportId: string;
          title: string;
          saved: boolean;
          favorite: boolean;
          duplicate?: boolean;
        }>
      >(`${this.baseUrl}/reports`, payload, {
        withCredentials: true,
        headers: this.csrfHeaders,
      })
      .pipe(catchError((err) => of(this.mapError<{ reportId: string; title: string; saved: boolean; favorite: boolean; duplicate?: boolean }>(err, 'Your report could not be saved. Please try again.'))));
  }

  listReports(filter: ReportQueryFilter = {}): Observable<ApiResponse<ReportListResponse>> {
    let params = new HttpParams();
    if (filter.page) params = params.set('page', String(filter.page));
    if (filter.limit) params = params.set('limit', String(filter.limit));
    if (filter.search) params = params.set('search', filter.search);
    if (filter.crop && filter.crop !== 'all') params = params.set('crop', filter.crop);
    if (filter.status && filter.status !== 'all') params = params.set('status', filter.status);
    if (filter.favorite && filter.favorite !== 'all') params = params.set('favorite', filter.favorite);
    if (filter.dateFrom) params = params.set('dateFrom', filter.dateFrom);
    if (filter.dateTo) params = params.set('dateTo', filter.dateTo);
    if (filter.sort) params = params.set('sort', filter.sort);

    return this.http
      .get<ApiResponse<ReportListResponse>>(`${this.baseUrl}/reports`, {
        params,
        withCredentials: true,
      })
      .pipe(catchError((err) => of(this.mapError<ReportListResponse>(err, 'Your reports could not be loaded. Please try again.'))));
  }

  getReport(reportId: string): Observable<ApiResponse<SavedReportDetail>> {
    return this.http
      .get<ApiResponse<SavedReportDetail>>(
        `${this.baseUrl}/reports/${encodeURIComponent(reportId)}`,
        { withCredentials: true }
      )
      .pipe(catchError((err) => of(this.mapError<SavedReportDetail>(err, 'This report is unavailable or you no longer have access.'))));
  }

  updateReport(
    reportId: string,
    updates: { title?: string; favorite?: boolean }
  ): Observable<ApiResponse<SavedReportSummary>> {
    return this.http
      .patch<ApiResponse<SavedReportSummary>>(
        `${this.baseUrl}/reports/${encodeURIComponent(reportId)}`,
        updates,
        {
          withCredentials: true,
          headers: this.csrfHeaders,
        }
      )
      .pipe(catchError((err) => of(this.mapError<SavedReportSummary>(err, 'Unable to update report details.'))));
  }

  deleteReport(reportId: string): Observable<ApiResponse<{ reportId: string; deleted: boolean }>> {
    return this.http
      .delete<ApiResponse<{ reportId: string; deleted: boolean }>>(
        `${this.baseUrl}/reports/${encodeURIComponent(reportId)}`,
        {
          withCredentials: true,
          headers: this.csrfHeaders,
        }
      )
      .pipe(catchError((err) => of(this.mapError<{ reportId: string; deleted: boolean }>(err, 'Unable to delete the report. Please try again.'))));
  }

  compareReports(reportIds: [string, string]): Observable<ApiResponse<ReportComparisonResult>> {
    return this.http
      .post<ApiResponse<ReportComparisonResult>>(
        `${this.baseUrl}/reports/compare`,
        { reportIds },
        {
          withCredentials: true,
          headers: this.csrfHeaders,
        }
      )
      .pipe(catchError((err) => of(this.mapError<ReportComparisonResult>(err, 'Unable to compare the selected reports.'))));
  }

  private mapError<T>(err: HttpErrorResponse, fallbackMessage: string): ApiResponse<T> {
    const apiErr = err?.error?.error;
    return {
      success: false,
      error: {
        code: apiErr?.code || 'REQUEST_FAILED',
        message: apiErr?.message || fallbackMessage,
      },
    };
  }
}
