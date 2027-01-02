import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [LocalizePipe, FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B]">{{ 'Forgot your password?' | localize }}</h1>
        <p class="mt-1 text-sm text-[#64748B]">
          {{ 'Enter your email address to request a password reset link.' | localize }}
        </p>

        @if (submittedMessage()) {
          <div class="mt-6 rounded-xl border border-[#166534]/25 bg-[#F0FDF4] p-4 text-xs text-[#17251B]">
            {{ submittedMessage() | localize }}
          </div>
          <a routerLink="/login" class="mt-5 inline-block text-xs font-semibold text-[#166534] hover:underline">
            {{ '← Back to Sign In' | localize }}
          </a>
        } @else {
          <form (ngSubmit)="submit()" class="mt-6 space-y-4">
            <div>
              <label for="fp-email" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Email Address' | localize }}
              </label>
              <input
                id="fp-email"
                name="email"
                type="email"
                required
                [ngModel]="email()"
                (ngModelChange)="email.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm focus:border-[#166534] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              [disabled]="loading() || !email().trim()"
              class="min-h-[44px] w-full rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {{ (loading() ? 'Sending...' : 'Send Reset Link') | localize }}
            </button>
          </form>

          <a routerLink="/login" class="mt-5 inline-block text-xs font-semibold text-[#64748B] hover:underline">
            {{ '← Back to Sign In' | localize }}
          </a>
        }
      </div>
    </section>
  `,
})
export class ForgotPasswordComponent {
  private readonly auth = inject(AuthStateService);

  readonly email = signal('');
  readonly loading = signal(false);
  readonly submittedMessage = signal<string | null>(null);

  submit(): void {
    this.loading.set(true);
    this.auth.forgotPassword(this.email().trim()).subscribe((res) => {
      this.loading.set(false);
      this.submittedMessage.set(
        res.data?.message ||
          'If an eligible account exists for this email, password reset instructions will be sent.'
      );
    });
  }
}
