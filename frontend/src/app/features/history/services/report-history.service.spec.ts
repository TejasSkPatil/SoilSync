import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { ReportHistoryService } from './report-history.service';
import { DocumentDownloadService } from '../../documents/services/document-download.service';

describe('ReportHistoryService & DocumentDownloadService', () => {
  let historyService: ReportHistoryService;
  let docService: DocumentDownloadService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ReportHistoryService,
        DocumentDownloadService,
      ],
    });
    historyService = TestBed.inject(ReportHistoryService);
    docService = TestBed.inject(DocumentDownloadService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sends withCredentials and CSRF header when saving a report', () => {
    historyService
      .saveReport({
        analysisId: 'ANL-123456',
        title: 'Maize Kharif',
        saveConsent: true,
        idempotencyKey: 'key-1',
      })
      .subscribe((res) => {
        expect(res.success).toBe(true);
        expect(res.data?.reportId).toBe('SS-2026-TEST0001');
      });

    const req = httpMock.expectOne((r) => r.url.endsWith('/reports') && r.method === 'POST');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.get('X-SoilSync-Request')).toBe('1');
    req.flush({
      success: true,
      data: {
        reportId: 'SS-2026-TEST0001',
        title: 'Maize Kharif',
        saved: true,
        favorite: false,
      },
    });
  });

  it('fetches saved report PDF blob and extracts server filename', () => {
    docService.fetchSavedReportPdf('SS-2026-TEST0001', false).subscribe((result) => {
      expect(result.filename).toBe('SoilSync_Maize_SS-2026-TEST0001_2026-01-15.pdf');
      expect(result.blob.type).toBe('application/pdf');
    });

    const req = httpMock.expectOne((r) =>
      r.url.endsWith('/reports/SS-2026-TEST0001/pdf') && r.method === 'GET'
    );
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), {
      headers: {
        'Content-Disposition': 'attachment; filename="SoilSync_Maize_SS-2026-TEST0001_2026-01-15.pdf"',
      },
    });
  });
});
