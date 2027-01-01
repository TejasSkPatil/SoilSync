import { LocalizePipe } from '../../core/i18n/localize.pipe';
import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { HighlightRegion } from '../../features/soil-report/models/document-viewer.model';
import { transformNormalizedBoxToViewport } from '../../features/soil-report/utils/coordinate-transform.util';
import { SourceHighlightComponent } from '../source-highlight/source-highlight.component';

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;
const MAX_CANVAS_SIDE = 4096;

@Component({
  selector: 'app-document-viewer',
  standalone: true,
  imports: [LocalizePipe, SourceHighlightComponent],
  template: `
    <div class="rounded-2xl border border-[#E2E8E0] bg-white p-4 shadow-sm">
      <!-- Viewer Toolbar -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E0] pb-3">
        <div class="min-w-0">
          <h2 class="font-display text-sm font-bold text-[#17251B] sm:text-base">
            {{ 'Original Report' | localize }}
          </h2>
          @if (file(); as f) {
            <p class="truncate text-xs text-[#64748B]">{{ f.name }}</p>
          }
        </div>

        <div class="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="{{ 'Document viewer controls' | localize }}">
          <button
            type="button"
            (click)="zoomOut()"
            [disabled]="zoom() <= minZoom"
            aria-label="{{ 'Zoom out' | localize }}"
            title="{{ 'Zoom out' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-2.5 text-xs font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-40"
          >
            -
          </button>
          <span class="min-w-[44px] text-center text-xs font-semibold text-[#17251B]">
            {{ Math.round(zoom() * 100) }}%
          </span>
          <button
            type="button"
            (click)="zoomIn()"
            [disabled]="zoom() >= maxZoom"
            aria-label="{{ 'Zoom in' | localize }}"
            title="{{ 'Zoom in' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-2.5 text-xs font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-40"
          >
            +
          </button>
          <button
            type="button"
            (click)="setZoom(1)"
            aria-label="{{ 'Actual size' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-2 text-xs font-medium text-[#17251B] hover:bg-gray-50"
          >
            100%
          </button>
          <button
            type="button"
            (click)="rotateClockwise()"
            aria-label="{{ 'Rotate clockwise 90 degrees' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-2 text-xs font-medium text-[#17251B] hover:bg-gray-50"
          >
            {{ 'Rotate' | localize }}
          </button>
          <button
            type="button"
            (click)="toggleHighlights()"
            [attr.aria-pressed]="highlightsVisible()"
            aria-label="{{ 'Toggle measurement highlights' | localize }}"
            class="min-h-[34px] rounded-lg border px-2 text-xs font-medium"
            [class]="
              highlightsVisible()
                ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                : 'border-[#E2E8E0] bg-white text-[#64748B]'
            "
          >
            {{ (highlightsVisible() ? 'Highlights On' : 'Highlights Off') | localize }}
          </button>
          <button
            type="button"
            (click)="resetView()"
            aria-label="{{ 'Reset view' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-2 text-xs font-medium text-[#64748B] hover:bg-gray-50"
          >
            {{ 'Reset' | localize }}
          </button>
        </div>
      </div>

      <!-- Page Navigation (only for multi-page documents) -->
      @if (totalPages() > 1) {
        <div class="mt-2.5 flex items-center justify-between text-xs">
          <button
            type="button"
            (click)="goToPage(pageNumber() - 1)"
            [disabled]="pageNumber() <= 1"
            aria-label="{{ 'Previous page' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-3 font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-40"
          >
            {{ 'Previous' | localize }}
          </button>
          <span class="font-semibold text-[#17251B]">
            {{ 'Page' | localize }} {{ pageNumber() }} {{ 'of' | localize }} {{ totalPages() }}
          </span>
          <button
            type="button"
            (click)="goToPage(pageNumber() + 1)"
            [disabled]="pageNumber() >= totalPages()"
            aria-label="{{ 'Next page' | localize }}"
            class="min-h-[34px] rounded-lg border border-[#E2E8E0] px-3 font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-40"
          >
            {{ 'Next' | localize }}
          </button>
        </div>
      }

      <!-- Scrollable Viewport -->
      <div
        #scrollContainer
        class="mt-3 max-h-[34rem] overflow-auto rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-3"
      >
        @if (!file()) {
          <div class="flex flex-col items-center justify-center p-8 text-center">
            <p class="text-sm font-semibold text-[#17251B]">{{ 'Original document unavailable' | localize }}</p>
            <p class="mt-1 text-xs text-[#64748B]">
              {{ 'You can still review, edit, and confirm all extracted soil measurements.' | localize }}
            </p>
          </div>
        } @else if (renderError()) {
          <div role="alert" class="flex flex-col items-center justify-center p-8 text-center">
            <p class="text-sm font-semibold text-[#DC2626]">
              {{ 'We couldn\\'t display this document. You can still review and edit the extracted measurements.' | localize }}
            </p>
            <p class="mt-1 text-xs text-[#64748B]">{{ renderError() | localize }}</p>
          </div>
        } @else {
          @if (loadingPage()) {
            <p class="mb-2 text-center text-xs font-medium text-[#64748B]">{{ 'Loading page' | localize }} {{ pageNumber() }}...</p>
          }

          <div
            class="relative mx-auto inline-block bg-white shadow-sm"
            [style.width.px]="viewportWidth() > 0 ? viewportWidth() : null"
            [style.height.px]="viewportHeight() > 0 ? viewportHeight() : null"
          >
            @if (isPdf()) {
              <canvas #pdfCanvas class="block"></canvas>
            } @else if (previewUrl()) {
              <img
                #imageEl
                [src]="previewUrl()!"
                [alt]="('Soil report ' + (file()?.name || 'image')) | localize"
                (load)="onImageLoad()"
                (error)="onImageError()"
                class="block max-w-none select-none"
                [style.width.px]="imageDisplayWidth()"
                [style.height.px]="imageDisplayHeight()"
                [style.transform]="'rotate(' + rotation() + 'deg)'"
              />
            }

            <app-source-highlight
              [regions]="highlights()"
              [pageNumber]="pageNumber()"
              [viewportWidth]="viewportWidth()"
              [viewportHeight]="viewportHeight()"
              [viewerRotation]="rotation()"
              [applyRotationTransform]="!isPdf()"
              [activeEvidenceId]="activeEvidenceId()"
              [activeReadingId]="activeReadingId()"
              [visible]="highlightsVisible()"
              (regionSelected)="regionSelected.emit($event)"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class DocumentViewerComponent implements OnDestroy {
  readonly Math = Math;
  readonly minZoom = MIN_ZOOM;
  readonly maxZoom = MAX_ZOOM;

  @ViewChild('pdfCanvas') pdfCanvasRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild('imageEl') imageRef?: ElementRef<HTMLImageElement>;
  @ViewChild('scrollContainer') scrollContainerRef?: ElementRef<HTMLDivElement>;

  readonly file = input<File | null>(null);
  readonly previewUrl = input<string | null>(null);
  readonly pageNumber = input(1);
  readonly zoom = input(1);
  readonly rotation = input(0);
  readonly highlights = input<readonly HighlightRegion[]>([]);
  readonly activeEvidenceId = input<string | null>(null);
  readonly activeReadingId = input<string | null>(null);

  readonly pageChanged = output<number>();
  readonly totalPagesLoaded = output<number>();
  readonly zoomChanged = output<number>();
  readonly rotationChanged = output<number>();
  readonly regionSelected = output<HighlightRegion>();
  readonly documentError = output<string>();

  readonly totalPages = signal(1);
  readonly loadingPage = signal(false);
  readonly renderError = signal<string | null>(null);
  readonly highlightsVisible = signal(true);
  readonly viewportWidth = signal(0);
  readonly viewportHeight = signal(0);
  readonly naturalImgWidth = signal(0);
  readonly naturalImgHeight = signal(0);

  readonly isPdf = computed(() => {
    const f = this.file();
    if (!f) return false;
    return f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
  });

  readonly imageDisplayWidth = computed(() => {
    const w = this.naturalImgWidth();
    if (!w) return null;
    const containerW = this.scrollContainerRef?.nativeElement?.clientWidth || 520;
    const fitScale = Math.min(1, (containerW - 32) / w);
    return Math.round(w * fitScale * this.zoom());
  });

  readonly imageDisplayHeight = computed(() => {
    const h = this.naturalImgHeight();
    const w = this.naturalImgWidth();
    if (!h || !w) return null;
    const dispW = this.imageDisplayWidth();
    return dispW ? Math.round((dispW * h) / w) : null;
  });

  private loadedPdfFile: File | null = null;
  private pdfDoc: any = null;
  private activeRenderTask: any = null;
  private renderGeneration = 0;

  constructor() {
    effect(() => {
      const f = this.file();
      const page = this.pageNumber();
      const z = this.zoom();
      const rot = this.rotation();

      if (!f) {
        this.destroyPdf();
        this.renderError.set(null);
        this.viewportWidth.set(0);
        this.viewportHeight.set(0);
        return;
      }

      if (this.isPdf()) {
        void this.renderPdf(f, page, z, rot);
      } else {
        this.totalPages.set(1);
        this.totalPagesLoaded.emit(1);
        const dw = this.imageDisplayWidth();
        const dh = this.imageDisplayHeight();
        if (dw && dh) {
          this.viewportWidth.set(dw);
          this.viewportHeight.set(dh);
        }
      }
    });

    effect(() => {
      const activeEv = this.activeEvidenceId();
      const w = this.viewportWidth();
      const h = this.viewportHeight();
      const page = this.pageNumber();
      if (!activeEv || w <= 0 || h <= 0) return;

      const region = this.highlights().find((r) => r.evidenceId === activeEv && r.pageNumber === page);
      if (!region) return;

      const rect = transformNormalizedBoxToViewport(
        region.boundingBox,
        w,
        h,
        this.rotation(),
        region.rotation,
        !this.isPdf(),
      );
      if (!rect) return;

      const container = this.scrollContainerRef?.nativeElement;
      if (container && typeof container.scrollTo === 'function') {
        const targetTop = Math.max(0, rect.top - container.clientHeight / 3);
        const targetLeft = Math.max(0, rect.left - container.clientWidth / 3);
        container.scrollTo({ top: targetTop, left: targetLeft, behavior: 'smooth' });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroyPdf();
  }

  private async destroyPdf(): Promise<void> {
    this.renderGeneration += 1;
    try {
      this.activeRenderTask?.cancel();
    } catch {
      // Ignore already finished render task cancellation
    }
    this.activeRenderTask = null;
    if (this.pdfDoc) {
      try {
        await this.pdfDoc.destroy();
      } catch {
        // Ignore cleanup errors
      }
      this.pdfDoc = null;
    }
    this.loadedPdfFile = null;
  }

  private async renderPdf(file: File, pageNumber: number, zoom: number, rotation: number): Promise<void> {
    const gen = ++this.renderGeneration;
    this.loadingPage.set(true);
    this.renderError.set(null);

    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/assets/pdfjs/pdf.worker.min.mjs';

      if (this.loadedPdfFile !== file || !this.pdfDoc) {
        if (this.pdfDoc) {
          await this.pdfDoc.destroy().catch(() => undefined);
        }
        const buffer = await file.arrayBuffer();
        if (gen !== this.renderGeneration) return;

        const loadingTask = pdfjs.getDocument({
          data: new Uint8Array(buffer),
          disableAutoFetch: true,
        });
        this.pdfDoc = await loadingTask.promise;
        this.loadedPdfFile = file;
        this.totalPages.set(this.pdfDoc.numPages);
        this.totalPagesLoaded.emit(this.pdfDoc.numPages);
      }

      const safePage = Math.max(1, Math.min(pageNumber, this.pdfDoc.numPages));
      const page = await this.pdfDoc.getPage(safePage);
      if (gen !== this.renderGeneration) return;

      const baseViewport = page.getViewport({ scale: 1, rotation });
      const containerW = this.scrollContainerRef?.nativeElement?.clientWidth || 520;
      const fitScale = Math.max(0.4, (containerW - 32) / baseViewport.width);
      const cssScale = fitScale * zoom;
      const cssViewport = page.getViewport({ scale: cssScale, rotation });

      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const backingW = Math.min(MAX_CANVAS_SIDE, Math.round(cssViewport.width * dpr));
      const backingH = Math.min(MAX_CANVAS_SIDE, Math.round(cssViewport.height * dpr));

      this.viewportWidth.set(Math.round(cssViewport.width));
      this.viewportHeight.set(Math.round(cssViewport.height));

      const canvas = this.pdfCanvasRef?.nativeElement;
      if (!canvas) {
        this.loadingPage.set(false);
        return;
      }

      try {
        this.activeRenderTask?.cancel();
      } catch {
        // Ignore
      }

      canvas.width = backingW;
      canvas.height = backingH;
      canvas.style.width = `${Math.round(cssViewport.width)}px`;
      canvas.style.height = `${Math.round(cssViewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const renderViewport = page.getViewport({
        scale: cssScale * (backingW / cssViewport.width),
        rotation,
      });

      this.activeRenderTask = page.render({
        canvasContext: ctx,
        viewport: renderViewport,
      });
      await this.activeRenderTask.promise;
      if (gen === this.renderGeneration) {
        this.loadingPage.set(false);
      }
    } catch (err: any) {
      if (gen !== this.renderGeneration || err?.name === 'RenderingCancelledException') {
        return;
      }
      this.loadingPage.set(false);
      const msg = err?.message || 'Unable to render PDF document.';
      this.renderError.set(msg);
      this.documentError.emit(msg);
    }
  }

  onImageLoad(): void {
    const img = this.imageRef?.nativeElement;
    if (!img) return;
    this.naturalImgWidth.set(img.naturalWidth || 600);
    this.naturalImgHeight.set(img.naturalHeight || 800);
    const dw = this.imageDisplayWidth();
    const dh = this.imageDisplayHeight();
    if (dw && dh) {
      this.viewportWidth.set(dw);
      this.viewportHeight.set(dh);
    }
  }

  onImageError(): void {
    const msg = 'The uploaded image could not be displayed.';
    this.renderError.set(msg);
    this.documentError.emit(msg);
  }

  zoomIn(): void {
    this.setZoom(Math.min(MAX_ZOOM, Number((this.zoom() + ZOOM_STEP).toFixed(2))));
  }

  zoomOut(): void {
    this.setZoom(Math.max(MIN_ZOOM, Number((this.zoom() - ZOOM_STEP).toFixed(2))));
  }

  setZoom(next: number): void {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    this.zoomChanged.emit(clamped);
  }

  rotateClockwise(): void {
    this.rotationChanged.emit((this.rotation() + 90) % 360);
  }

  goToPage(page: number): void {
    const clamped = Math.max(1, Math.min(this.totalPages(), page));
    if (clamped !== this.pageNumber()) {
      this.pageChanged.emit(clamped);
    }
  }

  toggleHighlights(): void {
    this.highlightsVisible.update((v) => !v);
  }

  resetView(): void {
    this.zoomChanged.emit(1);
    this.rotationChanged.emit(0);
    this.highlightsVisible.set(true);
  }
}
