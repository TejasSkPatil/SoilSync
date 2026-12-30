import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <p class="text-xs font-bold uppercase tracking-wider text-[#166534]">Join SoilSync</p>
        <h1 class="mt-2 font-display text-2xl font-bold text-[#17251B]">
          Create your SoilSync account
        </h1>
        <p class="mt-1 text-sm text-[#64748B]">
          Save your soil reports and access your farming recommendations from any device.
        </p>

        @if (registered()) {
          <div class="mt-6 rounded-xl border border-[#166534]/25 bg-[#F0FDF4] p-5 text-sm text-[#17251B]">
            <p class="font-bold text-[#166534]">Check your email to verify your account</p>
            <p class="mt-1.5 text-xs text-[#64748B]">
              We created your account for <strong>{{ email() }}</strong>. Open the verification link
              sent to your email before signing in.
            </p>
            <a
              routerLink="/login"
              class="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-[#166534] px-4 py-2 text-xs font-semibold text-white"
            >
              Go to Sign In
            </a>
          </div>
        } @else {
          <form (ngSubmit)="submit()" class="mt-6 space-y-4">
            <div>
              <label for="reg-name" class="block text-xs font-semibold text-[#17251B]">
                Full Name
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
                Email Address
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                required
                autocomplete="email"
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm focus:border-[#166534] focus:outline-none"
              />
            </div>

            <div>
              <label for="reg-password" class="block text-xs font-semibold text-[#17251B]">
                Password
              </label>
              <div class="relative mt-1.5">
                <input
                  id="reg-password"
                  name="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  required
                  minlength="10"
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
                  {{ showPassword() ? 'Hide' : 'Show' }}
                </button>
              </div>
              <p class="mt-1 text-[11px] text-[#64748B]">
                Minimum 10 characters. Passphrases are supported.
              </p>
            </div>

            <div>
              <label for="reg-confirm" class="block text-xs font-semibold text-[#17251B]">
                Confirm Password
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
                name="consent"
                [ngModel]="privacyConsent()"
                (ngModelChange)="privacyConsent.set($event)"
                class="mt-0.5 h-4 w-4 rounded border-[#E2E8E0] text-[#166534]"
              />
              <span>
                I acknowledge SoilSync's privacy policy and understand that agronomic recommendations
                depend on verified regional guidelines.
              </span>
            </label>

            @if (errorMessage()) {
              <div class="rounded-xl border border-[#DC2626]/30 bg-red-50 p-3 text-xs text-[#DC2626]">
                {{ errorMessage() }}
              </div>
            }

            <button
              type="submit"
              [disabled]="loading() || !canSubmit()"
              class="min-h-[44px] w-full rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              {{ loading() ? 'Creating Account...' : 'Create Account' }}
            </button>
          </form>

          <div class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8E0] pt-4 text-xs">
            <a routerLink="/login" class="font-semibold text-[#166534] hover:underline">
              Already have an account? Sign In
            </a>
            <a routerLink="/upload" class="font-semibold text-[#64748B] hover:text-[#17251B]">
              Continue as Guest &rarr;
            </a>
          </div>
        }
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
  readonly registered = signal(false);
  readonly errorMessage = signal<string | null>(null);

  canSubmit(): boolean {
    return (
      this.displayName().trim().length > 0 &&
      this.email().trim().length > 0 &&
      this.password().length >= 10 &&
      this.password() === this.confirmPassword() &&
      this.privacyConsent()
    );
  }

  submit(): void {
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
        if (res.success) {
          this.registered.set(true);
        } else {
          this.errorMessage.set(res.error?.message || 'Registration failed.');
        }
      });
  }
}
