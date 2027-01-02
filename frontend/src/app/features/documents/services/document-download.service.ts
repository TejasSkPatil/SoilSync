import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface PdfBlobResult {
  blob: Blob;
  filename: string;
}

@Injectable({
  providedIn: 'root',
})
export class DocumentDownloadService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  fetchSavedReportPdf(reportId: string, inline = false): Observable<PdfBlobResult> {
    const endpoint = inline
      ? `${this.baseUrl}/reports/${encodeURIComponent(reportId)}/pdf/preview`
      : `${this.baseUrl}/reports/${encodeURIComponent(reportId)}/pdf`;

    return this.http
      .get(endpoint, {
        observe: 'response',
        responseType: 'blob',
        withCredentials: true,
      })
      .pipe(
        map((res) => this.extractPdfResponse(res, `SoilSync_${reportId}.pdf`))
      );
  }

  fetchAnalysisPdf(analysisId: string): Observable<PdfBlobResult> {
    return this.http
      .post(
        `${this.baseUrl}/documents/analysis-pdf`,
        { analysisId },
        {
          observe: 'response',
          responseType: 'blob',
          withCredentials: true,
          headers: { 'X-SoilSync-Request': '1' },
        }
      )
      .pipe(
        map((res) => this.extractPdfResponse(res, `SoilSync_${analysisId}.pdf`))
      );
  }

  triggerBrowserDownload(blob: Blob, filename: string): void {
    const objectUrl = URL.createObjectURL(blob);
    try {
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
  }

  private extractPdfResponse(res: HttpResponse<Blob>, fallbackFilename: string): PdfBlobResult {
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="([^"]+)"/i);
    const filename = match?.[1] || fallbackFilename;
    const blob = res.body ?? new Blob([], { type: 'application/pdf' });
    return { blob, filename };
  }
}
