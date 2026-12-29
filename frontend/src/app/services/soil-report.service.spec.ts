import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SoilReportService } from './soil-report.service';

describe('SoilReportService', () => {
  let service: SoilReportService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SoilReportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sends multipart FormData with consent to /api/soil-reports/extract', () => {
    const file = new File(['%PDF-1.4'], 'report.pdf', { type: 'application/pdf' });
    let finalEvent: unknown;

    service.extractReport(file, true).subscribe((ev) => {
      if (ev.stage === 'done') {
        finalEvent = ev.response;
      }
    });

    const req = httpMock.expectOne('/api/soil-reports/extract');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('consent')).toBe('true');

    req.flush({
      success: true,
      data: {
        documentType: 'soil_test_report',
        extractionStatus: 'needs_review',
        reportMetadata: {},
        samples: [],
      },
    });

    expect((finalEvent as { success: boolean }).success).toBe(true);
  });

  it('returns honest error when extraction fails without falling back to demo data', () => {
    const file = new File(['%PDF-1.4'], 'report.pdf', { type: 'application/pdf' });
    let finalEvent: unknown;

    service.extractReport(file, true).subscribe((ev) => {
      if (ev.stage === 'done') {
        finalEvent = ev.response;
      }
    });

    const req = httpMock.expectOne('/api/soil-reports/extract');
    req.flush(
      {
        success: false,
        error: {
          code: 'AI_SERVICE_UNAVAILABLE',
          message: 'AI report reading is temporarily unavailable.',
        },
      },
      { status: 503, statusText: 'Service Unavailable' }
    );

    expect(finalEvent).toEqual({
      success: false,
      error: {
        code: 'AI_SERVICE_UNAVAILABLE',
        message: 'AI report reading is temporarily unavailable.',
        details: undefined,
      },
    });
  });
});
