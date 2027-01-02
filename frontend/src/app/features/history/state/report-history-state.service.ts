import { Injectable, computed, inject, signal } from '@angular/core';
import { ReportQueryFilter, SavedReportSummary } from '../models/report.model';
import { ReportHistoryService } from '../services/report-history.service';

@Injectable({
  providedIn: 'root',
})
export class ReportHistoryStateService {
  private readonly historyApi = inject(ReportHistoryService);

  readonly reports = signal<SavedReportSummary[]>([]);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly errorCode = signal<string | null>(null);
  readonly total = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly filter = signal<ReportQueryFilter>({
    page: 1,
    limit: 10,
    search: '',
    crop: 'all',
    status: 'all',
    favorite: 'all',
    sort: 'newest',
  });

  readonly hasActiveFilters = computed(() => {
    const f = this.filter();
    return Boolean(
      (f.search && f.search.trim()) ||
        (f.crop && f.crop !== 'all') ||
        (f.status && f.status !== 'all') ||
        (f.favorite && f.favorite !== 'all') ||
        f.dateFrom ||
        f.dateTo
    );
  });

  loadReports(partialFilter?: Partial<ReportQueryFilter>): void {
    if (partialFilter) {
      this.filter.update((curr) => ({ ...curr, ...partialFilter }));
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.errorCode.set(null);

    this.historyApi.listReports(this.filter()).subscribe((res) => {
      this.loading.set(false);
      if (res.success && res.data) {
        this.reports.set(res.data.reports);
        this.total.set(res.data.pagination.total);
        this.totalPages.set(res.data.pagination.totalPages);
      } else {
        this.errorMessage.set(
          res.error?.message || "Your reports couldn't be loaded. Please try again."
        );
        this.errorCode.set(res.error?.code || 'REQUEST_FAILED');
      }
    });
  }

  resetFilters(): void {
    this.loadReports({
      page: 1,
      search: '',
      crop: 'all',
      status: 'all',
      favorite: 'all',
      dateFrom: undefined,
      dateTo: undefined,
      sort: 'newest',
    });
  }

  toggleFavorite(reportId: string): void {
    const current = this.reports().find((r) => r.reportId === reportId);
    if (!current) return;

    const nextFavorite = !current.favorite;
    this.reports.update((list) =>
      list.map((r) => (r.reportId === reportId ? { ...r, favorite: nextFavorite } : r))
    );

    this.historyApi.updateReport(reportId, { favorite: nextFavorite }).subscribe((res) => {
      if (!res.success) {
        // Rollback on failure
        this.reports.update((list) =>
          list.map((r) => (r.reportId === reportId ? { ...r, favorite: current.favorite } : r))
        );
      }
    });
  }

  removeReportFromList(reportId: string): void {
    this.reports.update((list) => list.filter((r) => r.reportId !== reportId));
    this.total.update((n) => Math.max(0, n - 1));
  }
}
