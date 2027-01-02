import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { NormalizedFarmingContext } from '../../features/questionnaire/models/questionnaire-api.model';
import { ResultsComponent } from './results.component';

describe('Field results', () => {
  it('requests a field plan on entry, retries failures and restores the result without another request', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const state = TestBed.inject(AnalysisStateService);
    const http = TestBed.inject(HttpTestingController);
    const field = {
      crop: { type: 'cotton' },
      farm: { area: { value: 2, unit: 'acre' }, location: { state: 'Maharashtra' } },
      soil: { selectedSampleIndex: 1, verifiedParameters: [{ key: 'ph', value: 7, unit: 'pH' }] },
    } as NormalizedFarmingContext;
    state.pendingField.set(field);
    const fixture = TestBed.createComponent(ResultsComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Analyzing');
    const url = '/api/recommendations/generate';
    const request = http.expectOne(url);
    expect(request.request.body.farmingContext).toEqual(field);
    request.flush({ error: { code: 'PLAN_UNAVAILABLE' } }, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(element.textContent).toContain('Field analysis is temporarily unavailable');
    element.querySelector<HTMLButtonElement>('section[aria-live] button')!.click();
    http.expectOne(url).flush({ success: true, data: {
      analysisId: 'sample', status: 'experimental', actionable: false, warnings: [],
      farmSummary: { crop: 'cotton', area: field.farm.area },
      soilAnalysis: { classifications: field.soil.verifiedParameters },
      provenance: { selectionSource: 'gemini', geminiModel: 'gemini-2.5-flash' },
      explanation: {
        summary: 'Synthetic response', precautions: [],
        soilInsights: [{ factId: 'ph', explanation: 'Check pH with your lab.' }],
        sections: [{ id: 'costs', title: 'Budget planning', text: 'Ask a local supplier.' }],
      },
      agronomy: { fertilizers: [{ productId: 'sample', fertilizerName: 'Test product', method: 'Test method', totalFieldKg: 12 }] },
    } });
    fixture.detectChanges();
    expect(state.pendingField()).toBeNull();
    expect(element.textContent).not.toMatch(/gemini|nemotron/i);
    expect(element.textContent).toContain('Ask SoilSync');
    expect(element.textContent).toContain('12 kg for this field');
    expect(element.textContent).toContain('Ask a follow-up');
    expect(element.textContent!.indexOf('Test product')).toBeLessThan(element.textContent!.indexOf('Ask a follow-up'));
    expect(element.textContent).toContain('Test method');
    expect(element.textContent).toContain('Check pH with your lab.');
    const price = element.querySelector<HTMLInputElement>('app-field-details input')!;
    for (const value of ['-1', '', '12.50']) {
      price.value = value;
      price.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(element.textContent).toContain(value === '12.50' ? '₹150.00' : 'Enter a valid price');
    }
    expect(element.textContent).not.toContain('Guideline');
    fixture.destroy();
    const restored = TestBed.createComponent(ResultsComponent);
    restored.detectChanges();
    expect(restored.nativeElement.textContent).toContain('Synthetic response');
    http.expectOne('/i18n/en.json').flush({});
    http.verify();
  });
});
