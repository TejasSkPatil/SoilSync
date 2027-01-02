import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdditionalParameterItem, SoilParameter } from '../../models';
import { SoilReportService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import {
  DemoBannerComponent,
  DocumentViewerComponent,
  IconComponent,
  ProgressStepperComponent,
} from '../../shared';
import { HighlightRegion } from '../../features/soil-report/models/document-viewer.model';
import { EvidenceSelectionService } from '../../features/soil-report/services/evidence-selection.service';
import {
  VerificationFilterTab,
  VerificationSummaryComponent,
} from '../../features/soil-report/components/verification-summary/verification-summary.component';
import { SampleSelectorComponent } from '../../features/soil-report/components/sample-selector/sample-selector.component';
import { ParameterGroupComponent } from '../../features/soil-report/components/parameter-group/parameter-group.component';
import { AdditionalParametersComponent } from '../../features/soil-report/components/additional-parameters/additional-parameters.component';

@Component({
  selector: 'app-verify-report',
  standalone: true,
  imports: [LocalizePipe,
    FormsModule,
    RouterLink,
    ProgressStepperComponent,
    DemoBannerComponent,
    DocumentViewerComponent,
    IconComponent,
    VerificationSummaryComponent,
    SampleSelectorComponent,
    ParameterGroupComponent,
    AdditionalParametersComponent,
    TranslatePipe,
  ],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="2" />

      @if (analysisState.isDemoActive()) {
        <app-demo-banner
          message="{{ 'You are reviewing an illustrative sample soil report. You can edit values or proceed to see how the workflow operates.' | localize }}"
        />
      }

      <div class="grid gap-6 lg:grid-cols-12">
        <!-- Uploaded Report Preview (Left on Desktop, Collapsible on Mobile) -->
        @if (analysisState.selectedFile(); as file) {
          <aside class="lg:col-span-5">
            <div class="lg:sticky lg:top-24">
              <div class="mb-2 flex items-center justify-end lg:hidden">
                <button
                  type="button"
                  (click)="previewCollapsed.set(!previewCollapsed())"
                  class="min-h-[36px] rounded-lg border border-[#E2E8E0] bg-white px-3 text-xs font-semibold text-[#166534]"
                >
                  {{ (previewCollapsed() ? 'Show Original Report' : 'Hide Original Report') | localize }}
                </button>
              </div>
              @if (!previewCollapsed()) {
                <app-document-viewer
                  [file]="file"
                  [previewUrl]="analysisState.filePreviewUrl()"
                  [pageNumber]="viewerPage()"
                  [zoom]="zoomScale()"
                  [rotation]="rotationDeg()"
                  [highlights]="evidenceSelection.highlightRegions()"
                  [activeEvidenceId]="evidenceSelection.selection().evidenceId"
                  [activeReadingId]="evidenceSelection.selection().readingId"
                  (pageChanged)="viewerPage.set($event); evidenceSelection.setPage($event)"
                  (zoomChanged)="zoomScale.set($event)"
                  (rotationChanged)="rotationDeg.set($event)"
                  (regionSelected)="onDocumentRegionSelected($event)"
                />
              }
            </div>
          </aside>
        }

        <!-- Extraction Summary & Editable Soil Parameters -->
        <div [class]="analysisState.selectedFile() ? 'lg:col-span-7' : 'lg:col-span-12'">
          <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
            <h1 class="font-display text-2xl font-bold text-[#17251B]">
              {{ 'verify.title' | t }}
            </h1>
            <p class="mt-1.5 text-sm text-[#64748B]">
              {{ 'verify.subtitle' | t }}
            </p>

            <!-- Extraction Summary & Filter Tabs -->
            <app-verification-summary
              [totalCount]="editableParams().length"
              [extractedCount]="extractedCount()"
              [missingCount]="missingCount()"
              [needsReviewCount]="needsReviewCount()"
              [modifiedCount]="modifiedCount()"
              [activeFilter]="activeFilter()"
              (filterChanged)="activeFilter.set($event)"
            />

            <!-- Multiple Sample Selector -->
            <app-sample-selector
              [samples]="analysisState.availableSamples()"
              [selectedSampleIndex]="analysisState.selectedSampleIndex()"
              (sampleSelected)="selectSample($event)"
            />

            @if (validationError()) {
              <div
                role="alert"
                class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
              >
                <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
                <span>{{ validationError() | localize }}</span>
              </div>
            }

            <!-- Categorized Registry-Driven Parameter Groups -->
            <app-parameter-group
              [title]="'verify.categories.property' | t"
              [parameters]="propertyParams()"
              [changedKeys]="changedKeys()"
              [errorsByKey]="errorsByKey()"
              [activeReadingId]="evidenceSelection.selection().readingId"
              [evidenceReadingIds]="evidenceReadingIds()"
              (valueChanged)="onValueChange($event.key, $event.value)"
              (unitChanged)="onUnitChange($event.key, $event.unit)"
              (restoreRequested)="restoreOriginal($event)"
              (clearRequested)="clearField($event)"
              (viewSourceRequested)="onViewSource($event)"
              (fieldFocused)="onFieldFocused($event)"
            />
            <app-parameter-group
              [title]="'verify.categories.primary' | t"
              [parameters]="primaryParams()"
              [changedKeys]="changedKeys()"
              [errorsByKey]="errorsByKey()"
              [activeReadingId]="evidenceSelection.selection().readingId"
              [evidenceReadingIds]="evidenceReadingIds()"
              (valueChanged)="onValueChange($event.key, $event.value)"
              (unitChanged)="onUnitChange($event.key, $event.unit)"
              (restoreRequested)="restoreOriginal($event)"
              (clearRequested)="clearField($event)"
              (viewSourceRequested)="onViewSource($event)"
              (fieldFocused)="onFieldFocused($event)"
            />
            <app-parameter-group
              [title]="'verify.categories.secondary' | t"
              [parameters]="secondaryParams()"
              [changedKeys]="changedKeys()"
              [errorsByKey]="errorsByKey()"
              [activeReadingId]="evidenceSelection.selection().readingId"
              [evidenceReadingIds]="evidenceReadingIds()"
              (valueChanged)="onValueChange($event.key, $event.value)"
              (unitChanged)="onUnitChange($event.key, $event.unit)"
              (restoreRequested)="restoreOriginal($event)"
              (clearRequested)="clearField($event)"
              (viewSourceRequested)="onViewSource($event)"
              (fieldFocused)="onFieldFocused($event)"
            />
            <app-parameter-group
              [title]="'verify.categories.micronutrient' | t"
              [parameters]="micronutrientParams()"
              [changedKeys]="changedKeys()"
              [errorsByKey]="errorsByKey()"
              [activeReadingId]="evidenceSelection.selection().readingId"
              [evidenceReadingIds]="evidenceReadingIds()"
              (valueChanged)="onValueChange($event.key, $event.value)"
              (unitChanged)="onUnitChange($event.key, $event.unit)"
              (restoreRequested)="restoreOriginal($event)"
              (clearRequested)="clearField($event)"
              (viewSourceRequested)="onViewSource($event)"
              (fieldFocused)="onFieldFocused($event)"
            />

            <!-- Additional / Unrecognized Laboratory Parameters -->
            <app-additional-parameters
              [items]="additionalParams()"
              (addManual)="addAdditionalParameter($event)"
              (removeManual)="removeAdditionalParameter($event)"
              (toggleExclude)="toggleExcludeAdditionalParameter($event)"
            />

            <!-- Confirmation Checkbox -->
            <div class="mt-6 rounded-xl border border-[#E2E8E0] bg-[#F0FDF4] p-4">
              <label class="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  [ngModel]="confirmedCheckbox()"
                  (ngModelChange)="confirmedCheckbox.set($event)"
                  class="mt-1 h-4 w-4 rounded border-[#166534] text-[#166534] focus:ring-[#166534]"
                />
                <span class="text-sm font-medium text-[#17251B]">
                  {{ 'I have reviewed the soil measurements and their units against my original report.' | localize }}
                </span>
              </label>
            </div>

            <!-- Actions -->
            <div class="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
              <div class="flex flex-wrap gap-3">
                <a
                  routerLink="/upload"
                  class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
                >
                  {{ 'Back to Upload' | localize }}
                </a>
                <a
                  routerLink="/manual-entry"
                  class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#166534] hover:bg-[#F0FDF4]"
                >
                  {{ 'Enter Missing Values' | localize }}
                </a>
              </div>

              <button
                type="button"
                [disabled]="validating()"
                (click)="confirmAndContinue()"
                class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
              >
                {{ (validating() ? 'Validating...' : 'Confirm and Continue') | localize }}
                <app-icon name="chevron-right" sizeClass="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class VerifyReportComponent implements OnInit {
  readonly analysisState = inject(AnalysisStateService);
  readonly evidenceSelection = inject(EvidenceSelectionService);
  private readonly soilReportService = inject(SoilReportService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly editableParams = signal<SoilParameter[]>([]);
  readonly additionalParams = signal<AdditionalParameterItem[]>([]);
  readonly confirmedCheckbox = signal(false);
  readonly previewCollapsed = signal(false);
  readonly validationError = signal<string | null>(null);
  readonly validating = signal(false);
  readonly activeFilter = signal<VerificationFilterTab>('all');
  readonly viewerPage = signal(1);
  readonly zoomScale = signal(1);
  readonly rotationDeg = signal(0);

  readonly evidenceReadingIds = computed(() => new Set(this.evidenceSelection.regionsByReadingId().keys()));

  readonly extractedCount = computed(
    () => this.editableParams().filter((p) => p.measurement.value !== null).length,
  );
  readonly needsReviewCount = computed(
    () =>
      this.editableParams().filter((p) =>
        ['needs_review', 'ambiguous', 'unreadable', 'invalid', 'unverified', 'extracted'].includes(
          p.status,
        ),
      ).length,
  );
  readonly missingCount = computed(
    () => this.editableParams().filter((p) => p.measurement.value === null).length,
  );
  readonly modifiedCount = computed(
    () =>
      this.editableParams().filter((p) => ['corrected', 'entered_manually'].includes(p.status))
        .length,
  );

  readonly filteredParams = computed(() => {
    const filter = this.activeFilter();
    const list = this.editableParams();
    switch (filter) {
      case 'extracted':
        return list.filter((p) => p.measurement.value !== null && p.status !== 'entered_manually');
      case 'needs_review':
        return list.filter((p) =>
          [
            'needs_review',
            'ambiguous',
            'unreadable',
            'invalid',
            'unverified',
            'extracted',
          ].includes(p.status),
        );
      case 'missing':
        return list.filter((p) => p.measurement.value === null);
      case 'modified':
        return list.filter((p) => ['corrected', 'entered_manually'].includes(p.status));
      default:
        return list;
    }
  });

  readonly propertyParams = computed(() =>
    this.filteredParams().filter((p) => p.category === 'property'),
  );
  readonly primaryParams = computed(() =>
    this.filteredParams().filter((p) => p.category === 'primary'),
  );
  readonly secondaryParams = computed(() =>
    this.filteredParams().filter((p) => p.category === 'secondary'),
  );
  readonly micronutrientParams = computed(() =>
    this.filteredParams().filter(
      (p) => p.category === 'micronutrient' || p.category === 'secondary_micro',
    ),
  );

  readonly changedKeys = computed(() => {
    const set = new Set<string>();
    for (const p of this.editableParams()) {
      if (this.hasChangedFromOriginal(p)) set.add(p.key);
    }
    return set;
  });

  readonly errorsByKey = computed(() => {
    const map = new Map<string, string | null>();
    for (const p of this.editableParams()) {
      map.set(p.key, this.getFieldValidationError(p));
    }
    return map;
  });

  ngOnInit(): void {
    this.syncFromState();
  }

  private syncFromState(): void {
    const cloned = this.analysisState.soilParameters().map((p) => ({
      ...p,
      measurement: { ...p.measurement },
      warnings: p.warnings ? [...p.warnings] : [],
    }));
    this.editableParams.set(cloned);
    this.additionalParams.set(this.analysisState.additionalParameters().map((a) => ({ ...a })));
    this.confirmedCheckbox.set(this.analysisState.verifiedByUser());
    const sampleId =
      this.analysisState.availableSamples().find(
        (s) => s.sampleIndex === this.analysisState.selectedSampleIndex(),
      )?.sampleId ?? `sample-${this.analysisState.selectedSampleIndex()}`;
    this.evidenceSelection.indexParameters(cloned, sampleId);
  }

  onFieldFocused(readingId: string): void {
    const region = this.evidenceSelection.selectFromField(readingId, 'field');
    if (region && region.pageNumber !== this.viewerPage()) {
      this.viewerPage.set(region.pageNumber);
    }
  }

  onViewSource(readingId: string): void {
    const region = this.evidenceSelection.selectFromField(readingId, 'field');
    if (region) {
      this.previewCollapsed.set(false);
      this.viewerPage.set(region.pageNumber);
    }
  }

  onDocumentRegionSelected(region: HighlightRegion): void {
    const selected = this.evidenceSelection.selectFromDocument(region.evidenceId);
    if (!selected) return;
    if (this.activeFilter() !== 'all') {
      this.activeFilter.set('all');
    }
    if (typeof document !== 'undefined') {
      setTimeout(() => {
        const input = document.querySelector<HTMLInputElement>(
          `[data-param-key="${selected.parameterKey}"] input`,
        );
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input?.focus();
      }, 0);
    }
  }

  selectSample(sampleIndex: number): void {
    this.analysisState.saveSampleDraft(
      this.analysisState.selectedSampleIndex(),
      this.editableParams(),
      this.additionalParams(),
    );
    this.analysisState.applySampleToParameters(sampleIndex);
    this.syncFromState();
    this.toast.show(`Switched to Sample ${sampleIndex}.`, 'info');
  }

  clearField(key: string): void {
    this.edit(key, { value: null });
  }

  addAdditionalParameter(item: {
    originalLabel: string;
    value: string | null;
    unit: string | null;
  }): void {
    this.additionalParams.update((list) => [
      ...list,
      {
        id: `manual-extra-${Date.now()}-${list.length + 1}`,
        originalLabel: item.originalLabel,
        value: item.value,
        unit: item.unit,
        source: 'manual',
        excluded: false,
      },
    ]);
  }

  removeAdditionalParameter(id: string): void {
    this.additionalParams.update((list) => list.filter((item) => item.id !== id));
  }

  toggleExcludeAdditionalParameter(id: string): void {
    this.additionalParams.update((list) =>
      list.map((item) => (item.id === id ? { ...item, excluded: !item.excluded } : item)),
    );
  }

  zoomIn(): void {
    this.zoomScale.update((s) => Math.min(2.2, Number((s + 0.2).toFixed(1))));
  }

  zoomOut(): void {
    this.zoomScale.update((s) => Math.max(0.6, Number((s - 0.2).toFixed(1))));
  }

  rotatePreview(): void {
    this.rotationDeg.update((deg) => (deg + 90) % 360);
  }

  private readonly fieldsByKey = computed(
    () => new Map(this.analysisState.soilParameters().map((field) => [field.key, field])),
  );

  private original(param: SoilParameter): SoilParameter {
    const map = this.analysisState.originalReadings();
    const row = (param.readingId && map.get(param.readingId)) || map.get(param.key);
    if (row?.measurement) {
      return {
        ...param,
        measurement: { ...row.measurement },
        status: row.verificationStatus,
        warnings: [...(row.warnings ?? [])],
      };
    }
    if (row) {
      const value = row.value === null || row.value === undefined ? null : Number(row.value);
      return {
        ...param,
        measurement: {
          value: Number.isFinite(value) ? value : null,
          unit: row.unit ?? null,
          originalValue: Number.isFinite(value) ? value : null,
          originalUnit: row.originalUnit === undefined ? (row.unit ?? null) : row.originalUnit,
        },
        status: row.verificationStatus,
        warnings: [...(row.warnings ?? [])],
      };
    }
    return this.fieldsByKey().get(param.key) ?? param;
  }

  private edit(key: string, change: Partial<SoilParameter['measurement']>): void {
    this.editableParams.update((list) =>
      list.map((item) => {
        if (item.key !== key) return item;
        const next = { ...item, measurement: { ...item.measurement, ...change } };
        if (!this.hasChangedFromOriginal(next)) return this.original(item);
        return { ...next, status: next.measurement.value === null ? 'missing' : 'corrected' };
      }),
    );
  }

  onValueChange(key: string, rawValue: number | string | null): void {
    this.edit(key, { value: rawValue === null || rawValue === '' ? null : Number(rawValue) });
  }

  onUnitChange(key: string, unit: string | null): void {
    this.edit(key, { unit });
  }

  hasChangedFromOriginal(param: SoilParameter): boolean {
    const { value, unit } = param.measurement;
    const orig = this.original(param).measurement;
    return value !== orig.value || unit !== orig.unit;
  }

  restoreOriginal(key: string): void {
    this.editableParams.update((list) =>
      list.map((item) => (item.key === key ? this.original(item) : item)),
    );
  }

  getFieldValidationError(p: SoilParameter): string | null {
    const val = p.measurement.value;
    if (val === null) return null;
    if (Number.isNaN(val)) return 'Must be a valid number.';
    if (p.min !== undefined && val < p.min) return `Cannot be less than ${p.min}.`;
    if (p.max !== undefined && val > p.max) return `Cannot exceed ${p.max}.`;
    return null;
  }

  confirmAndContinue(): void {
    const params = this.editableParams();
    for (const p of params) {
      const err = this.getFieldValidationError(p);
      if (err) {
        this.validationError.set(`${p.label}: ${err}`);
        return;
      }
    }

    if (!params.some((p) => p.measurement.value !== null)) {
      this.validationError.set('Please enter at least one soil parameter before continuing.');
      return;
    }

    if (!this.confirmedCheckbox()) {
      this.validationError.set(
        'Please check the confirmation box: "I have reviewed the soil measurements and their units against my original report."',
      );
      return;
    }

    this.validationError.set(null);
    this.validating.set(true);

    const payload = this.soilReportService.toValidationPayload(params);
    this.soilReportService.validateReviewedParameters(payload).subscribe((res) => {
      this.validating.set(false);
      if (params !== this.editableParams()) return;
      if (!res.success) {
        if (res.error?.code === 'BACKEND_UNAVAILABLE') {
          // Proceed with local client-side verified parameters if backend is offline
          const verifiedLocal: SoilParameter[] = params.map((p) => ({
            ...p,
            status: p.measurement.value !== null ? 'verified' : 'missing',
          }));
          this.analysisState.updateVerifiedParameters(verifiedLocal, true);
          this.toast.show('Verified locally (backend validation endpoint unreachable).', 'warning');
          this.router.navigate(['/questionnaire']);
          return;
        }
        this.validationError.set(
          res.error?.message || 'Please review highlighted measurement errors.',
        );
        return;
      }

      if (
        !res.data ||
        res.data.parameters.length !== params.length ||
        res.data.parameters.some(
          (row, i) =>
            row.key !== params[i].key ||
            row.readingId !== params[i].readingId ||
            row.sampleId !== params[i].sampleId,
        )
      ) {
        this.validationError.set('The reviewed fields did not match this sample. Please retry.');
        return;
      }
      const verifiedParams: SoilParameter[] = params.map((p, i) => {
        const reviewed = res.data!.parameters[i];
        return {
          ...p,
          status:
            reviewed.verificationStatus === 'unverified' ? 'verified' : reviewed.verificationStatus,
          measurement: { ...p.measurement, unit: reviewed.unit },
          warnings: [...new Set([...(p.warnings ?? []), ...reviewed.warnings])],
        };
      });
      this.analysisState.updateVerifiedParameters(verifiedParams, true);
      this.toast.show('Soil parameters verified.', 'success');
      this.router.navigate(['/questionnaire']);
    });
  }

  isImageFile(file: File): boolean {
    return file.type.startsWith('image/') || /\.(jpg|jpeg|png)$/i.test(file.name);
  }
}
