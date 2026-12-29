import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { MlHealthResponse } from '../models';

@Injectable({
  providedIn: 'root',
})
export class MlService {
  private readonly api = inject(ApiService);

  getStatus(): Observable<MlHealthResponse> {
    return this.api.get<MlHealthResponse>('/health/ml', (err) => ({
      service: 'soilsync-ml',
      status: err?.error?.status || 'unreachable',
      reachable: false,
      modelAvailable: false,
      message: 'Unable to reach ML service status endpoint.',
      timestamp: new Date().toISOString(),
    }));
  }
}
