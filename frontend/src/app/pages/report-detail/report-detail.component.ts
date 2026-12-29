import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DEMO_HISTORY_REPORTS } from '../../demo-data/soil-demo.fixtures';
import { environment } from '../../../environments/environment';
import { HistoryService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { ResultsComponent } from '../results/results.component';
import { EmptyStateComponent } from '../../shared';

@Component({
  selector: 'app-report-detail',
  standalone: true,
  imports: [RouterLink, ResultsComponent, EmptyStateComponent],
  template: `
    <div class="no-print mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
      <a
        routerLink="/history"
        class="inline-flex items-center text-sm font-semibold text-[#166534] hover:underline"
      >
        &larr; Back to My Reports
      </a>
    </div>

    @if (found()) {
      <app-results />
    } @else {
      <div class="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <app-empty-state
          title="Report Not Found"
          description="The requested soil analysis report could not be found."
        />
      </div>
    }
  `,
})
export class ReportDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly historyService = inject(HistoryService);
  private readonly analysisState = inject(AnalysisStateService);

  readonly found = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    const existing = this.analysisState.analysisResult();
    if (existing && existing.reportId === id) {
      this.found.set(true);
      return;
    }

    this.historyService.getReportById(id).subscribe((res) => {
      if (res.success && res.data) {
        this.analysisState.setAnalysisResult(res.data.result);
        this.found.set(true);
      } else if (environment.demoMode) {
        const demo = DEMO_HISTORY_REPORTS.find((r) => r.id === id);
        if (demo) {
          this.analysisState.setAnalysisResult(demo.result);
          this.found.set(true);
        }
      }
    });
  }
}
