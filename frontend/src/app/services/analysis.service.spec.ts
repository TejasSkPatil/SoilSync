import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AnalysisService } from '../services/analysis.service';
import { createEmptySoilParameters } from '../core';
import { createEmptyFarmDetails } from '../state/analysis-state.service';

describe('AnalysisService API Error Handling', () => {
  let service: AnalysisService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AnalysisService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('returns honest error without silently substituting demo data when backend is unavailable', () => {
    let resultData: unknown;
    service
      .analyzeSoil({
        soilParameters: createEmptySoilParameters(),
        farmDetails: createEmptyFarmDetails(),
      })
      .subscribe((res) => {
        resultData = res;
      });

    const req = httpMock.expectOne('/api/analyze');
    req.flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });

    expect(resultData).toEqual({
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Soil analysis endpoint (/api/analyze) is not enabled on the backend yet.',
      },
    });
  });
});
