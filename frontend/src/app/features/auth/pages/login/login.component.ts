import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';
import { ToastService } from '../../../../services';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [LocalizePipe, FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <p class="text-xs font-bold uppercase tracking-wider text-[#166534]">{{ 'SoilSync Account' | localize }}</p>
        <h1 class="mt-2 font-display text-2xl font-bold text-[#17251B]">{{ 'Welcome back to SoilSync' | localize }}</h1>
        <p class="mt-1 text-sm text-[#64748B]">
          {{ 'Access your soil reports and personalized farming insights.' | localize }}
        </p>

        <form ngNativeValidate (ngSubmit)="submit()" class="mt-6 space-y-4">
          <div>
            <label for="login-email" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Email Address' | localize }}
            </label>
            <input
              id="login-email"
              name="email"
              type="email" maxlength="254"
              required
              autocomplete="email"
              [ngModel]="email()"
              (ngModelChange)="email.set($event)"
              class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm focus:border-[#166534] focus:outline-none"
            />
          </div>

          <div>
            <div class="flex items-center justify-between">
              <label for="login-password" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Password' | localize }}
              </label>
              <a routerLink="/forgot-password" class="text-xs font-semibold text-[#166534] hover:underline">
                {{ 'Forgot password?' | localize }}
              </a>
            </div>
            <div class="relative mt-1.5">
              <input
                id="login-password"
                name="password"
                [type]="showPassword() ? 'text' : 'password'"
                required
                autocomplete="current-password"
                [ngModel]="password()"
                (ngModelChange)="password.set($event)"
                class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 pr-16 text-sm focus:border-[#166534] focus:outline-none"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-[#64748B] hover:text-[#17251B]"
              >
                {{ (showPassword() ? 'Hide' : 'Show') | localize }}
              </button>
            </div>
          </div>

          <label class="flex cursor-pointer items-center gap-2 text-xs text-[#17251B]">
            <input
              type="checkbox"
              name="rememberMe"
              [ngModel]="rememberMe()"
              (ngModelChange)="rememberMe.set($event)"
              class="h-4 w-4 rounded border-[#E2E8E0] text-[#166534]"
            />
            {{ 'Keep me signed in on this device' | localize }}
          </label>

          @if (errorMessage()) {
            <div role="alert" class="rounded-xl border border-[#DC2626]/30 bg-red-50 p-3 text-xs text-[#DC2626]">
              {{ errorMessage() | localize }}
            </div>
          }

          <button
            type="submit"
            [disabled]="loading()"
            class="min-h-[44px] w-full rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
          >
            {{ (loading() ? 'Signing In...' : 'Sign In') | localize }}
          </button>
        </form>

        <div class="mt-5 border-t border-[#E2E8E0] pt-5 space-y-2.5">
          @if (auth.googleClientId()) {
            <button
              type="button"
              (click)="notifyGoogleSetup()"
              class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50"
            >
              {{ 'Continue with Google' | localize }}
            </button>
          } @else {
            <p class="text-center text-[11px] text-[#64748B]">
              {{ 'Google Sign-In is disabled until' | localize }} <code>{{ 'GOOGLE_CLIENT_ID' | localize }}</code> {{ 'is configured.' | localize }}
            </p>
          }

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
            <a routerLink="/register" class="font-semibold text-[#166534] hover:underline">
              {{ 'Create an account' | localize }}
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class LoginComponent {
  readonly auth = inject(AuthStateService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly email = signal('');
  readonly password = signal('');
  readonly rememberMe = signal(false);
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  submit(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth
      .login({
        email: this.email().trim(),
        password: this.password(),
        rememberMe: this.rememberMe(),
      })
      .subscribe((res) => {
        this.loading.set(false);
        if (res.success && res.data?.authenticated) {
          this.toast.show(`Welcome back, ${res.data.user.displayName}.`, 'success');
          const redirect = this.route.snapshot.queryParamMap.get('redirect');
          const safeTarget =
            redirect && redirect.startsWith('/') && !redirect.startsWith('//')
              ? redirect
              : '/dashboard';
          this.router.navigateByUrl(safeTarget);
        } else {
          this.errorMessage.set(res.error?.message || 'Your email or password is incorrect.');
        }
      });
  }

  notifyGoogleSetup(): void {
    this.toast.show(
      'Google Identity Services requires a live browser GIS credential prompt with an authorized origin.',
      'info'
    );
  }
}
