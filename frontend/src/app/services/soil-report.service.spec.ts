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
          message: 'Report reading is temporarily unavailable.',
        },
      },
      { status: 503, statusText: 'Service Unavailable' },
    );

    expect(finalEvent).toEqual({
      success: false,
      error: {
        code: 'AI_SERVICE_UNAVAILABLE',
        message: 'Report reading is temporarily unavailable.',
        details: undefined,
      },
    });
  });

  it('keeps provider diagnostics out of the upload error', () => {
    const file = new File(['test'], 'test.pdf');
    let message = '';
    service.extractReport(file, true).subscribe(event => {
      if (event.stage === 'done') message = event.response?.error?.message ?? '';
    });
    httpMock.expectOne('/api/soil-reports/extract').flush(
      { error: { message: 'Configured NVIDIA model is unavailable.' } },
      { status: 503, statusText: 'Unavailable' },
    );
    expect(message).toContain('enter your soil values manually');
    expect(message).not.toMatch(/nvidia|gemini|nemotron/i);
  });

  it('gets public consent metadata and binds the processor to the upload', () => {
    let name: string | undefined;
    service.getExtractionProvider().subscribe((info) => (name = info?.name));
    httpMock.expectOne('/api/soil-reports/provider').flush({
      success: true,
      data: { name: 'synthetic', displayName: 'Test processor' },
    });
    service.extractReport(new File(['test'], 'test.pdf'), true, name).subscribe();
    const req = httpMock.expectOne('/api/soil-reports/extract');
    expect(req.request.body.get('consentProvider')).toBe('synthetic');
    req.flush({ success: false });
  });
});
