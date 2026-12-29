import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { QuestionnaireApiService } from './questionnaire-api.service';

describe('QuestionnaireApiService', () => {
  let service: QuestionnaireApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(QuestionnaireApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('posts to /api/questionnaire/next and returns structured step response', () => {
    let responseData: unknown;
    service
      .next({ sampleIndex: 1, parameters: [] }, [{ questionId: 'crop_type', value: 'rice' }], true)
      .subscribe((res) => {
        responseData = res;
      });

    const req = httpMock.expectOne('/api/questionnaire/next');
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      data: {
        schemaVersion: '1.0',
        currentQuestion: { id: 'farm_area', title: 'Area?', type: 'numeric_with_unit', required: true },
        activeAnswers: [{ questionId: 'crop_type', value: 'rice' }],
        removedQuestionIds: [],
        progress: { answered: 1, remainingRequired: 7, estimatedTotal: 9 },
        selectionSource: 'rules',
        aiFallbackNotice: null,
        complete: false,
      },
    });

    expect((responseData as { success: boolean }).success).toBe(true);
  });
});
