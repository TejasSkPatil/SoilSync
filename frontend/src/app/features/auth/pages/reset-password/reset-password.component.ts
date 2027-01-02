import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [LocalizePipe, FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
        <h1 class="font-display text-2xl font-bold text-[#17251B]">{{ 'Set New Password' | localize }}</h1>

        @if (done()) {
          <div class="mt-5 rounded-xl border border-[#166534]/25 bg-[#F0FDF4] p-4 text-xs text-[#17251B]">
            {{ 'Your password has been updated. All previous sessions have been signed out.' | localize }}
          </div>
          <a
            routerLink="/login"
            class="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white"
          >
            {{ 'Sign In with New Password' | localize }}
          </a>
        } @else {
          <form (ngSubmit)="submit()" class="mt-6 space-y-4">
            <div>
              <label for="rp-pw" class="block text-xs font-semibold text-[#17251B]">{{ 'New Password' | localize }}</label>
              <input
                id="rp-pw"
                name="newPassword"
                type="password"
                required
                minlength="10"
                [ngModel]="newPassword()"
                (ngModelChange)="newPassword.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>

            <div>
              <label for="rp-confirm" class="block text-xs font-semibold text-[#17251B]">
                {{ 'Confirm Password' | localize }}
              </label>
              <input
                id="rp-confirm"
                name="confirmPassword"
                type="password"
                required
                [ngModel]="confirmPassword()"
                (ngModelChange)="confirmPassword.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>

            @if (errorMessage()) {
              <div class="rounded-xl border border-[#DC2626]/30 bg-red-50 p-3 text-xs text-[#DC2626]">
                {{ errorMessage() | localize }}
              </div>
            }

            <button
              type="submit"
              [disabled]="loading() || !token() || newPassword().length < 10 || newPassword() !== confirmPassword()"
              class="min-h-[44px] w-full rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {{ (loading() ? 'Saving...' : 'Save New Password') | localize }}
            </button>
          </form>
        }
      </div>
    </section>
  `,
})
export class ResetPasswordComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthStateService);

  readonly token = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const t = this.route.snapshot.queryParamMap.get('token') || '';
    this.token.set(t);
    if (!t) {
      this.errorMessage.set('Reset token is missing from the URL.');
    }
  }

  submit(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.auth.resetPassword(this.token(), this.newPassword()).subscribe((res) => {
      this.loading.set(false);
      if (res.success) {
        this.done.set(true);
      } else {
        this.errorMessage.set(res.error?.message || 'This reset link is invalid or has expired.');
      }
    });
  }
}
