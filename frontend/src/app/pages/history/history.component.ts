import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DocumentDownloadService } from '../../features/documents/services/document-download.service';
import { PdfPreviewModalComponent } from '../../features/documents/components/pdf-preview-modal/pdf-preview-modal.component';
import { RenameReportDialogComponent } from '../../features/history/components/rename-report-dialog/rename-report-dialog.component';
import { SavedReportSummary } from '../../features/history/models/report.model';
import { ReportHistoryService } from '../../features/history/services/report-history.service';
import { ReportHistoryStateService } from '../../features/history/state/report-history-state.service';
import { ToastService } from '../../services';
import {
  ConfirmationDialogComponent,
  EmptyStateComponent,
  IconComponent,
  SectionHeaderComponent,
} from '../../shared';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [LocalizePipe, TranslatePipe,
    LocalDatePipe,
    FormsModule,
    RouterLink,
    SectionHeaderComponent,
    EmptyStateComponent,
    ConfirmationDialogComponent,
    RenameReportDialogComponent,
    PdfPreviewModalComponent,
    IconComponent,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <app-section-header
          align="left"
          eyebrow="{{ 'My Reports' | localize }}"
          title="{{ 'My Soil Reports' | localize }}"
          subtitle="{{ 'View, compare and download your previous soil analyses.' | localize }}"
        />
        <div class="flex flex-wrap gap-2">
          @if (selectedForCompare().length === 2) {
            <a
              [routerLink]="['/history/compare']"
              [queryParams]="{ a: selectedForCompare()[0], b: selectedForCompare()[1] }"
              class="inline-flex min-h-[44px] items-center rounded-xl border border-[#166534] bg-[#DCFCE7] px-4 py-2 text-sm font-semibold text-[#166534]"
            >
              {{ 'Compare Selected (2)' | localize }}
            </a>
          }
          <a
            routerLink="/upload"
            class="inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            {{ 'New Analysis' | localize }}
          </a>
        </div>
      </div>

      <!-- Search, Filter & Sort Controls -->
      <div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div class="relative lg:col-span-2">
          <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]">
            <app-icon name="search" sizeClass="h-4 w-4" />
          </span>
          <input
            type="search"
            [ngModel]="searchInput()"
            (ngModelChange)="onSearchChange($event)"
            placeholder="{{ 'Search by title, crop, district, or report ID...' | localize }}"
            aria-label="{{ 'Search reports' | localize }}"
            class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white pl-10 pr-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
          />
        </div>

        <select
          [ngModel]="state.filter().crop || 'all'"
          (ngModelChange)="applyFilter({ crop: $event, page: 1 })"
          aria-label="{{ 'Filter by crop' | localize }}"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B]"
        >
          <option value="all">{{ 'All Crops' | localize }}</option>
          <option value="maize">{{ 'Maize' | localize }}</option>
          <option value="wheat">{{ 'Wheat' | localize }}</option>
          <option value="rice">{{ 'Rice' | localize }}</option>
          <option value="soybean">{{ 'Soybean' | localize }}</option>
          <option value="cotton">{{ 'Cotton' | localize }}</option>
        </select>

        <select
          [ngModel]="state.filter().status || 'all'"
          (ngModelChange)="applyFilter({ status: $event, page: 1 })"
          aria-label="{{ 'Filter by status' | localize }}"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B]"
        >
          <option value="all">{{ 'All Statuses' | localize }}</option>
          <option value="ready">{{ 'Ready' | localize }}</option>
          <option value="experimental">{{ 'AI estimate' | localize }}</option>
          <option value="needs_review">{{ 'Needs Review' | localize }}</option>
          <option value="insufficient_data">{{ 'Incomplete' | localize }}</option>
          <option value="unsupported_crop">{{ 'Unsupported' | localize }}</option>
        </select>

        <select
          [ngModel]="state.filter().favorite || 'all'"
          (ngModelChange)="applyFilter({ favorite: $event, page: 1 })"
          aria-label="{{ 'Filter by favorites' | localize }}"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B]"
        >
          <option value="all">{{ 'All Reports' | localize }}</option>
          <option value="true">{{ 'Favorites Only' | localize }}</option>
        </select>

        <select
          [ngModel]="state.filter().sort || 'newest'"
          (ngModelChange)="applyFilter({ sort: $event, page: 1 })"
          aria-label="{{ 'Sort reports' | localize }}"
          class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B]"
        >
          <option value="newest">{{ 'Newest First' | localize }}</option>
          <option value="oldest">{{ 'Oldest First' | localize }}</option>
          <option value="crop">{{ 'Crop Name' | localize }}</option>
          <option value="title">{{ 'Report Title' | localize }}</option>
          <option value="updated">{{ 'Recently Updated' | localize }}</option>
        </select>
      </div>

      <!-- Toolbar: count + view toggle + clear filters -->
      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
        <div class="flex items-center gap-3">
          <span>{{ 'Showing' | localize }} {{ state.reports().length }} {{ 'of' | localize }} {{ state.total() }} {{ 'saved reports' | localize }}</span>
          @if (state.hasActiveFilters()) {
            <button
              type="button"
              (click)="resetAllFilters()"
              class="font-semibold text-[#166534] hover:underline"
            >
              {{ 'Clear Filters' | localize }}
            </button>
          }
        </div>
        <div class="hidden items-center gap-1 rounded-xl border border-[#E2E8E0] bg-white p-1 sm:inline-flex">
          <button
            type="button"
            (click)="viewMode.set('grid')"
            class="rounded-lg px-2.5 py-1 text-xs font-semibold"
            [class]="viewMode() === 'grid' ? 'bg-[#166534] text-white' : 'text-[#64748B]'"
          >
            {{ 'Cards' | localize }}
          </button>
          <button
            type="button"
            (click)="viewMode.set('table')"
            class="rounded-lg px-2.5 py-1 text-xs font-semibold"
            [class]="viewMode() === 'table' ? 'bg-[#166534] text-white' : 'text-[#64748B]'"
          >
            {{ 'Table' | localize }}
          </button>
        </div>
      </div>

      @if (state.loading()) {
        <div class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-8 text-center text-sm text-[#64748B]">
          {{ 'Loading your saved soil reports...' | localize }}
        </div>
      } @else if (state.errorMessage()) {
        <div class="mt-8 rounded-2xl border border-[#DC2626]/30 bg-red-50 p-6 text-center">
          <p class="text-sm font-semibold text-[#DC2626]">{{ state.errorMessage() | localize }}</p>
          <button
            type="button"
            (click)="state.loadReports()"
            class="mt-4 min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white"
          >
            {{ 'Retry' | localize }}
          </button>
        </div>
      } @else if (state.reports().length === 0) {
        <div class="mt-8 rounded-2xl border border-[#E2E8E0] bg-white p-10 text-center shadow-sm">
          @if (state.hasActiveFilters()) {
            <h2 class="font-display text-lg font-bold text-[#17251B]">{{ 'No reports match your search.' | localize }}</h2>
            <p class="mt-1 text-sm text-[#64748B]">{{ 'Try clearing your search or resetting active filters.' | localize }}</p>
            <button
              type="button"
              (click)="resetAllFilters()"
              class="mt-5 min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white"
            >
              {{ 'Reset Filters' | localize }}
            </button>
          } @else {
            <app-empty-state
              title="{{ 'No saved reports yet' | localize }}"
              description="{{ 'Complete your first soil analysis and save your report to access it here.' | localize }}"
            />
            <a
              routerLink="/upload"
              class="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white"
            >
              {{ 'Start Soil Analysis' | localize }}
            </a>
          }
        </div>
      } @else if (viewMode() === 'table') {
        <div class="mt-6 overflow-x-auto rounded-2xl border border-[#E2E8E0] bg-white shadow-sm">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-[#E2E8E0] bg-[#F8FAF5] text-xs uppercase text-[#64748B]">
              <tr>
                <th class="px-4 py-3">{{ 'Compare' | localize }}</th>
                <th class="px-4 py-3">{{ 'Report' | localize }}</th>
                <th class="px-4 py-3">{{ 'Crop' | localize }}</th>
                <th class="px-4 py-3">{{ 'Farm Area' | localize }}</th>
                <th class="px-4 py-3">{{ 'Date' | localize }}</th>
                <th class="px-4 py-3">{{ 'Status' | localize }}</th>
                <th class="px-4 py-3 text-right">{{ 'Actions' | localize }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E2E8E0]">
              @for (report of state.reports(); track report.reportId) {
                <tr class="hover:bg-[#F8FAF5]/60">
                  <td class="px-4 py-3">
                    <input
                      type="checkbox"
                      [checked]="isSelectedForCompare(report.reportId)"
                      (change)="toggleCompareSelection(report.reportId)"
                      aria-label="{{ 'Select for comparison' | localize }}"
                      class="h-4 w-4 rounded border-[#E2E8E0] text-[#166534]"
                    />
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        (click)="state.toggleFavorite(report.reportId)"
                        [attr.aria-label]="(report.favorite ? 'Remove from favorites' : 'Add to favorites') | localize"
                        class="text-base"
                      >
                        {{ (report.favorite ? '★' : '☆') | localize }}
                      </button>
                      <div>
                        <a
                          [routerLink]="['/history', report.reportId]"
                          class="font-semibold text-[#17251B] hover:text-[#166534] hover:underline"
                        >
                          {{ report.title }}
                        </a>
                        <p class="text-xs text-[#64748B]">{{ report.reportId }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3 capitalize">{{ report.crop | localize }}</td>
                  <td class="px-4 py-3">{{ report.areaLabel | localize }}</td>
                  <td class="px-4 py-3">{{ report.analyzedAt | localDate: 'mediumDate' }}</td>
                  <td class="px-4 py-3">
                    <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="statusBadgeClass(report.recommendationStatus)">
                      {{ report.recommendationStatus | localize }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        (click)="previewPdf(report)"
                        class="rounded-lg border border-[#E2E8E0] px-2.5 py-1 text-xs font-semibold hover:bg-gray-50"
                      >
                        {{ 'Preview' | localize }}
                      </button>
                      <button
                        type="button"
                        (click)="downloadPdf(report)"
                        class="rounded-lg border border-[#E2E8E0] px-2.5 py-1 text-xs font-semibold hover:bg-gray-50"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        (click)="renameTarget.set(report)"
                        class="rounded-lg border border-[#E2E8E0] px-2.5 py-1 text-xs font-semibold hover:bg-gray-50"
                      >
                        {{ 'Rename' | localize }}
                      </button>
                      <button
                        type="button"
                        (click)="deleteTarget.set(report)"
                        class="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                      >
                        {{ 'Delete' | localize }}
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <div class="mt-6 grid gap-4 md:grid-cols-2">
          @for (report of state.reports(); track report.reportId) {
            <article class="flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-display text-lg font-bold text-[#17251B]">
                        {{ report.title }}
                      </span>
                      <span
                        class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        [class]="statusBadgeClass(report.recommendationStatus)"
                      >
                        {{ report.recommendationStatus | localize }}
                      </span>
                    </div>
                    <p class="mt-1 text-sm capitalize text-[#64748B]">
                      {{ report.crop | localize }} &bull; {{ report.areaLabel | localize }} &bull; {{ report.locationLabel }}
                    </p>
                    <p class="mt-1 text-xs text-[#64748B]">
                      {{ report.reportId }} &bull; {{ report.analyzedAt | localDate: 'mediumDate' }}
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="state.toggleFavorite(report.reportId)"
                    [attr.aria-label]="(report.favorite ? 'Remove from favorites' : 'Add to favorites') | localize"
                    class="min-h-[36px] min-w-[36px] rounded-lg border border-[#E2E8E0] text-base hover:bg-[#F8FAF5]"
                  >
                    {{ (report.favorite ? '★' : '☆') | localize }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8E0] pt-3">
                <label class="flex cursor-pointer items-center gap-1.5 text-xs text-[#64748B]">
                  <input
                    type="checkbox"
                    [checked]="isSelectedForCompare(report.reportId)"
                    (change)="toggleCompareSelection(report.reportId)"
                    class="h-4 w-4 rounded border-[#E2E8E0] text-[#166534]"
                  />
                  {{ 'Compare' | localize }}
                </label>

                <div class="flex flex-wrap gap-1.5">
                  <a
                    [routerLink]="['/history', report.reportId]"
                    class="rounded-xl bg-[#166534] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    {{ 'View Report' | localize }}
                  </a>
                  <button
                    type="button"
                    (click)="previewPdf(report)"
                    class="rounded-xl border border-[#E2E8E0] px-3 py-1.5 text-xs font-semibold hover:bg-gray-50"
                  >
                    {{ 'Preview PDF' | localize }}
                  </button>
                  <button
                    type="button"
                    (click)="downloadPdf(report)"
                    class="rounded-xl border border-[#E2E8E0] px-3 py-1.5 text-xs font-semibold hover:bg-gray-50"
                  >
                    {{ 'Download PDF' | localize }}
                  </button>
                  <button
                    type="button"
                    (click)="renameTarget.set(report)"
                    class="rounded-xl border border-[#E2E8E0] px-3 py-1.5 text-xs font-semibold hover:bg-gray-50"
                  >
                    {{ 'Rename' | localize }}
                  </button>
                  <button
                    type="button"
                    (click)="deleteTarget.set(report)"
                    class="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                  >
                    {{ 'Delete' | localize }}
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }

      <!-- Pagination -->
      @if (state.totalPages() > 1) {
        <div class="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            [disabled]="(state.filter().page || 1) <= 1"
            (click)="goToPage((state.filter().page || 1) - 1)"
            class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            {{ 'Previous' | localize }}
          </button>
          <span class="text-xs font-semibold text-[#64748B]">
            {{ 'Page' | localize }} {{ state.filter().page || 1 }} {{ 'of' | localize }} {{ state.totalPages() }}
          </span>
          <button
            type="button"
            [disabled]="(state.filter().page || 1) >= state.totalPages()"
            (click)="goToPage((state.filter().page || 1) + 1)"
            class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            {{ 'Next' | localize }}
          </button>
        </div>
      }

      <app-rename-report-dialog
        [open]="renameTarget() !== null"
        [currentTitle]="renameTarget()?.title || ''"
        (saved)="confirmRename($event)"
        (cancelled)="renameTarget.set(null)"
      />

      <app-confirmation-dialog
        [open]="deleteTarget() !== null"
        title="{{ 'Delete this report?' | localize }}"
        [message]="'ui.removeReportConfirmation' | t: { title: deleteTarget()?.title || '' }"
        confirmLabel="{{ 'Delete Report' | localize }}"
        (confirmed)="confirmDelete()"
        (cancelled)="deleteTarget.set(null)"
      />

      <app-pdf-preview-modal
        [open]="pdfModalOpen()"
        [title]="pdfModalTitle()"
        [filename]="pdfModalFilename()"
        [pdfBlob]="pdfModalBlob()"
        [loading]="pdfLoading()"
        [errorMessage]="pdfError()"
        (downloadClicked)="downloadModalPdf()"
        (closed)="pdfModalOpen.set(false)"
      />
    </section>
  `,
})
export class HistoryComponent implements OnInit, OnDestroy {
  readonly state = inject(ReportHistoryStateService);
  private readonly historyApi = inject(ReportHistoryService);
  private readonly docService = inject(DocumentDownloadService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly searchInput = signal<string>('');
  readonly viewMode = signal<'grid' | 'table'>('grid');
  readonly selectedForCompare = signal<string[]>([]);
  readonly renameTarget = signal<SavedReportSummary | null>(null);
  readonly deleteTarget = signal<SavedReportSummary | null>(null);

  readonly pdfModalOpen = signal(false);
  readonly pdfModalTitle = signal('');
  readonly pdfModalFilename = signal('');
  readonly pdfModalBlob = signal<Blob | null>(null);
  readonly pdfLoading = signal(false);
  readonly pdfError = signal<string | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.searchInput.set(this.state.filter().search || '');
    this.state.loadReports();
  }

  ngOnDestroy(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
  }

  onSearchChange(value: string): void {
    this.searchInput.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.state.loadReports({ search: value.trim(), page: 1 });
    }, 300);
  }

  applyFilter(partial: Partial<Parameters<ReportHistoryStateService['loadReports']>[0]>): void {
    this.state.loadReports(partial);
  }

  resetAllFilters(): void {
    this.searchInput.set('');
    this.state.resetFilters();
  }

  goToPage(page: number): void {
    this.state.loadReports({ page });
  }

  isSelectedForCompare(reportId: string): boolean {
    return this.selectedForCompare().includes(reportId);
  }

  toggleCompareSelection(reportId: string): void {
    const curr = this.selectedForCompare();
    if (curr.includes(reportId)) {
      this.selectedForCompare.set(curr.filter((id) => id !== reportId));
    } else if (curr.length < 2) {
      this.selectedForCompare.set([...curr, reportId]);
    } else {
      this.selectedForCompare.set([curr[1], reportId]);
    }
  }

  statusBadgeClass(status: string): string {
    if (status === 'ready') return 'bg-[#DCFCE7] text-[#166534]';
    if (status === 'needs_review') return 'bg-amber-100 text-[#92400E]';
    return 'bg-red-100 text-[#DC2626]';
  }

  confirmRename(newTitle: string): void {
    const target = this.renameTarget();
    if (!target) return;
    this.historyApi.updateReport(target.reportId, { title: newTitle }).subscribe((res) => {
      this.renameTarget.set(null);
      if (res.success) {
        this.toast.show('Report renamed.', 'success');
        this.state.loadReports();
      } else {
        this.toast.show(res.error?.message || 'Could not rename report.', 'warning');
      }
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.historyApi.deleteReport(target.reportId).subscribe((res) => {
      this.deleteTarget.set(null);
      if (res.success) {
        this.state.removeReportFromList(target.reportId);
        this.selectedForCompare.update((list) => list.filter((id) => id !== target.reportId));
        this.toast.show('Report deleted.', 'success');
      } else {
        this.toast.show(res.error?.message || 'Unable to delete report.', 'warning');
      }
    });
  }

  downloadPdf(report: SavedReportSummary): void {
    this.docService.fetchSavedReportPdf(report.reportId, false).subscribe({
      next: ({ blob, filename }) => {
        this.docService.triggerBrowserDownload(blob, filename);
        this.toast.show('Your SoilSync report is ready.', 'success');
      },
      error: () => {
        this.toast.show('Your PDF could not be generated. Please try again.', 'warning');
      },
    });
  }

  previewPdf(report: SavedReportSummary): void {
    this.pdfModalTitle.set(report.title);
    this.pdfModalFilename.set(`SoilSync_${report.reportId}.pdf`);
    this.pdfModalBlob.set(null);
    this.pdfError.set(null);
    this.pdfLoading.set(true);
    this.pdfModalOpen.set(true);

    this.docService.fetchSavedReportPdf(report.reportId, true).subscribe({
      next: ({ blob, filename }) => {
        this.pdfLoading.set(false);
        this.pdfModalFilename.set(filename);
        this.pdfModalBlob.set(blob);
      },
      error: () => {
        this.pdfLoading.set(false);
        this.pdfError.set('Your PDF preview could not be loaded.');
      },
    });
  }

  downloadModalPdf(): void {
    const blob = this.pdfModalBlob();
    if (blob) {
      this.docService.triggerBrowserDownload(blob, this.pdfModalFilename());
      this.toast.show('Your SoilSync report is ready.', 'success');
    }
  }
}
