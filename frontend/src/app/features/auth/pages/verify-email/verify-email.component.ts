import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [LocalizePipe, RouterLink],
  template: `
    <section class="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B]">{{ 'Email Verification' | localize }}</h1>

        @if (status() === 'pending') {
          <p class="mt-3 text-sm text-[#64748B]">{{ 'Confirming your email address...' | localize }}</p>
        } @else if (status() === 'ready') {
          <p class="mt-3 text-sm text-[#64748B]">{{ 'Click below to confirm your SoilSync email address.' | localize }}</p>
          <button
            type="button"
            (click)="confirm()"
            class="mt-5 min-h-[44px] rounded-xl bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white"
          >
            {{ 'Confirm Email Verification' | localize }}
          </button>
        } @else if (status() === 'verified') {
          <div class="mt-4 rounded-xl border border-[#166534]/25 bg-[#F0FDF4] p-4 text-xs text-[#166534]">
            {{ 'Your email has been verified. You can now sign in.' | localize }}
          </div>
          <a
            routerLink="/login"
            class="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white"
          >
            {{ 'Sign In' | localize }}
          </a>
        } @else {
          <div class="mt-4 rounded-xl border border-[#DC2626]/30 bg-red-50 p-4 text-xs text-[#DC2626]">
            {{ errorMessage() | localize }}
          </div>
          <a routerLink="/login" class="mt-5 inline-block text-xs font-semibold text-[#166534] hover:underline">
            {{ 'Back to Sign In' | localize }}
          </a>
        }
      </div>
    </section>
  `,
})
export class VerifyEmailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthStateService);

  readonly status = signal<'ready' | 'pending' | 'verified' | 'error'>('ready');
  readonly errorMessage = signal<string>('Verification link is invalid or has expired.');
  private token = '';

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    if (!this.token) {
      this.status.set('error');
      this.errorMessage.set('Verification token is missing.');
    }
  }

  confirm(): void {
    if (!this.token) return;
    this.status.set('pending');
    this.auth.verifyEmail(this.token).subscribe((res) => {
      if (res.success) {
        this.status.set('verified');
      } else {
        this.status.set('error');
        this.errorMessage.set(res.error?.message || 'Verification link is invalid or has expired.');
      }
    });
  }
}
