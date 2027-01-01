import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [LocalizePipe, FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <p class="text-xs font-bold uppercase tracking-wider text-[#166534]">{{ 'Join SoilSync' | localize }}</p>
        <h1 class="mt-2 font-display text-2xl font-bold text-[#17251B]">
          {{ 'Create your SoilSync account' | localize }}
        </h1>
        <p class="mt-1 text-sm text-[#64748B]">
          {{ 'Save your soil reports and access your farming recommendations from any device.' | localize }}
        </p>

        <form ngNativeValidate (ngSubmit)="submit()" class="mt-6 space-y-4">
          <div>
            <label for="reg-name" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Full Name' | localize }}
            </label>
            <input
              id="reg-name"
              name="displayName"
              type="text"
              required
              maxlength="80"
              autocomplete="name"
              [ngModel]="displayName()"
              (ngModelChange)="displayName.set($event)"
              class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm focus:border-[#166534] focus:outline-none"
            />
          </div>

          <div>
            <label for="reg-email" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Email Address' | localize }}
            </label>
            <input
              id="reg-email"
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
            <label for="reg-password" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Password' | localize }}
            </label>
            <div class="relative mt-1.5">
              <input
                id="reg-password"
                name="password"
                [type]="showPassword() ? 'text' : 'password'"
                required
                minlength="10" maxlength="128"
                autocomplete="new-password"
                [ngModel]="password()"
                (ngModelChange)="password.set($event)"
                class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 pr-16 text-sm focus:border-[#166534] focus:outline-none"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-[#64748B]"
              >
                {{ (showPassword() ? 'Hide' : 'Show') | localize }}
              </button>
            </div>
            <p class="mt-1 text-[11px] text-[#64748B]">
              {{ 'Minimum 10 characters. Passphrases are supported.' | localize }}
            </p>
          </div>

          <div>
            <label for="reg-confirm" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Confirm Password' | localize }}
            </label>
            <input
              id="reg-confirm"
              name="confirmPassword"
              [type]="showPassword() ? 'text' : 'password'"
              required
              autocomplete="new-password"
              [ngModel]="confirmPassword()"
              (ngModelChange)="confirmPassword.set($event)"
              class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm focus:border-[#166534] focus:outline-none"
            />
          </div>

          <label class="flex cursor-pointer items-start gap-2.5 text-xs text-[#17251B]">
            <input
              type="checkbox"
              name="consent" required
              [ngModel]="privacyConsent()"
              (ngModelChange)="privacyConsent.set($event)"
              class="mt-0.5 h-4 w-4 rounded border-[#E2E8E0] text-[#166534]"
            />
            <span>
              {{ 'I acknowledge SoilSync\\'s privacy policy and understand that AI fertilizer estimates need local expert review before use.' | localize }}
            </span>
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
            {{ (loading() ? 'Creating Account...' : 'Create Account') | localize }}
          </button>
        </form>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8E0] pt-4 text-xs">
          <a routerLink="/login" class="font-semibold text-[#166534] hover:underline">
            {{ 'Already have an account? Sign In' | localize }}
          </a>
        </div>
      </div>
    </section>
  `,
})
export class RegisterComponent {
  private readonly auth = inject(AuthStateService);

  readonly displayName = signal('');
  readonly email = signal('');
  readonly password = signal('');
  readonly confirmPassword = signal('');
  readonly showPassword = signal(false);
  readonly privacyConsent = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private readonly router = inject(Router);

  submit(): void {
    if (this.loading()) return;
    if (!this.displayName().trim() || !this.email().trim()) {
      this.errorMessage.set('Enter your name and email address.');
      return;
    }
    if (this.password().length < 10 || this.password().length > 128) {
      this.errorMessage.set('Use 10 to 128 characters for your password.');
      return;
    }
    if (!this.privacyConsent()) {
      this.errorMessage.set('Please acknowledge the privacy policy.');
      return;
    }
    if (this.password() !== this.confirmPassword()) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth
      .register({
        displayName: this.displayName().trim(),
        email: this.email().trim(),
        password: this.password(),
        privacyConsent: true,
      })
      .subscribe((res) => {
        this.loading.set(false);
        if (res.success && res.data?.authenticated) {
          this.password.set('');
          this.confirmPassword.set('');
          this.router.navigateByUrl('/dashboard');
        } else {
          this.errorMessage.set(res.error?.message || 'Registration failed.');
        }
      });
  }
}
