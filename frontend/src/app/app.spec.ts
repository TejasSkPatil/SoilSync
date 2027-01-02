import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';
import { routes } from './app.routes';
import { HomeComponent } from './pages/home/home.component';
import { AnalysisStateService } from './state/analysis-state.service';

describe('SoilSync App & Routing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App, HomeComponent],
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  it('should create the app shell with navbar, footer, and toast container', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
    expect(compiled.querySelector('app-toast-container')).toBeTruthy();
    expect(compiled.textContent).toContain('SoilSync');
  });

  it('should render HomeComponent with Analyze My Soil CTA linking to /upload', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Understand Your Soil');
    const cta = compiled.querySelector('a[href="/upload"]');
    expect(cta?.textContent).toContain('Analyze My Soil');
  });

  it('should navigate across public routes and redirect guarded routes when state is empty', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    for (const path of ['/', '/upload', '/manual-entry', '/history', '/about', '/help', '/unknown']) {
      const ok = await router.navigateByUrl(path);
      expect(ok).toBe(true);
    }

    // Guarded routes should redirect to /upload when no soil input exists
    await router.navigateByUrl('/verify');
    expect(router.url).toBe('/upload');

    await router.navigateByUrl('/questionnaire');
    expect(router.url).toBe('/upload');

    await router.navigateByUrl('/results');
    expect(router.url).toBe('/upload');
  });

  it('should allow guarded routes when AnalysisStateService has sample data', async () => {
    const router = TestBed.inject(Router);
    const state = TestBed.inject(AnalysisStateService);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    state.loadSampleAnalysisResult();

    await router.navigateByUrl('/verify');
    expect(router.url).toBe('/verify');

    await router.navigateByUrl('/questionnaire');
    expect(router.url).toBe('/questionnaire');

    await router.navigateByUrl('/results');
    expect(router.url).toBe('/results');
  });
});
