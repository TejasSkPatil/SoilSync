import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ActiveSessionSummary, AuthStateService } from '../../../../core';
import { ToastService } from '../../../../services';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [LocalizePipe, LocalDatePipe, FormsModule],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <p class="text-xs font-bold uppercase tracking-wider text-[#166534]">{{ 'Security & Account' | localize }}</p>
        <h1 class="mt-1 font-display text-2xl font-bold text-[#17251B]">{{ 'Account Settings' | localize }}</h1>
      </div>

      <!-- Change Password -->
      @if (auth.user()?.hasPassword) {
        <form (ngSubmit)="changePassword()" class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm space-y-4">
          <h2 class="font-display text-lg font-bold text-[#17251B]">{{ 'Change Password' | localize }}</h2>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="cur-pw" class="block text-xs font-semibold text-[#17251B]">{{ 'Current Password' | localize }}</label>
              <input
                id="cur-pw"
                name="currentPassword"
                type="password"
                required
                [ngModel]="currentPassword()"
                (ngModelChange)="currentPassword.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>
            <div>
              <label for="new-pw" class="block text-xs font-semibold text-[#17251B]">{{ 'New Password (min 10 chars)' | localize }}</label>
              <input
                id="new-pw"
                name="newPassword"
                type="password"
                required
                minlength="10"
                [ngModel]="newPassword()"
                (ngModelChange)="newPassword.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            [disabled]="changingPw() || !currentPassword() || newPassword().length < 10"
            class="min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {{ (changingPw() ? 'Updating...' : 'Update Password') | localize }}
          </button>
        </form>
      }

      <!-- Active Sessions -->
      <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-lg font-bold text-[#17251B]">{{ 'Active Sessions' | localize }}</h2>
          <button
            type="button"
            (click)="logoutAllDevices()"
            class="min-h-[38px] rounded-xl border border-[#E2E8E0] px-3.5 py-1.5 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
          >
            {{ 'Sign Out All Devices' | localize }}
          </button>
        </div>

        <div class="mt-4 divide-y divide-[#E2E8E0] text-sm">
          @for (s of sessions(); track s.sessionRef) {
            <div class="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p class="font-semibold text-[#17251B]">
                  {{ s.device }}
                  @if (s.current) {
                    <span class="ml-2 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#166534]">
                      {{ 'Current' | localize }}
                    </span>
                  }
                </p>
                <p class="text-xs text-[#64748B]">
                  {{ 'Last active:' | localize }} {{ s.lastActiveAt | localDate: 'medium' }}
                </p>
              </div>
              @if (!s.current) {
                <button
                  type="button"
                  (click)="revokeSession(s.sessionRef)"
                  class="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                >
                  {{ 'Sign Out' | localize }}
                </button>
              }
            </div>
          }
        </div>
      </div>

      <!-- Delete Account -->
      <form (ngSubmit)="deleteAccount()" class="rounded-2xl border border-red-200 bg-red-50/40 p-6 shadow-sm space-y-4">
        <h2 class="font-display text-lg font-bold text-[#DC2626]">{{ 'Delete Account' | localize }}</h2>
        <p class="text-xs text-[#17251B]">
          {{ 'Deleting your account will permanently remove your SoilSync profile, active sessions, and saved reports. Download any PDFs you want to keep before confirming.' | localize }}
        </p>

        <div class="grid gap-4 sm:grid-cols-2">
          @if (auth.user()?.hasPassword) {
            <div>
              <label for="del-pw" class="block text-xs font-semibold text-[#17251B]">{{ 'Current Password' | localize }}</label>
              <input
                id="del-pw"
                name="deletePassword"
                type="password"
                required
                [ngModel]="deletePassword()"
                (ngModelChange)="deletePassword.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3.5 text-sm"
              />
            </div>
          }
          <div>
            <label for="del-confirm" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Type' | localize }} <code>{{ 'DELETE' | localize }}</code> {{ 'to confirm' | localize }}
            </label>
            <input
              id="del-confirm"
              name="deleteConfirm"
              type="text"
              required
              [ngModel]="deleteConfirm()"
              (ngModelChange)="deleteConfirm.set($event)"
              class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          [disabled]="deleting() || deleteConfirm() !== 'DELETE'"
          class="min-h-[44px] rounded-xl bg-[#DC2626] px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {{ (deleting() ? 'Deleting Account...' : 'Permanently Delete Account') | localize }}
        </button>
      </form>
    </section>
  `,
})
export class SettingsComponent implements OnInit {
  readonly auth = inject(AuthStateService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly sessions = signal<ActiveSessionSummary[]>([]);
  readonly currentPassword = signal('');
  readonly newPassword = signal('');
  readonly changingPw = signal(false);

  readonly deletePassword = signal('');
  readonly deleteConfirm = signal('');
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.auth.listSessions().subscribe((res) => {
      if (res.success && res.data) {
        this.sessions.set(res.data.sessions);
      }
    });
  }

  changePassword(): void {
    this.changingPw.set(true);
    this.auth.changePassword(this.currentPassword(), this.newPassword()).subscribe((res) => {
      this.changingPw.set(false);
      if (res.success) {
        this.currentPassword.set('');
        this.newPassword.set('');
        this.toast.show('Password updated. Other sessions were signed out.', 'success');
        this.loadSessions();
      } else {
        this.toast.show(res.error?.message || 'Unable to update password.', 'warning');
      }
    });
  }

  revokeSession(sessionRef: string): void {
    this.auth.revokeSession(sessionRef).subscribe((res) => {
      if (res.success) {
        this.sessions.update((list) => list.filter((s) => s.sessionRef !== sessionRef));
        this.toast.show('Session signed out.', 'success');
      }
    });
  }

  logoutAllDevices(): void {
    this.auth.logoutAll().subscribe(() => {
      this.toast.show('Signed out from all devices.', 'info');
      this.router.navigate(['/']);
    });
  }

  deleteAccount(): void {
    this.deleting.set(true);
    this.auth
      .deleteAccount({
        password: this.deletePassword() || undefined,
        confirmationText: this.deleteConfirm(),
      })
      .subscribe((res) => {
        this.deleting.set(false);
        if (res.success) {
          this.toast.show('Your account and saved reports have been deleted.', 'info');
          this.router.navigate(['/']);
        } else {
          this.toast.show(res.error?.message || 'Unable to delete account.', 'warning');
        }
      });
  }
}
