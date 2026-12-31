import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthStateService } from './auth-state.service';

describe('AuthStateService', () => {
  let service: AuthStateService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthStateService],
    });
    service = TestBed.inject(AuthStateService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('starts a session on registration without requiring a verified address', () => {
    const email = 'farmer@example.com';
    service.register({ displayName: 'Farmer', email, password: 'valid-test-password', privacyConsent: true }).subscribe();
    const req = httpMock.expectOne('/api/auth/register');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.get('X-SoilSync-Request')).toBe('1');
    req.flush({ success: true, data: {
      authenticated: true, user: { email, emailVerified: false }, guestReportsCount: 1,
    } });
    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.email).toBe(email);
    expect(service.guestReportsCount()).toBe(1);
  });

  it('restores authenticated session via /api/auth/me with credentials', async () => {
    const initPromise = service.initializeSession();

    const req = httpMock.expectOne((r) => r.url.endsWith('/auth/me') && r.method === 'GET');
    expect(req.request.withCredentials).toBe(true);
    req.flush({
      success: true,
      data: {
        authenticated: true,
        user: {
          id: 'usr_123',
          displayName: 'Test Farmer',
          email: 'farmer@example.com',
          emailVerified: true,
          hasPassword: true,
          googleLinked: false,
          preferredAreaUnit: 'acre',
          preferredLanguage: 'en',
          profile: {
            state: 'Maharashtra',
            district: 'Pune',
            preferredLanguage: 'en',
            preferredAreaUnit: 'acre',
            primaryCrops: ['maize'],
          },
          preferences: { emailNotifications: false },
          createdAt: null,
        },
        googleClientId: null,
        guestReportsCount: 2,
      },
    });

    await initPromise;
    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.displayName).toBe('Test Farmer');
    expect(service.guestReportsCount()).toBe(2);
  });

  it('clears user state on logout', () => {
    service.user.set({
      id: 'usr_123',
      displayName: 'Test Farmer',
      email: 'farmer@example.com',
      emailVerified: true,
      hasPassword: true,
      googleLinked: false,
      preferredAreaUnit: 'acre',
      preferredLanguage: 'en',
      profile: {
        state: null,
        district: null,
        preferredLanguage: 'en',
        preferredAreaUnit: 'acre',
        primaryCrops: [],
      },
      preferences: { emailNotifications: false },
      createdAt: null,
    });
    service.status.set('authenticated');

    service.logout().subscribe((res) => {
      expect(res.success).toBe(true);
    });

    const req = httpMock.expectOne((r) => r.url.endsWith('/auth/logout') && r.method === 'POST');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.headers.get('X-SoilSync-Request')).toBe('1');
    req.flush({ success: true, data: { authenticated: false, loggedOut: true } });

    expect(service.isAuthenticated()).toBe(false);
    expect(service.user()).toBeNull();
    expect(service.status()).toBe('guest');
  });
});
