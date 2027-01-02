import { LocalizePipe } from '../../core/i18n/localize.pipe';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  input,
} from '@angular/core';
import type { Chart, ChartConfiguration } from 'chart.js';

let chartJsRegistered = false;

@Component({
  imports: [LocalizePipe],
  selector: 'app-chart-container',
  standalone: true,
  template: `
    <div class="rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
      <div class="mb-3">
        <h3 class="font-display text-base font-bold text-[#17251B]">{{ title() | localize }}</h3>
        @if (subtitle()) {
          <p class="text-xs text-[#64748B]">{{ subtitle() | localize }}</p>
        }
      </div>
      <div class="relative h-64 w-full">
        <canvas #canvas [attr.aria-label]="title() | localize" role="img"></canvas>
      </div>
    </div>
  `,
})
export class ChartContainerComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('canvas') canvasRef?: ElementRef<HTMLCanvasElement>;

  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly config = input.required<ChartConfiguration>();

  private chart: Chart | null = null;
  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderChart();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.viewReady) {
      this.renderChart();
    }
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private async renderChart(): Promise<void> {
    if (!this.canvasRef?.nativeElement) return;
    const { Chart: ChartCtor, registerables } = await import('chart.js');
    if (!chartJsRegistered) {
      ChartCtor.register(...registerables);
      chartJsRegistered = true;
    }
    this.chart?.destroy();
    const ctx = this.canvasRef.nativeElement.getContext('2d');
    if (!ctx) return;
    this.chart = new ChartCtor(ctx, this.config());
  }
}
