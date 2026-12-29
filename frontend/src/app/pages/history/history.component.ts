import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { DEMO_HISTORY_REPORTS } from '../../demo-data/soil-demo.fixtures';
import { ReportHistory } from '../../models';
import { HistoryService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import {
  ConfirmationDialogComponent,
  DemoBannerComponent,
  EmptyStateComponent,
  IconComponent,
  SectionHeaderComponent,
} from '../../shared';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    SectionHeaderComponent,
    DemoBannerComponent,
    EmptyStateComponent,
    ConfirmationDialogComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <app-section-header
        align="left"
        eyebrow="My Reports"
        title="Analysis History"
        subtitle="Search, filter, and review previous soil analysis reports."
      />

      @if (showingDemoHistory()) {
        <div class="mt-6">
          <app-demo-banner
            message="Showing sample demonstration history (Demo Mode). Private soil reports are not stored in browser localStorage; MongoDB persistence is scheduled for Phase 8."
          />
        </div>
      }

      @if (backendNotice()) {
        <div class="mt-4 rounded-xl border border-[#2563EB]/25 bg-blue-50/70 px-4 py-3 text-xs text-[#17251B]">
          {{ backendNotice() }}
        </div>
      }

      <!-- Search, Filter & Sort Controls -->
      <div class="mt-6 grid gap-3 sm:grid-cols-4">
        <div class="relative sm:col-span-2">
          <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]">
            <app-icon name="search" sizeClass="h-4 w-4" />
          </span>
          <input
            type="search"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="Search by crop, location, or report ID..."
            aria-label="Search reports"
            class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white pl-10 pr-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
          />
        </div>

        <select
          [ngModel]="cropFilter()"
          (ngModelChange)="cropFilter.set($event)"
          aria-label="Filter by crop"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B]"
        >
          <option value="All">All Crops</option>
          <option value="Wheat">Wheat</option>
          <option value="Maize">Maize</option>
          <option value="Rice">Rice</option>
          <option value="Soybean">Soybean</option>
          <option value="Cotton">Cotton</option>
        </select>

        <select
          [ngModel]="sortOrder()"
          (ngModelChange)="sortOrder.set($event)"
          aria-label="Sort reports"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B]"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      <!-- Reports List -->
      <div class="mt-6 space-y-4">
        @for (report of filteredReports(); track report.id) {
          <article class="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-display text-lg font-bold text-[#17251B]">
                  {{ report.cropName }}
                </span>
                <span
                  class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  [class]="
                    report.isDemo
                      ? 'bg-amber-100 text-[#92400E]'
                      : 'bg-[#DCFCE7] text-[#166534]'
                  "
                >
                  {{ report.isDemo ? 'Demo Sample' : 'Completed' }}
                </span>
              </div>
              <p class="mt-1 text-sm text-[#64748B]">
                {{ report.farmAreaLabel }} &bull; {{ report.locationLabel }}
              </p>
              <p class="mt-1 text-xs text-[#64748B]">
                Report ID: {{ report.id }} &bull; {{ report.analyzedAt | date: 'mediumDate' }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="viewReport(report)"
                class="min-h-[44px] rounded-xl bg-[#166534] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                View Report
              </button>
              <button
                type="button"
                disabled
                title="Server PDF download scheduled for Phase 8"
                class="min-h-[44px] cursor-not-allowed rounded-xl border border-[#E2E8E0] bg-gray-100 px-3.5 py-2 text-xs font-medium text-[#64748B]"
              >
                Download (Phase 8)
              </button>
              <button
                type="button"
                (click)="promptDelete(report)"
                class="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#DC2626]/30 bg-white px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                aria-label="Delete report"
              >
                <app-icon name="trash" sizeClass="h-4 w-4" />
                Delete
              </button>
            </div>
          </article>
        } @empty {
          <app-empty-state
            title="No Soil Reports Found"
            description="No reports match your current filter, or no saved reports are available yet."
            actionLabel="Start New Soil Analysis"
            (action)="startNew()"
          />
        }
      </div>

      <app-confirmation-dialog
        [open]="reportToDelete() !== null"
        title="Delete Report?"
        [message]="'Are you sure you want to remove report ' + (reportToDelete()?.id || '') + ' from this view?'"
        confirmLabel="Delete Report"
        [destructive]="true"
        (confirmed)="confirmDelete()"
        (cancelled)="reportToDelete.set(null)"
      />
    </section>
  `,
})
export class HistoryComponent implements OnInit {
  private readonly historyService = inject(HistoryService);
  private readonly analysisState = inject(AnalysisStateService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly reports = signal<ReportHistory[]>([]);
  readonly showingDemoHistory = signal(false);
  readonly backendNotice = signal<string | null>(null);
  readonly searchQuery = signal('');
  readonly cropFilter = signal('All');
  readonly sortOrder = signal<'newest' | 'oldest'>('newest');
  readonly reportToDelete = signal<ReportHistory | null>(null);

  readonly filteredReports = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const crop = this.cropFilter();
    const sort = this.sortOrder();

    const filtered = this.reports().filter((r) => {
      const matchesCrop = crop === 'All' || r.cropName.toLowerCase().includes(crop.toLowerCase());
      const matchesQuery =
        !q ||
        r.cropName.toLowerCase().includes(q) ||
        r.locationLabel.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q);
      return matchesCrop && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      const tA = new Date(a.analyzedAt).getTime();
      const tB = new Date(b.analyzedAt).getTime();
      return sort === 'newest' ? tB - tA : tA - tB;
    });
  });

  ngOnInit(): void {
    this.historyService.getReports().subscribe((res) => {
      if (res.success && res.data) {
        this.reports.set(res.data);
        this.showingDemoHistory.set(false);
      } else if (environment.demoMode) {
        this.reports.set([...DEMO_HISTORY_REPORTS]);
        this.showingDemoHistory.set(true);
      } else {
        this.reports.set([]);
        this.backendNotice.set(
          res.error?.message || 'Report history backend is not available yet.'
        );
      }
    });
  }

  viewReport(report: ReportHistory): void {
    this.analysisState.setAnalysisResult(report.result);
    this.router.navigate(['/history', report.id]);
  }

  promptDelete(report: ReportHistory): void {
    this.reportToDelete.set(report);
  }

  confirmDelete(): void {
    const target = this.reportToDelete();
    if (!target) return;
    this.reports.update((list) => list.filter((r) => r.id !== target.id));
    this.reportToDelete.set(null);
    this.toast.show(`Removed report ${target.id} from list.`, 'info');
  }

  startNew(): void {
    this.router.navigate(['/upload']);
  }
}
