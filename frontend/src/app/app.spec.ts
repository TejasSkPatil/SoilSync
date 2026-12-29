import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';
import { routes } from './app.routes';
import { HomeComponent } from './pages/home/home.component';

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

  it('should create the app shell with navbar and footer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('app-footer')).toBeTruthy();
    expect(compiled.textContent).toContain('SoilSync');
  });

  it('should render HomeComponent with Start Soil Analysis button linking to /upload', async () => {
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Understand Your Soil');
    const cta = compiled.querySelector('a[href="/upload"]');
    expect(cta?.textContent).toContain('Start Soil Analysis');
  });

  it('should navigate across all Phase 1 routes and fallback to 404', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const paths = ['/', '/upload', '/verify', '/questionnaire', '/results', '/history', '/unknown-route'];
    for (const path of paths) {
      const navigated = await router.navigateByUrl(path);
      expect(navigated).toBe(true);
    }
  });
});
