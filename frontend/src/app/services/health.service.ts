import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  ApiHealthResponse,
  DatabaseHealthResponse,
  MlHealthResponse,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class HealthService {
  private readonly api = inject(ApiService);

  getBackendHealth(): Observable<ApiHealthResponse> {
    return this.api.get<ApiHealthResponse>('/health', () => ({
      status: 'unreachable',
      service: 'soilsync-backend',
      timestamp: new Date().toISOString(),
    }));
  }

  getDatabaseHealth(): Observable<DatabaseHealthResponse> {
    return this.api.get<DatabaseHealthResponse>('/health/database', (err) => ({
      service: 'mongodb',
      status: err?.error?.status || 'unreachable',
      connected: false,
      ping: false,
      message: err?.error?.message || 'Unable to reach backend database health check',
      timestamp: new Date().toISOString(),
    }));
  }

  getMlHealth(): Observable<MlHealthResponse> {
    return this.api.get<MlHealthResponse>('/health/ml', (err) => ({
      service: 'soilsync-ml',
      status: err?.error?.status || 'unreachable',
      reachable: false,
      modelAvailable: false,
      message: err?.error?.message || 'Unable to reach ML health check',
      timestamp: new Date().toISOString(),
    }));
  }
}
