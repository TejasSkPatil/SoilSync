import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DocumentDownloadService } from '../../features/documents/services/document-download.service';
import { PdfPreviewModalComponent } from '../../features/documents/components/pdf-preview-modal/pdf-preview-modal.component';
import { RenameReportDialogComponent } from '../../features/history/components/rename-report-dialog/rename-report-dialog.component';
import { SavedReportDetail } from '../../features/history/models/report.model';
import { ReportHistoryService } from '../../features/history/services/report-history.service';
import { ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { ResultsComponent } from '../results/results.component';
import { ConfirmationDialogComponent, EmptyStateComponent } from '../../shared';

@Component({
  selector: 'app-report-detail',
  standalone: true,
  imports: [LocalizePipe, TranslatePipe,
    LocalDatePipe,
    RouterLink,
    ResultsComponent,
    EmptyStateComponent,
    RenameReportDialogComponent,
    ConfirmationDialogComponent,
    PdfPreviewModalComponent,
  ],
  template: `
    <div class="no-print mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a
          routerLink="/history"
          class="inline-flex items-center text-sm font-semibold text-[#166534] hover:underline"
        >
          {{ '← Back to My Reports' | localize }}
        </a>

        @if (reportDetail(); as rep) {
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              (click)="toggleFavorite(rep)"
              class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-gray-50"
            >
              {{ (rep.favorite ? '★ Favorited' : '☆ Favorite') | localize }}
            </button>
            <button
              type="button"
              (click)="renameOpen.set(true)"
              class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-gray-50"
            >
              {{ 'Rename' | localize }}
            </button>
            <button
              type="button"
              (click)="previewPdf(rep)"
              class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-gray-50"
            >
              {{ 'Preview PDF' | localize }}
            </button>
            <button
              type="button"
              (click)="downloadPdf(rep)"
              class="min-h-[40px] rounded-xl bg-[#166534] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#14532D]"
            >
              {{ 'Download PDF' | localize }}
            </button>
            <button
              type="button"
              (click)="createNewAnalysisFromReport(rep)"
              class="min-h-[40px] rounded-xl border border-[#166534] bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-semibold text-[#166534]"
            >
              {{ 'Create New Analysis From This Report' | localize }}
            </button>
            <button
              type="button"
              (click)="deleteOpen.set(true)"
              class="min-h-[40px] rounded-xl border border-red-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
            >
              {{ 'Delete' | localize }}
            </button>
          </div>
        }
      </div>

      @if (reportDetail(); as rep) {
        <div class="mt-4 rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] px-4 py-3 text-xs text-[#17251B]">
          <strong>{{ rep.title }}</strong> &bull; {{ rep.reportId }} {{ '• Saved analysis from' | localize }} {{ rep.analyzedAt | localDate: 'mediumDate' }} {{ '(Immutable Snapshot)' | localize }}
        </div>
      }
    </div>

    @if (loading()) {
      <div class="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-[#64748B]">
        {{ 'Loading saved report...' | localize }}
      </div>
    } @else if (reportDetail(); as rep) {
      <app-results [historicalMode]="true" [savedReportId]="rep.reportId" />

      <app-rename-report-dialog
        [open]="renameOpen()"
        [currentTitle]="rep.title"
        (saved)="confirmRename($event)"
        (cancelled)="renameOpen.set(false)"
      />

      <app-confirmation-dialog
        [open]="deleteOpen()"
        title="{{ 'Delete this report?' | localize }}"
        [message]="'ui.removeReportConfirmation' | t: { title: rep.title }"
        confirmLabel="{{ 'Delete Report' | localize }}"
        (confirmed)="confirmDelete(rep)"
        (cancelled)="deleteOpen.set(false)"
      />

      <app-pdf-preview-modal
        [open]="pdfModalOpen()"
        [title]="rep.title"
        [filename]="pdfModalFilename()"
        [pdfBlob]="pdfModalBlob()"
        [loading]="pdfLoading()"
        [errorMessage]="pdfError()"
        (downloadClicked)="downloadModalPdf()"
        (closed)="pdfModalOpen.set(false)"
      />
    } @else {
      <div class="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <app-empty-state
          title="{{ 'Report Not Found' | localize }}"
          description="{{ 'This report is unavailable or you no longer have access.' | localize }}"
        />
      </div>
    }
  `,
})
export class ReportDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly historyApi = inject(ReportHistoryService);
  private readonly docService = inject(DocumentDownloadService);
  private readonly analysisState = inject(AnalysisStateService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly reportDetail = signal<SavedReportDetail | null>(null);
  readonly renameOpen = signal(false);
  readonly deleteOpen = signal(false);

  readonly pdfModalOpen = signal(false);
  readonly pdfModalFilename = signal('');
  readonly pdfModalBlob = signal<Blob | null>(null);
  readonly pdfLoading = signal(false);
  readonly pdfError = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      return;
    }

    this.historyApi.getReport(id).subscribe((res) => {
      this.loading.set(false);
      if (res.success && res.data) {
        this.reportDetail.set(res.data);
        this.analysisState.unifiedRecommendation.set(res.data.snapshot);
      }
    });
  }

  toggleFavorite(rep: SavedReportDetail): void {
    const next = !rep.favorite;
    this.reportDetail.set({ ...rep, favorite: next });
    this.historyApi.updateReport(rep.reportId, { favorite: next }).subscribe((res) => {
      if (!res.success) {
        this.reportDetail.set({ ...rep, favorite: rep.favorite });
        this.toast.show(res.error?.message || 'Could not update favorite.', 'warning');
      }
    });
  }

  confirmRename(newTitle: string): void {
    const rep = this.reportDetail();
    if (!rep) return;
    this.historyApi.updateReport(rep.reportId, { title: newTitle }).subscribe((res) => {
      this.renameOpen.set(false);
      if (res.success) {
        this.reportDetail.set({ ...rep, title: newTitle });
        this.toast.show('Report renamed.', 'success');
      } else {
        this.toast.show(res.error?.message || 'Could not rename report.', 'warning');
      }
    });
  }

  confirmDelete(rep: SavedReportDetail): void {
    this.historyApi.deleteReport(rep.reportId).subscribe((res) => {
      this.deleteOpen.set(false);
      if (res.success) {
        this.toast.show('Report deleted.', 'success');
        this.router.navigate(['/history']);
      } else {
        this.toast.show(res.error?.message || 'Could not delete report.', 'warning');
      }
    });
  }

  createNewAnalysisFromReport(rep: SavedReportDetail): void {
    const farm = rep.snapshot?.farmSummary;
    this.analysisState.resetAll();
    if (farm) {
      this.analysisState.updateFarmDetails({
        crop: (farm.crop as any) || null,
        area: farm.area?.value ?? null,
        areaUnit: (farm.area?.unit as any) || 'acres',
        location: {
          state: farm.location?.state || '',
          district: farm.location?.district || '',
          village: farm.location?.village || '',
        },
        season: (farm.season as any) || '',
        irrigationMethod: (farm.irrigationMethod as any) || '',
      });
    }
    this.toast.show(
      `Prefilled details from ${rep.reportId}. Please verify current soil and field conditions.`,
      'info'
    );
    this.router.navigate(['/manual-entry']);
  }

  downloadPdf(rep: SavedReportDetail): void {
    this.docService.fetchSavedReportPdf(rep.reportId, false).subscribe({
      next: ({ blob, filename }) => {
        this.docService.triggerBrowserDownload(blob, filename);
        this.toast.show('Your SoilSync report is ready.', 'success');
      },
      error: () => {
        this.toast.show('Your PDF could not be generated. Please try again.', 'warning');
      },
    });
  }

  previewPdf(rep: SavedReportDetail): void {
    this.pdfModalFilename.set(`SoilSync_${rep.reportId}.pdf`);
    this.pdfModalBlob.set(null);
    this.pdfError.set(null);
    this.pdfLoading.set(true);
    this.pdfModalOpen.set(true);

    this.docService.fetchSavedReportPdf(rep.reportId, true).subscribe({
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
