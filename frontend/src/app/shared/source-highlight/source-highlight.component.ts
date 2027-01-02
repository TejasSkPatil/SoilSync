import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, computed, input, output } from '@angular/core';
import { HighlightRegion } from '../../features/soil-report/models/document-viewer.model';
import {
  ViewportRect,
  transformNormalizedBoxToViewport,
} from '../../features/soil-report/utils/coordinate-transform.util';

export interface RenderedHighlightItem {
  region: HighlightRegion;
  rect: ViewportRect;
  isActive: boolean;
  isSecondaryRole: boolean;
}

@Component({
  imports: [LocalizePipe],
  selector: 'app-source-highlight',
  standalone: true,
  template: `
    @if (visible() && viewportWidth() > 0 && viewportHeight() > 0) {
      <svg
        class="pointer-events-none absolute inset-0 z-10 h-full w-full"
        [attr.width]="viewportWidth()"
        [attr.height]="viewportHeight()"
        [attr.viewBox]="'0 0 ' + viewportWidth() + ' ' + viewportHeight()"
        aria-label="{{ 'Document measurement highlights' | localize }}"
      >
        @for (item of renderedItems(); track item.region.id) {
          <g
            role="button"
            tabindex="0"
            class="pointer-events-auto cursor-pointer focus:outline-none"
            [attr.aria-label]="item.region.ariaLabel"
            [attr.data-evidence-id]="item.region.evidenceId"
            [attr.data-reading-id]="item.region.readingId"
            (click)="onSelect($event, item.region)"
            (keydown.enter)="onSelect($event, item.region)"
            (keydown.space)="onSelect($event, item.region)"
          >
            <rect
              [attr.x]="item.rect.left"
              [attr.y]="item.rect.top"
              [attr.width]="item.rect.width"
              [attr.height]="item.rect.height"
              rx="4"
              [attr.fill]="fillColor(item)"
              [attr.stroke]="strokeColor(item)"
              [attr.stroke-width]="item.isActive ? 2.5 : item.isSecondaryRole ? 1.25 : 1.75"
              [attr.stroke-dasharray]="item.isSecondaryRole && !item.isActive ? '4 2' : null"
            />
          </g>
        }
      </svg>
    }
  `,
})
export class SourceHighlightComponent {
  readonly regions = input<readonly HighlightRegion[]>([]);
  readonly pageNumber = input(1);
  readonly viewportWidth = input(0);
  readonly viewportHeight = input(0);
  readonly viewerRotation = input(0);
  readonly applyRotationTransform = input(true);
  readonly activeEvidenceId = input<string | null>(null);
  readonly activeReadingId = input<string | null>(null);
  readonly visible = input(true);

  readonly regionSelected = output<HighlightRegion>();

  readonly renderedItems = computed<RenderedHighlightItem[]>(() => {
    const page = this.pageNumber();
    const w = this.viewportWidth();
    const h = this.viewportHeight();
    const rot = this.viewerRotation();
    const applyRot = this.applyRotationTransform();
    const activeEv = this.activeEvidenceId();
    const activeRead = this.activeReadingId();

    const items: RenderedHighlightItem[] = [];
    for (const region of this.regions()) {
      if (region.pageNumber !== page) continue;
      const rect = transformNormalizedBoxToViewport(
        region.boundingBox,
        w,
        h,
        rot,
        region.rotation,
        applyRot,
      );
      if (!rect) continue;
      const isActive =
        (activeEv !== null && region.evidenceId === activeEv) ||
        (activeRead !== null && region.readingId === activeRead);
      items.push({
        region,
        rect,
        isActive,
        isSecondaryRole: region.role !== 'value',
      });
    }
    return items;
  });

  onSelect(event: Event, region: HighlightRegion): void {
    event.preventDefault();
    event.stopPropagation();
    this.regionSelected.emit(region);
  }

  fillColor(item: RenderedHighlightItem): string {
    if (item.isActive) return 'rgba(22, 101, 52, 0.16)';
    switch (item.region.state) {
      case 'invalid':
        return 'rgba(220, 38, 38, 0.12)';
      case 'needs_review':
        return 'rgba(217, 119, 6, 0.12)';
      case 'corrected':
        return 'rgba(37, 99, 235, 0.10)';
      default:
        return 'rgba(22, 101, 52, 0.06)';
    }
  }

  strokeColor(item: RenderedHighlightItem): string {
    if (item.isActive) return '#166534';
    switch (item.region.state) {
      case 'invalid':
        return '#DC2626';
      case 'needs_review':
        return '#D97706';
      case 'corrected':
        return '#2563EB';
      default:
        return '#15803D';
    }
  }
}
