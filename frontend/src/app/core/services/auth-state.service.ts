import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, firstValueFrom, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../models';
import {
  ActiveSessionSummary,
  AuthStatus,
  AuthenticatedUser,
  DashboardSummary,
} from '../models/authenticated-user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthStateService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private readonly csrfHeaders = { 'X-SoilSync-Request': '1' };

  readonly status = signal<AuthStatus>('initializing');
  readonly user = signal<AuthenticatedUser | null>(null);
  readonly googleClientId = signal<string | null>(null);
  readonly guestReportsCount = signal<number>(0);

  readonly isAuthenticated = computed(
    () => this.status() === 'authenticated' && this.user() !== null
  );
  readonly isGuest = computed(() => !this.isAuthenticated());

  async initializeSession(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http
          .get<
            ApiResponse<{
              authenticated: boolean;
              user: AuthenticatedUser | null;
              googleClientId: string | null;
              guestReportsCount: number;
            }>
          >(`${this.baseUrl}/auth/me`, { withCredentials: true })
          .pipe(catchError(() => of(null)))
      );

      if (res?.success && res.data) {
        this.googleClientId.set(res.data.googleClientId);
        this.guestReportsCount.set(res.data.guestReportsCount || 0);
        if (res.data.authenticated && res.data.user) {
          this.user.set(res.data.user);
          this.status.set('authenticated');
          return;
        }
      }
    } catch {
      // Fall back to guest state cleanly
    }
    this.user.set(null);
    this.status.set('guest');
  }

  register(payload: {
    displayName: string;
    email: string;
    password: string;
    privacyConsent: true;
  }): Observable<ApiResponse<{ user: AuthenticatedUser; requiresEmailVerification: boolean; emailDelivered: boolean }>> {
    return this.http
      .post<ApiResponse<{ user: AuthenticatedUser; requiresEmailVerification: boolean; emailDelivered: boolean }>>(
        `${this.baseUrl}/auth/register`,
        payload,
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap((res) => {
          if (res.success && res.data) {
            this.status.set('verification_pending');
          }
        }),
        catchError((err) => of(this.mapError(err, 'Registration failed. Please check your details.')))
      );
  }

  login(payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Observable<ApiResponse<{ authenticated: boolean; user: AuthenticatedUser; guestReportsCount: number }>> {
    return this.http
      .post<ApiResponse<{ authenticated: boolean; user: AuthenticatedUser; guestReportsCount: number }>>(
        `${this.baseUrl}/auth/login`,
        payload,
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap((res) => {
          if (res.success && res.data?.user) {
            this.user.set(res.data.user);
            this.guestReportsCount.set(res.data.guestReportsCount || 0);
            this.status.set('authenticated');
          }
        }),
        catchError((err) => of(this.mapError(err, 'Your email or password is incorrect.')))
      );
  }

  loginWithGoogle(idToken: string, rememberMe = false): Observable<
    ApiResponse<{ authenticated: boolean; user: AuthenticatedUser; guestReportsCount: number }>
  > {
    return this.http
      .post<ApiResponse<{ authenticated: boolean; user: AuthenticatedUser; guestReportsCount: number }>>(
        `${this.baseUrl}/auth/google`,
        { idToken, rememberMe },
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap((res) => {
          if (res.success && res.data?.user) {
            this.user.set(res.data.user);
            this.guestReportsCount.set(res.data.guestReportsCount || 0);
            this.status.set('authenticated');
          }
        }),
        catchError((err) => of(this.mapError(err, 'Google Sign-In failed.')))
      );
  }

  logout(): Observable<ApiResponse<{ loggedOut: boolean }>> {
    return this.http
      .post<ApiResponse<{ loggedOut: boolean }>>(
        `${this.baseUrl}/auth/logout`,
        {},
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap(() => {
          this.user.set(null);
          this.status.set('guest');
        }),
        catchError((err) => {
          this.user.set(null);
          this.status.set('guest');
          return of(this.mapError(err, 'Signed out locally.'));
        })
      );
  }

  logoutAll(): Observable<ApiResponse<{ loggedOutAll: boolean }>> {
    return this.http
      .post<ApiResponse<{ loggedOutAll: boolean }>>(
        `${this.baseUrl}/auth/logout-all`,
        {},
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap(() => {
          this.user.set(null);
          this.status.set('guest');
        }),
        catchError((err) => of(this.mapError(err, 'Unable to sign out all devices.')))
      );
  }

  verifyEmail(token: string): Observable<ApiResponse<{ verified: boolean; user: AuthenticatedUser }>> {
    return this.http
      .post<ApiResponse<{ verified: boolean; user: AuthenticatedUser }>>(
        `${this.baseUrl}/auth/verify-email`,
        { token },
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(catchError((err) => of(this.mapError(err, 'Verification link is invalid or expired.'))));
  }

  forgotPassword(email: string): Observable<ApiResponse<{ requested: boolean; message: string }>> {
    return this.http
      .post<ApiResponse<{ requested: boolean; message: string }>>(
        `${this.baseUrl}/auth/forgot-password`,
        { email },
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(catchError((err) => of(this.mapError(err, 'Unable to process reset request.'))));
  }

  resetPassword(token: string, newPassword: string): Observable<ApiResponse<{ reset: boolean }>> {
    return this.http
      .post<ApiResponse<{ reset: boolean }>>(
        `${this.baseUrl}/auth/reset-password`,
        { token, newPassword },
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(catchError((err) => of(this.mapError(err, 'Password reset link is invalid or expired.'))));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<ApiResponse<{ changed: boolean }>> {
    return this.http
      .post<ApiResponse<{ changed: boolean }>>(
        `${this.baseUrl}/auth/change-password`,
        { currentPassword, newPassword },
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(catchError((err) => of(this.mapError(err, 'Unable to change password.'))));
  }

  updateProfile(updates: Record<string, unknown>): Observable<ApiResponse<{ user: AuthenticatedUser }>> {
    return this.http
      .patch<ApiResponse<{ user: AuthenticatedUser }>>(
        `${this.baseUrl}/users/me`,
        updates,
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap((res) => {
          if (res.success && res.data?.user) {
            this.user.set(res.data.user);
          }
        }),
        catchError((err) => of(this.mapError(err, 'Unable to update profile.')))
      );
  }

  deleteAccount(payload: { password?: string; confirmationText: string }): Observable<
    ApiResponse<{ deleted: boolean; removedReports: number }>
  > {
    return this.http
      .delete<ApiResponse<{ deleted: boolean; removedReports: number }>>(
        `${this.baseUrl}/users/me`,
        {
          body: payload,
          withCredentials: true,
          headers: this.csrfHeaders,
        }
      )
      .pipe(
        tap((res) => {
          if (res.success) {
            this.user.set(null);
            this.status.set('guest');
          }
        }),
        catchError((err) => of(this.mapError(err, 'Unable to delete account.')))
      );
  }

  importGuestReports(): Observable<ApiResponse<{ migratedCount: number }>> {
    return this.http
      .post<ApiResponse<{ migratedCount: number }>>(
        `${this.baseUrl}/ownership/import-guest-reports`,
        {},
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(
        tap((res) => {
          if (res.success) {
            this.guestReportsCount.set(0);
          }
        }),
        catchError((err) => of(this.mapError(err, 'Unable to import guest reports.')))
      );
  }

  listSessions(): Observable<ApiResponse<{ sessions: ActiveSessionSummary[] }>> {
    return this.http
      .get<ApiResponse<{ sessions: ActiveSessionSummary[] }>>(
        `${this.baseUrl}/auth/sessions`,
        { withCredentials: true }
      )
      .pipe(catchError((err) => of(this.mapError(err, 'Unable to load active sessions.'))));
  }

  revokeSession(sessionRef: string): Observable<ApiResponse<{ revoked: boolean }>> {
    return this.http
      .delete<ApiResponse<{ revoked: boolean }>>(
        `${this.baseUrl}/auth/sessions/${encodeURIComponent(sessionRef)}`,
        { withCredentials: true, headers: this.csrfHeaders }
      )
      .pipe(catchError((err) => of(this.mapError(err, 'Unable to revoke session.'))));
  }

  getDashboardSummary(): Observable<ApiResponse<DashboardSummary>> {
    return this.http
      .get<ApiResponse<DashboardSummary>>(`${this.baseUrl}/dashboard/summary`, {
        withCredentials: true,
      })
      .pipe(catchError((err) => of(this.mapError(err, 'Unable to load dashboard summary.'))));
  }

  private mapError(err: HttpErrorResponse, fallbackMessage: string): ApiResponse<never> {
    const apiErr = err?.error?.error;
    return {
      success: false,
      error: {
        code: apiErr?.code || 'REQUEST_FAILED',
        message: apiErr?.message || fallbackMessage,
      },
    };
  }
}
