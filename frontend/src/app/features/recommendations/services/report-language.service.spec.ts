import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReportLanguageService, translatedReport } from './report-language.service';
import { UnifiedRecommendationResult } from './recommendation-api.service';

it('reuses translations per snapshot without altering the original values or sending them to the endpoint', () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), ReportLanguageService] });
  const service = TestBed.inject(ReportLanguageService);
  const http = TestBed.inject(HttpTestingController);
  const snapshot = {
    analysisId: 'sample',
    warnings: [],
    explanation: { summary: 'Test', soilInsights: [], precautions: [] },
    agronomy: { fertilizers: [{ totalFieldKg: 0, grade: '18-46-0', timing: 'At sowing' }] },
  } as unknown as UnifiedRecommendationResult;
  const render = () => service.load(snapshot, null, 'mr').subscribe(lines => {
    const translated = translatedReport(snapshot, lines);
    expect(translated.explanation.summary).toBe('चाचणी');
    expect(translated.agronomy.fertilizers[0]).toMatchObject({ totalFieldKg: 0, grade: '18-46-0', timing: 'पेरणीवेळी' });
    expect(snapshot.explanation.summary).toBe('Test');
  });
  render();
  render();
  const request = http.expectOne('/api/recommendations/translate');
  expect(request.request.body).toEqual({ analysisId: 'sample', language: 'mr' });
  request.flush({ success: true, data: [{ source: 'Test', text: 'चाचणी' }, { source: 'At sowing', text: 'पेरणीवेळी' }] });
  render();
  http.verify();
});
