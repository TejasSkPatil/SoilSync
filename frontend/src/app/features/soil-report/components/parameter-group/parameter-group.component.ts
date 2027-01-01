import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, input, output } from '@angular/core';
import { SoilParameter } from '../../../../models';
import { SoilParameterFieldComponent } from '../../../../shared';

@Component({
  selector: 'app-parameter-group',
  standalone: true,
  imports: [LocalizePipe, SoilParameterFieldComponent],
  template: `
    @if (parameters().length > 0) {
      <section class="mt-6">
        <div class="mb-3 flex items-center justify-between border-b border-[#E2E8E0] pb-1.5">
          <h2 class="font-display text-sm font-bold uppercase tracking-wide text-[#17251B]">
            {{ title() | localize }}
          </h2>
          <span class="text-xs font-medium text-[#64748B]">{{ parameters().length }}</span>
        </div>

        <div class="space-y-3">
          @for (param of parameters(); track param.key) {
            <app-soil-parameter-field
              [parameter]="param"
              [showRestore]="changedKeys().has(param.key)"
              [isActive]="activeReadingId() === (param.readingId || param.key)"
              [hasSourceEvidence]="evidenceReadingIds().has(param.readingId || param.key)"
              [validationError]="errorsByKey().get(param.key) ?? null"
              (valueChanged)="valueChanged.emit({ key: param.key, value: $event })"
              (unitChanged)="unitChanged.emit({ key: param.key, unit: $event })"
              (restoreRequested)="restoreRequested.emit(param.key)"
              (clearRequested)="clearRequested.emit(param.key)"
              (viewSourceRequested)="viewSourceRequested.emit(param.readingId || param.key)"
              (fieldFocused)="fieldFocused.emit(param.readingId || param.key)"
            />
          }
        </div>
      </section>
    }
  `,
})
export class ParameterGroupComponent {
  readonly title = input.required<string>();
  readonly parameters = input.required<SoilParameter[]>();
  readonly changedKeys = input<ReadonlySet<string>>(new Set());
  readonly errorsByKey = input<ReadonlyMap<string, string | null>>(new Map());
  readonly activeReadingId = input<string | null>(null);
  readonly evidenceReadingIds = input<ReadonlySet<string>>(new Set());

  readonly valueChanged = output<{ key: string; value: number | string | null }>();
  readonly unitChanged = output<{ key: string; unit: string }>();
  readonly restoreRequested = output<string>();
  readonly clearRequested = output<string>();
  readonly viewSourceRequested = output<string>();
  readonly fieldFocused = output<string>();
}
