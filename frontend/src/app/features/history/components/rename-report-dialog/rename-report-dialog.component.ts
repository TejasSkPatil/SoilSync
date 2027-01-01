import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { Component, EventEmitter, HostListener, Input, OnChanges, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-rename-report-dialog',
  standalone: true,
  imports: [LocalizePipe, FormsModule],
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-report-title"
      >
        <div class="w-full max-w-md rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-xl">
          <h2 id="rename-report-title" class="font-display text-lg font-bold text-[#17251B]">
            {{ 'Rename Report' | localize }}
          </h2>
          <p class="mt-1 text-xs text-[#64748B]">
            {{ 'Only the report title is updated. Historical measurements and calculations remain immutable.' | localize }}
          </p>

          <input
            type="text"
            maxlength="120"
            [ngModel]="titleInput()"
            (ngModelChange)="titleInput.set($event)"
            aria-label="{{ 'New report title' | localize }}"
            class="mt-4 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] px-3.5 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
          />

          <div class="mt-5 flex justify-end gap-2.5">
            <button
              type="button"
              (click)="cancelled.emit()"
              class="min-h-[44px] rounded-xl border border-[#E2E8E0] bg-white px-4 py-2 text-sm font-semibold text-[#17251B] hover:bg-gray-50"
            >
              {{ 'Cancel' | localize }}
            </button>
            <button
              type="button"
              [disabled]="!titleInput().trim()"
              (click)="saveTitle()"
              class="min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              {{ 'Save' | localize }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class RenameReportDialogComponent implements OnChanges {
  @Input() open = false;
  @Input() currentTitle = '';

  @Output() saved = new EventEmitter<string>();
  @Output() cancelled = new EventEmitter<void>();

  readonly titleInput = signal<string>('');

  ngOnChanges(): void {
    if (this.open) {
      this.titleInput.set(this.currentTitle || '');
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open) {
      this.cancelled.emit();
    }
  }

  saveTitle(): void {
    const trimmed = this.titleInput().trim();
    if (!trimmed) return;
    this.saved.emit(trimmed);
  }
}
