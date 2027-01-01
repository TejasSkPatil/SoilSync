import { LanguageService } from '../../../../core/i18n/language.service';
import { LocalDatePipe } from '../../../../core/i18n/local-date.pipe';
import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { ChartContainerComponent, SectionHeaderComponent } from '../../../../shared';
import { ReportComparisonResult, SavedReportSummary } from '../../models/report.model';
import { ReportHistoryService } from '../../services/report-history.service';

@Component({
  selector: 'app-report-comparison',
  standalone: true,
  imports: [LocalizePipe, LocalDatePipe, FormsModule, RouterLink, SectionHeaderComponent, ChartContainerComponent],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="mb-4">
        <a routerLink="/history" class="text-sm font-semibold text-[#166534] hover:underline">
          {{ '← Back to My Reports' | localize }}
        </a>
      </div>

      <app-section-header
        align="left"
        eyebrow="{{ 'Comparison' | localize }}"
        title="{{ 'Compare Soil Reports' | localize }}"
        subtitle="{{ 'Compare verified measurements side by side across two saved soil analyses.' | localize }}"
      />

      <div class="mt-6 grid gap-4 rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm sm:grid-cols-3">
        <div>
          <label for="compare-a" class="block text-xs font-semibold text-[#17251B]">{{ 'Report A' | localize }}</label>
          <select
            id="compare-a"
            [ngModel]="reportAId()"
            (ngModelChange)="reportAId.set($event)"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
          >
            <option value="">{{ 'Select first report' | localize }}</option>
            @for (r of availableReports(); track r.reportId) {
              <option [value]="r.reportId">{{ r.title }} ({{ r.crop | localize }})</option>
            }
          </select>
        </div>

        <div>
          <label for="compare-b" class="block text-xs font-semibold text-[#17251B]">{{ 'Report B' | localize }}</label>
          <select
            id="compare-b"
            [ngModel]="reportBId()"
            (ngModelChange)="reportBId.set($event)"
            class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
          >
            <option value="">{{ 'Select second report' | localize }}</option>
            @for (r of availableReports(); track r.reportId) {
              <option [value]="r.reportId">{{ r.title }} ({{ r.crop | localize }})</option>
            }
          </select>
        </div>

        <div class="flex items-end">
          <button
            type="button"
            (click)="runComparison()"
            [disabled]="loading() || !reportAId() || !reportBId() || reportAId() === reportBId()"
            class="min-h-[44px] w-full rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
          >
            {{ (loading() ? 'Comparing...' : 'Compare Reports') | localize }}
          </button>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="mt-6 rounded-xl border border-[#DC2626]/30 bg-red-50 p-4 text-sm text-[#DC2626]">
          {{ errorMessage() | localize }}
        </div>
      }

      @if (comparison(); as cmp) {
        @if (cmp.limitations.length > 0) {
          <div class="mt-6 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-[#92400E]">
            <p class="font-bold">{{ 'Comparison Limitations' | localize }}</p>
            <ul class="mt-1.5 list-disc space-y-1 pl-4">
              @for (lim of cmp.limitations; track lim) {
                <li>{{ lim | localize }}</li>
              }
            </ul>
          </div>
        }

        <div class="mt-6 overflow-x-auto rounded-2xl border border-[#E2E8E0] bg-white shadow-sm">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-[#E2E8E0] bg-[#F8FAF5] text-xs uppercase text-[#64748B]">
              <tr>
                <th class="px-4 py-3">{{ 'Parameter' | localize }}</th>
                <th class="px-4 py-3">
                  {{ cmp.reports[0].title }}
                  <span class="block font-normal normal-case text-[11px]">
                    {{ cmp.reports[0].analyzedAt | localDate: 'mediumDate' }}
                  </span>
                </th>
                <th class="px-4 py-3">
                  {{ cmp.reports[1].title }}
                  <span class="block font-normal normal-case text-[11px]">
                    {{ cmp.reports[1].analyzedAt | localDate: 'mediumDate' }}
                  </span>
                </th>
                <th class="px-4 py-3">{{ 'Difference' | localize }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E2E8E0]">
              @for (row of cmp.rows; track row.key) {
                <tr>
                  <td class="px-4 py-3 font-semibold text-[#17251B]">{{ row.label | localize }}</td>
                  <td class="px-4 py-3">
                    {{ row.valueA !== null ? row.valueA + ' ' + (row.unitA || '') : 'Not Measured' }}
                  </td>
                  <td class="px-4 py-3">
                    {{ (row.valueB !== null ? row.valueB + ' ' + (row.unitB || '') : 'Not Measured') | localize }}
                  </td>
                  <td class="px-4 py-3">
                    @if (row.comparable) {
                      <span class="font-semibold text-[#17251B]">
                        {{ ((row.difference ?? 0) > 0 ? '+' : '') | localize }}{{ row.difference }}
                        {{ row.unitA || '' }}
                      </span>
                      @if (row.percentChange !== null) {
                        <span class="ml-1 text-xs text-[#64748B]">
                          ({{ (row.percentChange > 0 ? '+' : '') | localize }}{{ row.percentChange }}%)
                        </span>
                      }
                    } @else {
                      <span class="text-xs text-[#92400E]">
                        {{ (row.incompatibilityReason || 'These measurements cannot be directly compared.') | localize }}
                      </span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (npkChartData(); as chartConfig) {
          <div class="mt-6 rounded-2xl border border-[#E2E8E0] bg-white p-5 shadow-sm">
            <h2 class="font-display text-base font-bold text-[#17251B]">
              {{ 'Compatible NPK Side-by-Side Comparison' | localize }}
            </h2>
            <div class="mt-4">
              <app-chart-container
                title="{{ 'Compatible NPK Side-by-Side Comparison' | localize }}"
                [config]="chartConfig"
              />
            </div>
          </div>
        }

        <p class="mt-4 text-xs text-[#64748B]">{{ cmp.advisory | localize }}</p>
      }
    </section>
  `,
})
export class ReportComparisonComponent implements OnInit {
  private readonly language = inject(LanguageService);
  private readonly route = inject(ActivatedRoute);
  private readonly historyApi = inject(ReportHistoryService);

  readonly availableReports = signal<SavedReportSummary[]>([]);
  readonly reportAId = signal<string>('');
  readonly reportBId = signal<string>('');
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly comparison = signal<ReportComparisonResult | null>(null);

  readonly npkChartData = computed<ChartConfiguration<'bar'> | null>(() => {
    const cmp = this.comparison();
    if (!cmp) return null;
    const npk = cmp.rows.filter(
      (r) => ['nitrogen', 'phosphorus', 'potassium'].includes(r.key) && r.comparable
    );
    if (npk.length === 0) return null;
    return {
      type: 'bar',
      data: {
        labels: npk.map((r) => this.language.localize(r.label)),
        datasets: [
          {
            label: cmp.reports[0].title,
            data: npk.map((r) => r.valueA ?? 0),
            backgroundColor: '#166534',
          },
          {
            label: cmp.reports[1].title,
            data: npk.map((r) => r.valueB ?? 0),
            backgroundColor: '#92400E',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    };
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const a = qp.get('a');
    const b = qp.get('b');
    if (a) this.reportAId.set(a);
    if (b) this.reportBId.set(b);

    this.historyApi.listReports({ limit: 50, page: 1 }).subscribe((res) => {
      if (res.success && res.data) {
        this.availableReports.set(res.data.reports);
        if (a && b && a !== b) {
          this.runComparison();
        }
      }
    });
  }

  runComparison(): void {
    const a = this.reportAId();
    const b = this.reportBId();
    if (!a || !b || a === b) return;

    this.loading.set(true);
    this.errorMessage.set(null);
    this.historyApi.compareReports([a, b]).subscribe((res) => {
      this.loading.set(false);
      if (res.success && res.data) {
        this.comparison.set(res.data);
      } else {
        this.comparison.set(null);
        this.errorMessage.set(
          res.error?.message || 'Unable to compare the selected reports.'
        );
      }
    });
  }
}
