import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SoilReportService } from '../services/soil-report.service';
import { AnalysisStateService } from '../state/analysis-state.service';
import { createEmptySoilParameters } from '../core';

describe('Soil Validation & AnalysisStateService', () => {
  let reportService: SoilReportService;
  let stateService: AnalysisStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    reportService = TestBed.inject(SoilReportService);
    stateService = TestBed.inject(AnalysisStateService);
  });

  it('rejects null, empty, oversized, and unsupported files', () => {
    expect(reportService.validateReportFile(null)).toContain('select a soil report');

    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(reportService.validateReportFile(emptyFile)).toContain('empty');

    const badType = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    expect(reportService.validateReportFile(badType)).toContain('Please upload a PDF, JPG or PNG soil report');

    const bigBuffer = new Uint8Array(11 * 1024 * 1024);
    const bigFile = new File([bigBuffer], 'large.pdf', { type: 'application/pdf' });
    expect(reportService.validateReportFile(bigFile, 10)).toContain('exceeds the supported file size');

    const validFile = new File(['%PDF-1.4'], 'soil-card.pdf', { type: 'application/pdf' });
    expect(reportService.validateReportFile(validFile, 10)).toBeNull();
  });

  it('preserves soil parameters and invalidates stale results when inputs change', () => {
    stateService.loadSampleAnalysisResult();
    expect(stateService.analysisResult()).not.toBeNull();
    expect(stateService.isDemoActive()).toBe(true);

    const manual = createEmptySoilParameters();
    manual[0].measurement.value = 210;
    stateService.setManualSoilParameters(manual);

    expect(stateService.analysisResult()).toBeNull();
    expect(stateService.isDemoActive()).toBe(false);
    expect(stateService.hasSoilInput()).toBe(true);
    expect(stateService.verifiedByUser()).toBe(false);
  });

  it('clears all sensitive state on resetAll()', () => {
    stateService.loadSampleAnalysisResult();
    stateService.resetAll();

    expect(stateService.selectedFile()).toBeNull();
    expect(stateService.hasSoilInput()).toBe(false);
    expect(stateService.verifiedByUser()).toBe(false);
    expect(stateService.analysisResult()).toBeNull();
    expect(stateService.isDemoActive()).toBe(false);
  });
});
