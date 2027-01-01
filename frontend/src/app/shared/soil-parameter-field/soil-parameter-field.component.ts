import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ParameterVerificationStatus, SoilParameter } from '../../models';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-soil-parameter-field',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div
      class="rounded-xl border p-4 transition-colors"
      [class]="containerClasses()"
      [attr.data-param-key]="parameter().key"
      [attr.data-reading-id]="parameter().readingId || parameter().key"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <label [for]="'param-' + parameter().key" class="text-sm font-semibold text-[#17251B]">
              {{ parameter().label }}
              @if (parameter().symbol && parameter().symbol !== parameter().label) {
                <span class="ml-1 text-xs font-normal text-[#64748B]">({{ parameter().symbol }})</span>
              }
            </label>
            <span
              class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              [class]="statusBadgeClasses(parameter().status)"
            >
              <app-icon [name]="statusIcon(parameter().status)" sizeClass="h-3 w-3" />
              {{ statusLabel(parameter().status) }}
            </span>
            @if (parameter().sourcePage) {
              <span class="text-[11px] text-[#64748B]">
                Page {{ parameter().sourcePage }}
              </span>
            }
            @if (parameter().laboratoryStatus) {
              <span class="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-[#17251B]">
                Lab: {{ parameter().laboratoryStatus }}
              </span>
            }
          </div>

          @if (parameter().originalLabel && parameter().originalLabel !== parameter().label) {
            <p class="mt-0.5 text-[11px] text-[#64748B]">
              Report label: "{{ parameter().originalLabel }}"
            </p>
          }

          <p class="mt-0.5 text-xs text-[#64748B]">{{ parameter().helperText }}</p>

          @if (parameter().qualifier || parameter().basis || parameter().fraction) {
            <p class="text-xs text-slate-600">
              @if (parameter().qualifier) { Qualifier: {{ parameter().qualifier }} }
              @if (parameter().basis) { Basis: {{ parameter().basis }} }
              @if (parameter().fraction && parameter().fraction !== parameter().basis) { ({{ parameter().fraction }}) }
            </p>
          }
          @if (parameter().warnings?.length) {
            @for (warn of parameter().warnings; track warn) {
              <p class="mt-1 flex items-center gap-1 text-xs font-medium text-[#92400E]">
                <app-icon name="alert-triangle" sizeClass="h-3.5 w-3.5 shrink-0" />
                <span>{{ warn }}</span>
              </p>
            }
          }

          @if (validationError()) {
            <p class="mt-1 text-xs font-medium text-[#DC2626]">{{ validationError() }}</p>
          }
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <input
            [id]="'param-' + parameter().key"
            type="number"
            step="any"
            [ngModel]="parameter().measurement.value"
            (ngModelChange)="valueChanged.emit($event)"
            (focus)="fieldFocused.emit()"
            [placeholder]="placeholder()"
            class="min-h-[44px] w-28 rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
          />

          <select
            [ngModel]="parameter().measurement.unit"
            (ngModelChange)="unitChanged.emit($event)"
            [attr.aria-label]="parameter().label + ' unit'"
            class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium text-[#17251B] focus:border-[#166534] focus:outline-none"
          >
            @if (parameter().measurement.unit === null) {
              <option [ngValue]="null" disabled>{{ parameter().key === 'ph' ? 'Unitless' : 'Select unit' }}</option>
            }
            @for (u of parameter().allowedUnits; track u) {
              <option [value]="u">{{ u }}</option>
            }
          </select>

          @if (hasSourceEvidence()) {
            <button
              type="button"
              (click)="viewSourceRequested.emit()"
              class="min-h-[44px] rounded-xl border border-[#166534]/30 bg-[#F0FDF4] px-2.5 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7]"
              [attr.aria-label]="'View source for ' + parameter().label"
              title="Highlight original value in document"
            >
              View Source
            </button>
          }

          @if (parameter().measurement.value !== null) {
            <button
              type="button"
              (click)="clearRequested.emit()"
              class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium text-[#64748B] hover:bg-gray-50"
              title="Clear measurement value"
            >
              Clear
            </button>
          }

          @if (showRestore()) {
            <button
              type="button"
              (click)="restoreRequested.emit()"
              class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 text-xs font-medium text-[#64748B] hover:bg-gray-50"
              title="Restore original extracted value"
            >
              Restore
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class SoilParameterFieldComponent {
  readonly parameter = input.required<SoilParameter>();
  readonly placeholder = input('Missing');
  readonly validationError = input<string | null>(null);
  readonly showRestore = input(false);
  readonly isActive = input(false);
  readonly hasSourceEvidence = input(false);

  readonly valueChanged = output<number | string | null>();
  readonly unitChanged = output<string>();
  readonly restoreRequested = output<void>();
  readonly clearRequested = output<void>();
  readonly viewSourceRequested = output<void>();
  readonly fieldFocused = output<void>();

  containerClasses(): string {
    const status = this.parameter().status;
    if (this.validationError() || status === 'invalid') {
      return 'border-[#DC2626]/50 bg-red-50/40';
    }
    if (this.isActive()) {
      return 'border-[#166534] ring-2 ring-[#166534]/20 bg-[#F0FDF4]/60';
    }
    if (status === 'needs_review' || status === 'ambiguous' || status === 'unreadable') {
      return 'border-[#D97706]/50 bg-amber-50/40';
    }
    if (status === 'missing') {
      return 'border-[#E2E8E0] bg-[#F8FAF5]/80';
    }
    return 'border-[#E2E8E0] bg-white';
  }

  statusIcon(status: ParameterVerificationStatus): string {
    switch (status) {
      case 'verified':
      case 'corrected':
        return 'check-circle';
      case 'needs_review':
      case 'ambiguous':
      case 'unreadable':
      case 'invalid':
        return 'alert-triangle';
      default:
        return 'info';
    }
  }

  statusLabel(status: ParameterVerificationStatus): string {
    switch (status) {
      case 'entered_manually':
        return 'Entered Manually';
      case 'extracted':
      case 'unverified':
        return 'Extracted';
      case 'needs_review':
        return 'Needs Review';
      case 'ambiguous':
        return 'Ambiguous';
      case 'unreadable':
        return 'Unreadable';
      case 'invalid':
        return 'Invalid';
      case 'corrected':
        return 'Corrected';
      case 'verified':
        return 'Verified';
      default:
        return 'Missing';
    }
  }

  statusBadgeClasses(status: ParameterVerificationStatus): string {
    switch (status) {
      case 'verified':
      case 'corrected':
      case 'entered_manually':
        return 'bg-[#DCFCE7] text-[#166534]';
      case 'extracted':
      case 'unverified':
        return 'bg-blue-100 text-[#2563EB]';
      case 'needs_review':
      case 'ambiguous':
      case 'unreadable':
        return 'bg-amber-100 text-[#92400E]';
      case 'invalid':
        return 'bg-red-100 text-[#DC2626]';
      default:
        return 'bg-gray-100 text-[#64748B]';
    }
  }
}
