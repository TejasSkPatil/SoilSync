import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApiResponse,
  ExtractionResponseData,
  SoilParameter,
  ParameterVerificationStatus,
} from '../models';

export interface ExtractionProgressEvent {
  stage: 'uploading' | 'processing' | 'done';
  uploadPercent?: number;
  response?: ApiResponse<ExtractionResponseData>;
}

export interface ValidationPayloadItem extends Pick<
  SoilParameter,
  | 'sampleId'
  | 'readingId'
  | 'originalLabel'
  | 'basis'
  | 'originalBasis'
  | 'fraction'
  | 'qualifier'
  | 'laboratoryStatus'
  | 'measurementType'
  | 'sourcePage'
> {
  originalValueText?: string | null;
  evidenceIds?: string[];
  key: string;
  value: number | string | null;
  unit?: string | null;
  originalValue?: number | string | null;
  originalUnit?: string | null;
}

export interface ValidationResponseData {
  valid: boolean;
  parameters: Array<
    ValidationPayloadItem & {
      corrected?: boolean;
      provenanceTrusted?: false;
      unit: string | null;
      verificationStatus: ParameterVerificationStatus;
      warnings: string[];
      errors: string[];
    }
  >;
  warnings: string[];
  errors: string[];
}

@Injectable({
  providedIn: 'root',
})
export class SoilReportService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  getExtractionProvider() {
    return this.http
      .get<ApiResponse<{ name: string; displayName: string }>>(
        this.baseUrl + '/soil-reports/provider',
      )
      .pipe(
        map((response) => response.data ?? null),
        catchError(() => of(null)),
      );
  }

  extractReport(
    file: File,
    consent: boolean,
    consentProvider?: string,
  ): Observable<ExtractionProgressEvent> {
    const formData = new FormData();
    formData.append('report', file);
    if (consentProvider) formData.append('consentProvider', consentProvider);
    formData.append('consent', consent ? 'true' : 'false');

    return this.http
      .post<ApiResponse<ExtractionResponseData>>(`${this.baseUrl}/soil-reports/extract`, formData, {
        reportProgress: true,
        observe: 'events',
      })
      .pipe(
        map((event): ExtractionProgressEvent => {
          if (event.type === HttpEventType.UploadProgress) {
            const percent = event.total
              ? Math.round((100 * event.loaded) / event.total)
              : undefined;
            return { stage: 'uploading', uploadPercent: percent };
          }
          if (event.type === HttpEventType.Response) {
            return {
              stage: 'done',
              response: event.body ?? {
                success: false,
                error: {
                  code: 'INVALID_EXTRACTION_RESPONSE',
                  message: 'Empty response received from extraction service.',
                },
              },
            };
          }
          return { stage: 'processing' };
        }),
        catchError((err: HttpErrorResponse): Observable<ExtractionProgressEvent> => {
          const apiError = err?.error?.error;
          return of({
            stage: 'done',
            response: {
              success: false,
              error: {
                code: apiError?.code || 'AI_SERVICE_UNAVAILABLE',
                message:
                  (typeof apiError?.message === 'string' && !/gemini|nvidia|nemotron/i.test(apiError.message)
                    ? apiError.message : null) ||
                  'Report reading is temporarily unavailable. You can still enter your soil values manually.',
                details: apiError?.details,
              },
            },
          });
        }),
      );
  }

  validateReviewedParameters(
    parameters: ValidationPayloadItem[],
  ): Observable<ApiResponse<ValidationResponseData>> {
    return this.http
      .post<ApiResponse<ValidationResponseData>>(`${this.baseUrl}/soil-reports/validate`, {
        parameters,
      })
      .pipe(
        catchError((err: HttpErrorResponse) => {
          const apiError = err?.error?.error;
          return of({
            success: false,
            error: {
              code: apiError?.code || 'BACKEND_UNAVAILABLE',
              message:
                apiError?.message ||
                'Unable to validate soil parameters with the backend right now.',
              details: apiError?.details,
            },
          });
        }),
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
      return 'Your report exceeds the supported file size. Please choose a smaller file.';
    }
    const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const lowerName = file.name.toLowerCase();
    const hasValidExt = allowedExtensions.some((ext) => lowerName.endsWith(ext));
    if (!allowedMimeTypes.includes(file.type) && !hasValidExt) {
      return 'Please upload a PDF, JPG or PNG soil report.';
    }
    return null;
  }

  createBlobPreviewUrl(file: File): Observable<string | null> {
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      return of(URL.createObjectURL(file));
    }
    return of(null);
  }

  toValidationPayload(params: SoilParameter[]): ValidationPayloadItem[] {
    return params.map((p) => ({
      sampleId: p.sampleId,
      readingId: p.readingId,
      originalLabel: p.originalLabel,
      originalValueText:
        p.measurement.originalValueText === undefined
          ? p.rawValue
          : p.measurement.originalValueText,
      basis: p.basis,
      originalBasis: p.originalBasis,
      fraction: p.fraction,
      qualifier: p.qualifier,
      laboratoryStatus: p.laboratoryStatus,
      measurementType: p.measurementType,
      sourcePage: p.sourcePage,
      evidenceIds: p.evidence?.map((cell) => cell.evidenceId),
      key: p.key,
      value: p.measurement.value,
      unit: p.measurement.unit,
      originalValue: p.measurement.originalValue ?? null,
      originalUnit: p.measurement.originalUnit ?? null,
    }));
  }
}
