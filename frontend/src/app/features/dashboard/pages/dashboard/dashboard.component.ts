import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStateService, DashboardSummary } from '../../../../core';
import { ToastService } from '../../../../services';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [LocalizePipe, LocalDatePipe, RouterLink],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-[#166534]">{{ 'Farmer Dashboard' | localize }}</p>
          <h1 class="mt-1 font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
            {{ 'Welcome,' | localize }} {{ auth.user()?.displayName || 'Farmer' }}
          </h1>
          <p class="mt-1 text-sm text-[#64748B]">
            {{ 'Your soil health reports and farm preferences are synced across devices.' | localize }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <a
            routerLink="/upload"
            class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            {{ 'Analyze New Soil Report' | localize }}
          </a>
          <a
            routerLink="/manual-entry"
            class="inline-flex min-h-[44px] items-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50"
          >
            {{ 'Manual Soil Entry' | localize }}
          </a>
        </div>
      </div>

      @if (auth.guestReportsCount() > 0 && !dismissedGuestImport()) {
        <div class="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#166534]/30 bg-[#DCFCE7]/50 p-5 sm:flex-row sm:items-center">
          <div>
            <p class="text-sm font-bold text-[#166534]">
              {{ 'You have' | localize }} {{ auth.guestReportsCount() }} {{ 'report(s) saved in this browser.' | localize }}
            </p>
            <p class="mt-0.5 text-xs text-[#17251B]">
              {{ 'Would you like to import them into your SoilSync account for cross-device access?' | localize }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              (click)="importGuestReports()"
              [disabled]="importing()"
              class="min-h-[40px] rounded-xl bg-[#166534] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {{ (importing() ? 'Importing...' : 'Import Reports') | localize }}
            </button>
            <button
              type="button"
              (click)="dismissedGuestImport.set(true)"
              class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-xs font-semibold text-[#17251B]"
            >
              {{ 'Not Now' | localize }}
            </button>
          </div>
        </div>
      }

      @if (summary(); as dash) {
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
            <p class="text-xs font-semibold text-[#64748B]">{{ 'Total Saved Reports' | localize }}</p>
            <p class="mt-2 font-display text-3xl font-bold text-[#17251B]">{{ dash.statistics.totalReports }}</p>
          </div>
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
            <p class="text-xs font-semibold text-[#64748B]">{{ 'Completed Analyses' | localize }}</p>
            <p class="mt-2 font-display text-3xl font-bold text-[#166534]">{{ dash.statistics.completedReports }}</p>
          </div>
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
            <p class="text-xs font-semibold text-[#64748B]">{{ 'Favorite Reports' | localize }}</p>
            <p class="mt-2 font-display text-3xl font-bold text-[#92400E]">{{ dash.statistics.favoriteReports }}</p>
          </div>
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
            <p class="text-xs font-semibold text-[#64748B]">{{ 'Reports Needing Review' | localize }}</p>
            <p class="mt-2 font-display text-3xl font-bold text-[#D97706]">{{ dash.statistics.reportsNeedingReview }}</p>
          </div>
        </div>

        <div class="mt-8 grid gap-6 lg:grid-cols-3">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm lg:col-span-2">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-lg font-bold text-[#17251B]">{{ 'Recent Soil Reports' | localize }}</h2>
              <a routerLink="/history" class="text-xs font-semibold text-[#166534] hover:underline">
                {{ 'View All Reports →' | localize }}
              </a>
            </div>

            @if (dash.recentReports.length === 0) {
              <p class="mt-4 text-sm text-[#64748B]">
                {{ 'No saved reports yet. Start a soil analysis to save your first report.' | localize }}
              </p>
            } @else {
              <div class="mt-4 divide-y divide-[#E2E8E0]">
                @for (rep of dash.recentReports; track rep.reportId) {
                  <div class="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <a
                        [routerLink]="['/history', rep.reportId]"
                        class="text-sm font-semibold text-[#17251B] hover:text-[#166534] hover:underline"
                      >
                        {{ rep.title }}
                      </a>
                      <p class="text-xs capitalize text-[#64748B]">
                        {{ rep.crop | localize }} &bull; {{ rep.areaLabel | localize }} &bull; {{ rep.analyzedAt | localDate: 'mediumDate' }}
                      </p>
                    </div>
                    <a
                      [routerLink]="['/history', rep.reportId]"
                      class="rounded-xl border border-[#E2E8E0] px-3 py-1.5 text-xs font-semibold text-[#166534] hover:bg-[#F8FAF5]"
                    >
                      {{ 'Open' | localize }}
                    </a>
                  </div>
                }
              </div>
            }
          </div>

          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm">
            <h2 class="font-display text-lg font-bold text-[#17251B]">{{ 'Quick Actions' | localize }}</h2>
            <div class="mt-4 flex flex-col gap-2.5 text-sm">
              <a
                routerLink="/history"
                class="rounded-xl border border-[#E2E8E0] px-4 py-2.5 font-semibold text-[#17251B] hover:bg-[#F8FAF5]"
              >
                {{ 'View My Reports' | localize }}
              </a>
              <a
                routerLink="/history/compare"
                class="rounded-xl border border-[#E2E8E0] px-4 py-2.5 font-semibold text-[#17251B] hover:bg-[#F8FAF5]"
              >
                {{ 'Compare Soil Reports' | localize }}
              </a>
              <a
                routerLink="/profile"
                class="rounded-xl border border-[#E2E8E0] px-4 py-2.5 font-semibold text-[#17251B] hover:bg-[#F8FAF5]"
              >
                {{ 'Edit Profile & Farm Preferences' | localize }}
              </a>
              <a
                routerLink="/settings"
                class="rounded-xl border border-[#E2E8E0] px-4 py-2.5 font-semibold text-[#17251B] hover:bg-[#F8FAF5]"
              >
                {{ 'Account & Security Settings' | localize }}
              </a>
            </div>
          </div>
        </div>
      } @else {
        <div class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-8 text-center text-sm text-[#64748B]">
          {{ 'Loading dashboard summary...' | localize }}
        </div>
      }
    </section>
  `,
})
export class DashboardComponent implements OnInit {
  readonly auth = inject(AuthStateService);
  private readonly toast = inject(ToastService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly importing = signal(false);
  readonly dismissedGuestImport = signal(false);

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.auth.getDashboardSummary().subscribe((res) => {
      if (res.success && res.data) {
        this.summary.set(res.data);
      }
    });
  }

  importGuestReports(): void {
    this.importing.set(true);
    this.auth.importGuestReports().subscribe((res) => {
      this.importing.set(false);
      if (res.success) {
        this.toast.show(
          `Imported ${res.data?.migratedCount ?? 0} report(s) into your account.`,
          'success'
        );
        this.loadSummary();
      } else {
        this.toast.show(res.error?.message || 'Unable to import guest reports.', 'warning');
      }
    });
  }
}
