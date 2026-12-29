import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApiHealthResponse,
  DatabaseHealthResponse,
  MlHealthResponse,
} from '../models/health.model';

@Injectable({
  providedIn: 'root',
})
export class HealthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getBackendHealth(): Observable<ApiHealthResponse> {
    return this.http.get<ApiHealthResponse>(`${this.baseUrl}/health`).pipe(
      catchError(() =>
        of({
          status: 'unreachable',
          service: 'soilsync-backend',
          timestamp: new Date().toISOString(),
        })
      )
    );
  }

  getDatabaseHealth(): Observable<DatabaseHealthResponse> {
    return this.http.get<DatabaseHealthResponse>(`${this.baseUrl}/health/database`).pipe(
      catchError((err) =>
        of({
          service: 'mongodb',
          status: err?.error?.status || 'unreachable',
          connected: false,
          ping: false,
          message: err?.error?.message || 'Unable to reach backend database health check',
          timestamp: new Date().toISOString(),
        })
      )
    );
  }

  getMlHealth(): Observable<MlHealthResponse> {
    return this.http.get<MlHealthResponse>(`${this.baseUrl}/health/ml`).pipe(
      catchError((err) =>
        of({
          service: 'soilsync-ml',
          status: err?.error?.status || 'unreachable',
          reachable: false,
          modelAvailable: false,
          message: err?.error?.message || 'Unable to reach ML health check',
          timestamp: new Date().toISOString(),
        })
      )
    );
  }
}
