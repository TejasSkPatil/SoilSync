import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, SoilParameter } from '../models';

@Injectable({
  providedIn: 'root',
})
export class SoilReportService {
  private readonly api = inject(ApiService);

  extractReport(file: File): Observable<ApiResponse<{ parameters: SoilParameter[] }>> {
    const formData = new FormData();
    formData.append('report', file);
    return this.api.post<FormData, ApiResponse<{ parameters: SoilParameter[] }>>(
      '/extract',
      formData,
      (err) => ({
        success: false,
        error: {
          code: err?.status === 404 ? 'NOT_IMPLEMENTED' : 'BACKEND_UNAVAILABLE',
          message:
            err?.status === 404
              ? 'AI report extraction endpoint (/api/extract) is scheduled for Phase 4.'
              : 'Unable to reach the backend extraction service.',
        },
      })
    );
  }

  validateReportFile(file: File | null, maxSizeMb = 10): string | null {
    if (!file) {
      return 'Please select a soil report file to continue.';
    }
    if (file.size === 0) {
      return 'The selected file is empty. Please choose a valid soil report.';
    }
    const maxBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      return `File size exceeds the ${maxSizeMb} MB limit. Please upload a smaller file.`;
    }
    const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = allowedExtensions.some((ext) => lowerName.endsWith(ext));
    if (!allowedMimeTypes.includes(file.type) && !hasValidExt) {
      return 'Unsupported file format. Please upload a PDF, JPG, JPEG, or PNG file.';
    }
    return null;
  }

  createBlobPreviewUrl(file: File): Observable<string | null> {
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      return of(URL.createObjectURL(file));
    }
    return of(null);
  }
}
