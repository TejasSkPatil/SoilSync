import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LanguageService } from './language.service';

describe('Phase 16 LanguageService', () => {
  let service: LanguageService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem('soilsync_lang');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LanguageService);
    httpMock = TestBed.inject(HttpTestingController);
    const req = httpMock.expectOne('/i18n/en.json');
    req.flush({
      common: { save: 'Save', pageOf: 'Page {{page}} of {{total}}' },
      chemicals: { nitrogen: 'Available Nitrogen' },
    });
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.removeItem('soilsync_lang');
  });

  it('defaults to English and resolves supported languages with English fallback', async () => {
    expect(service.getCurrentLanguage()).toBe('en');
    expect(service.translate('common.save')).toBe('Save');
    expect(service.translate('common.pageOf', { page: 2, total: 3 })).toBe('Page 2 of 3');

    const switchPromise = service.setLanguage('mr');
    const mrReq = httpMock.expectOne('/i18n/mr.json');
    mrReq.flush({ common: { save: 'जतन करा' } });
    await switchPromise;

    expect(service.getCurrentLanguage()).toBe('mr');
    expect(document.documentElement.lang).toBe('mr');
    expect(localStorage.getItem('soilsync_lang')).toBe('mr');
    expect(service.translate('common.save')).toBe('जतन करा');
    // Missing key in mr.json falls back cleanly to en.json
    expect(service.translate('chemicals.nitrogen')).toBe('Available Nitrogen');
  });

  it('falls back safely when loading a language resource fails', async () => {
    const switchPromise = service.setLanguage('hi');
    const hiReq = httpMock.expectOne('/i18n/hi.json');
    hiReq.flush('Not Found', { status: 404, statusText: 'Not Found' });
    await switchPromise;

    expect(service.getCurrentLanguage()).toBe('hi');
    expect(service.translate('common.save')).toBe('Save');
  });

  it('does not override explicit guest selection when authenticated profile loads', async () => {
    const p1 = service.setLanguage('mr', { explicit: true });
    httpMock.expectOne('/i18n/mr.json').flush({ common: { save: 'जतन करा' } });
    await p1;

    await service.syncAuthenticatedPreference('hi');
    expect(service.getCurrentLanguage()).toBe('mr');
  });

  it('updates existing labels and ignores late dictionaries after a rapid switch', async () => {
    const hi = service.setLanguage('hi');
    const mr = service.setLanguage('mr');
    httpMock.expectOne('/i18n/mr.json').flush({ chemicals: { nitrogen: 'उपलब्ध नत्र' } });
    await mr;
    httpMock.expectOne('/i18n/hi.json').flush({ chemicals: { nitrogen: 'उपलब्ध नाइट्रोजन' } });
    await hi;
    expect(service.localize('Available Nitrogen')).toBe('उपलब्ध नत्र');
    expect(service.localize('0.62 kg/ha')).toBe('0.62 kg/ha');
    expect(service.localize('Custom crop')).toBe('Custom crop');
    await service.setLanguage('en');
    expect(service.localize('Available Nitrogen')).toBe('Available Nitrogen');
    await service.setLanguage('mr');
    expect(service.localize('Available Nitrogen')).toBe('उपलब्ध नत्र');
  });
});
