import { Component, input, output } from '@angular/core';
import { ExtractedSample } from '../../../../models';

@Component({
  selector: 'app-sample-selector',
  standalone: true,
  template: `
    @if (samples().length > 1) {
      <div class="mt-5 rounded-xl border border-[#D97706]/30 bg-amber-50/70 p-4">
        <p class="text-xs font-bold uppercase tracking-wide text-[#92400E]">
          Multiple Soil Samples Detected ({{ samples().length }})
        </p>
        <p class="mt-0.5 text-xs text-[#17251B]">
          Your report contains multiple soil samples. Unsaved edits are preserved per sample while you switch:
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          @for (sample of samples(); track sample.sampleId || sample.sampleIndex) {
            <button
              type="button"
              (click)="sampleSelected.emit(sample.sampleIndex)"
              class="min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors"
              [class]="
                selectedSampleIndex() === sample.sampleIndex
                  ? 'border-[#166534] bg-[#166534] text-white'
                  : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]'
              "
            >
              {{ sample.sampleLabel || ('Sample ' + sample.sampleIndex) }}
            </button>
          }
        </div>
      </div>
    }
  `,
})
export class SampleSelectorComponent {
  readonly samples = input.required<ExtractedSample[]>();
  readonly selectedSampleIndex = input.required<number>();
  readonly sampleSelected = output<number>();
}
