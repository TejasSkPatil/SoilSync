import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthStateService } from '../../../../core';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ToastService } from '../../../../services';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [LocalizePipe, LocalDatePipe, FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-[#166534]">{{ 'Farmer Profile' | localize }}</p>
          <h1 class="mt-1 font-display text-2xl font-bold text-[#17251B]">{{ 'Profile & Preferences' | localize }}</h1>
        </div>
        <a
          routerLink="/settings"
          class="min-h-[40px] inline-flex items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
        >
          {{ 'Account & Security Settings' | localize }}
        </a>
      </div>

      @if (auth.user(); as u) {
        <form (ngSubmit)="saveProfile()" class="mt-6 space-y-5 rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
          <div class="flex flex-wrap items-center gap-4 border-b border-[#E2E8E0] pb-4">
            <div class="flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] font-display text-lg font-bold text-[#166534]">
              {{ u.displayName.charAt(0).toUpperCase() }}
            </div>
            <div>
              <p class="font-display text-lg font-bold text-[#17251B]">{{ u.displayName }}</p>
              <p class="text-xs text-[#64748B]">
                {{ u.email }}
                @if (u.createdAt) {
                  {{ '• Joined' | localize }} {{ u.createdAt | localDate: 'mediumDate' }}
                }
              </p>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="prof-name" class="block text-xs font-semibold text-[#17251B]">{{ 'Display Name' | localize }}</label>
              <input
                id="prof-name"
                name="displayName"
                type="text"
                required
                maxlength="80"
                [ngModel]="displayName()"
                (ngModelChange)="displayName.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>

            <div>
              <label for="prof-unit" class="block text-xs font-semibold text-[#17251B]">{{ 'Preferred Area Unit' | localize }}</label>
              <select
                id="prof-unit"
                name="preferredAreaUnit"
                [ngModel]="preferredAreaUnit()"
                (ngModelChange)="preferredAreaUnit.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="acre">{{ 'Acre' | localize }}</option>
                <option value="hectare">{{ 'Hectare' | localize }}</option>
              </select>
            </div>

            <div>
              <label for="prof-state" class="block text-xs font-semibold text-[#17251B]">{{ 'State' | localize }}</label>
              <input
                id="prof-state"
                name="state"
                type="text"
                maxlength="80"
                placeholder="{{ 'e.g., Maharashtra' | localize }}"
                [ngModel]="state()"
                (ngModelChange)="state.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>

            <div>
              <label for="prof-district" class="block text-xs font-semibold text-[#17251B]">{{ 'District' | localize }}</label>
              <input
                id="prof-district"
                name="district"
                type="text"
                maxlength="80"
                placeholder="{{ 'e.g., Pune' | localize }}"
                [ngModel]="district()"
                (ngModelChange)="district.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm"
              />
            </div>

            <div>
              <label for="prof-lang" class="block text-xs font-semibold text-[#17251B]">{{ 'Language' | localize }}</label>
              <select
                id="prof-lang"
                name="preferredLanguage"
                [ngModel]="preferredLanguage()"
                (ngModelChange)="preferredLanguage.set($event)"
                class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
              >
                <option value="en">English</option>
                <option value="hi">{{ 'हिन्दी (Hindi)' | localize }}</option>
                <option value="mr">{{ 'मराठी (Marathi)' | localize }}</option>
              </select>
            </div>
          </div>

          <div class="flex justify-end gap-2.5 border-t border-[#E2E8E0] pt-4">
            <button
              type="submit"
              [disabled]="saving() || !displayName().trim()"
              class="min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              {{ (saving() ? 'Saving...' : 'Save Changes') | localize }}
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class ProfileComponent implements OnInit {
  readonly auth = inject(AuthStateService);
  private readonly toast = inject(ToastService);
  private readonly languageService = inject(LanguageService);

  readonly displayName = signal('');
  readonly state = signal('');
  readonly district = signal('');
  readonly preferredAreaUnit = signal<'acre' | 'hectare'>('acre');
  readonly preferredLanguage = signal<'en' | 'hi' | 'mr'>('en');
  readonly saving = signal(false);

  ngOnInit(): void {
    const u = this.auth.user();
    if (u) {
      this.displayName.set(u.displayName);
      this.state.set(u.profile?.state || '');
      this.district.set(u.profile?.district || '');
      this.preferredAreaUnit.set(u.preferredAreaUnit || 'acre');
      this.preferredLanguage.set(u.preferredLanguage || 'en');
    }
  }

  saveProfile(): void {
    this.saving.set(true);
    this.auth
      .updateProfile({
        displayName: this.displayName().trim(),
        state: this.state().trim() || null,
        district: this.district().trim() || null,
        preferredAreaUnit: this.preferredAreaUnit(),
        preferredLanguage: this.preferredLanguage(),
      })
      .subscribe((res) => {
        this.saving.set(false);
        if (res.success) {
          void this.languageService.setLanguage(this.preferredLanguage(), { explicit: true });
          this.toast.show('Profile preferences updated.', 'success');
        } else {
          this.toast.show(res.error?.message || 'Unable to update profile.', 'warning');
        }
      });
  }
}
