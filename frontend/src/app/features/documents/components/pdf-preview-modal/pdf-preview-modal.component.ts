import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  inject,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  imports: [LocalizePipe],
  selector: 'app-pdf-preview-modal',
  standalone: true,
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-preview-title"
      >
        <div class="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E2E8E0] bg-white shadow-2xl">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8E0] bg-[#F8FAF5] px-5 py-3.5">
            <div>
              <h2 id="pdf-preview-title" class="font-display text-base font-bold text-[#17251B]">
                {{ title || 'SoilSync PDF Preview' }}
              </h2>
              <p class="text-xs text-[#64748B]">{{ filename }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="downloadClicked.emit()"
                class="min-h-[40px] rounded-xl bg-[#166534] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                {{ 'Download PDF' | localize }}
              </button>
              <button
                type="button"
                (click)="printPreview()"
                class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-xs font-semibold text-[#17251B] hover:bg-gray-50"
              >
                {{ 'Print' | localize }}
              </button>
              <button
                type="button"
                (click)="closed.emit()"
                class="min-h-[40px] rounded-xl border border-[#E2E8E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#64748B] hover:bg-gray-50"
              >
                {{ 'Close' | localize }}
              </button>
            </div>
          </div>

          <div class="relative flex-1 bg-slate-100">
            @if (loading) {
              <div class="flex h-full items-center justify-center text-sm font-medium text-[#64748B]">
                {{ 'Generating PDF preview...' | localize }}
              </div>
            } @else if (errorMessage) {
              <div class="flex h-full flex-col items-center justify-center p-6 text-center">
                <p class="text-sm font-semibold text-[#DC2626]">{{ errorMessage | localize }}</p>
                <button
                  type="button"
                  (click)="downloadClicked.emit()"
                  class="mt-4 min-h-[40px] rounded-xl bg-[#166534] px-4 py-2 text-xs font-semibold text-white"
                >
                  {{ 'Download PDF Instead' | localize }}
                </button>
              </div>
            } @else if (safeUrl()) {
              <iframe
                [src]="safeUrl()"
                title="{{ 'SoilSync PDF Document Preview' | localize }}"
                class="h-full w-full border-0"
              ></iframe>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class PdfPreviewModalComponent implements OnChanges, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);

  @Input() open = false;
  @Input() title = '';
  @Input() filename = 'SoilSync_Report.pdf';
  @Input() pdfBlob: Blob | null = null;
  @Input() loading = false;
  @Input() errorMessage: string | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() downloadClicked = new EventEmitter<void>();

  readonly safeUrl = signal<SafeResourceUrl | null>(null);
  private rawObjectUrl: string | null = null;

  ngOnChanges(): void {
    this.revokeObjectUrl();
    if (this.open && this.pdfBlob) {
      this.rawObjectUrl = URL.createObjectURL(this.pdfBlob);
      this.safeUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.rawObjectUrl));
    } else {
      this.safeUrl.set(null);
    }
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open) {
      this.closed.emit();
    }
  }

  printPreview(): void {
    if (this.rawObjectUrl) {
      const win = window.open(this.rawObjectUrl, '_blank', 'noopener');
      win?.print();
    }
  }

  private revokeObjectUrl(): void {
    if (this.rawObjectUrl) {
      URL.revokeObjectURL(this.rawObjectUrl);
      this.rawObjectUrl = null;
    }
  }
}
