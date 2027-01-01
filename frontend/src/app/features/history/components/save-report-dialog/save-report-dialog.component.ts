import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, EventEmitter, HostListener, Input, OnChanges, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-save-report-dialog',
  standalone: true,
  imports: [LocalizePipe, FormsModule],
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-report-title"
      >
        <div class="w-full max-w-lg rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-xl">
          <h2 id="save-report-title" class="font-display text-xl font-bold text-[#17251B]">
            {{ 'Save Soil Analysis Report' | localize }}
          </h2>
          <p class="mt-1 text-xs text-[#64748B]">
            {{ 'Save an immutable snapshot of this recommendation to your SoilSync history.' | localize }}
          </p>

          <div class="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-[#92400E]">
            {{ 'Your saved reports are linked to this browser. Clearing your browser cookies or changing devices may prevent you from accessing them. Download a PDF to keep a personal copy.' | localize }}
          </div>

          <div class="mt-4">
            <label for="report-title-input" class="block text-xs font-semibold text-[#17251B]">
              {{ 'Report Title' | localize }}
            </label>
            <input
              id="report-title-input"
              type="text"
              maxlength="120"
              [ngModel]="titleInput()"
              (ngModelChange)="titleInput.set($event)"
              placeholder="{{ 'e.g., Maize Soil Analysis — Kharif' | localize }}"
              class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
            />
          </div>

          <label class="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-[#17251B]">
            <input
              type="checkbox"
              [ngModel]="consentChecked()"
              (ngModelChange)="consentChecked.set($event)"
              class="mt-0.5 h-4 w-4 rounded border-[#E2E8E0] text-[#166534]"
            />
            <span>
              {{ 'I consent to saving this soil analysis snapshot in SoilSync and understand it is linked to this browser session.' | localize }}
            </span>
          </label>

          @if (errorMessage) {
            <div class="mt-4 rounded-xl border border-[#DC2626]/30 bg-red-50 p-3 text-xs text-[#DC2626]">
              {{ errorMessage | localize }}
            </div>
          }

          <div class="mt-6 flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              (click)="cancelled.emit()"
              [disabled]="saving"
              class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50 disabled:opacity-50"
            >
              {{ 'Cancel' | localize }}
            </button>
            <button
              type="button"
              (click)="submitSave()"
              [disabled]="saving || !consentChecked() || !titleInput().trim()"
              class="min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ (saving ? 'Saving...' : errorMessage ? 'Retry Save' : 'Save Report') | localize }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class SaveReportDialogComponent implements OnChanges {
  @Input() open = false;
  @Input() defaultTitle = 'Soil Analysis Report';
  @Input() saving = false;
  @Input() errorMessage: string | null = null;

  @Output() confirmed = new EventEmitter<{ title: string; saveConsent: true }>();
  @Output() cancelled = new EventEmitter<void>();

  readonly titleInput = signal<string>('');
  readonly consentChecked = signal<boolean>(false);

  ngOnChanges(): void {
    if (this.open && !this.titleInput()) {
      this.titleInput.set(this.defaultTitle);
    }
    if (!this.open) {
      this.consentChecked.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open && !this.saving) {
      this.cancelled.emit();
    }
  }

  submitSave(): void {
    const trimmed = this.titleInput().trim();
    if (!trimmed || !this.consentChecked()) return;
    this.confirmed.emit({ title: trimmed, saveConsent: true });
  }
}
