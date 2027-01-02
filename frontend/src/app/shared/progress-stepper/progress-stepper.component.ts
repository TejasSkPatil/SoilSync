import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input } from '@angular/core';

@Component({
  imports: [LocalizePipe],
  selector: 'app-progress-stepper',
  standalone: true,
  template: `
    <nav aria-label="{{ 'Analysis progress' | localize }}" class="mb-8">
      <ol class="grid grid-cols-4 gap-2 sm:gap-4">
        @for (step of steps; track step.step) {
          <li class="flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left sm:gap-2.5">
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors"
              [class]="
                step.step < currentStep()
                  ? 'bg-[#22C55E] text-white'
                  : step.step === currentStep()
                    ? 'bg-[#166534] text-white ring-4 ring-[#DCFCE7]'
                    : 'bg-white text-[#64748B] border border-[#E2E8E0]'
              "
            >
              @if (step.step < currentStep()) {
                &#10003;
              } @else {
                {{ step.step }}
              }
            </span>
            <span
              class="mt-1.5 text-xs font-medium sm:mt-0 sm:text-sm"
              [class]="
                step.step <= currentStep() ? 'text-[#17251B] font-semibold' : 'text-[#64748B]'
              "
            >
              {{ step.label | localize }}
            </span>
          </li>
        }
      </ol>
    </nav>
  `,
})
export class ProgressStepperComponent {
  readonly currentStep = input.required<1 | 2 | 3 | 4>();

  readonly steps = [
    { step: 1, label: 'Soil Report' },
    { step: 2, label: 'Verification' },
    { step: 3, label: 'Farm Details' },
    { step: 4, label: 'Results' },
  ] as const;
}
