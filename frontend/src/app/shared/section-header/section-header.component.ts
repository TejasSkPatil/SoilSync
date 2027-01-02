import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input } from '@angular/core';

@Component({
  imports: [LocalizePipe],
  selector: 'app-section-header',
  standalone: true,
  template: `
    <div [class]="align() === 'center' ? 'text-center' : 'text-left'">
      @if (eyebrow()) {
        <p class="text-xs font-semibold uppercase tracking-wider text-[#92400E]">
          {{ eyebrow() | localize }}
        </p>
      }
      <h2 class="mt-2 font-display text-2xl font-bold text-[#1F2937] sm:text-3xl">
        {{ title() | localize }}
      </h2>
      @if (subtitle()) {
        <p
          class="mt-2 text-sm text-[#1F2937]/75 sm:text-base"
          [class.mx-auto]="align() === 'center'"
          [class.max-w-2xl]="align() === 'center'"
        >
          {{ subtitle() | localize }}
        </p>
      }
    </div>
  `,
})
export class SectionHeaderComponent {
  readonly eyebrow = input<string>('');
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly align = input<'center' | 'left'>('center');
}
