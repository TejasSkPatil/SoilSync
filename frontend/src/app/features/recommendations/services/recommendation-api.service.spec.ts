import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RecommendationApiService } from './recommendation-api.service';
import { NormalizedFarmingContext } from '../../questionnaire/models/questionnaire-api.model';

describe('RecommendationApiService', () => {
  let service: RecommendationApiService;
  let httpMock: HttpTestingController;

  const sampleContext: NormalizedFarmingContext = {
    schemaVersion: '1.0',
    crop: { type: 'maize', variety: null, stage: 'planning', sowingDate: null, targetYield: null },
    farm: {
      area: { value: 2, unit: 'acre', areaHectares: 0.80937, conversionStatus: 'converted' },
      location: { state: 'Maharashtra', district: 'Pune', village: null },
      season: 'kharif',
      rainfallConditions: null,
    },
    irrigation: { method: 'drip', frequency: null, waterAvailability: 'sufficient', drainage: null, source: null },
    soil: { selectedSampleIndex: 1, texture: null, soilType: null, verifiedParameters: [] },
    history: {
      previousCrop: 'soybean',
      residueHandling: null,
      fallowDuration: null,
      fertilizerApplied: false,
      fertilizerApplications: [],
      organicManureApplied: false,
      organicApplications: [],
    },
    farmingProblems: [],
    dataQuality: { missingFields: [], warnings: [], questionnaireComplete: true, recommendationReadiness: 'ready' },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RecommendationApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls POST /api/agronomy/calculate and returns structured result', () => {
    let result: unknown;
    service.calculate(sampleContext).subscribe((res) => {
      result = res;
    });

    const req = httpMock.expectOne('/api/agronomy/calculate');
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      data: {
        status: 'needs_review',
        actionable: false,
        crop: 'maize',
        farmArea: { value: 2, unit: 'acre', hectares: 0.80937 },
        guideline: null,
        soilInterpretation: [],
        nutrientRequirements: null,
        fertilizerProducts: [],
        applicationSchedule: [],
        warnings: [{ code: 'GUIDELINE_REVIEW_REQUIRED', message: 'Review needed' }],
        calculationTrace: [],
      },
    });

    expect((result as { success: boolean }).success).toBe(true);
  });
});
