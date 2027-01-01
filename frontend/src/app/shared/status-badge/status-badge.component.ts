import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, input } from '@angular/core';

@Component({
  imports: [LocalizePipe],
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
      [class]="badgeClasses()"
    >
      <span class="h-2 w-2 rounded-full" [class]="dotClasses()"></span>
      {{ label() | localize }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly state = input<'ok' | 'warn' | 'error' | 'neutral'>('neutral');

  badgeClasses(): string {
    switch (this.state()) {
      case 'ok':
        return 'bg-[#DCFCE7] text-[#166534] border border-[#22C55E]/30';
      case 'warn':
        return 'bg-amber-50 text-[#92400E] border border-amber-200';
      case 'error':
        return 'bg-red-50 text-red-700 border border-red-200';
      default:
        return 'bg-gray-100 text-[#1F2937] border border-gray-200';
    }
  }

  dotClasses(): string {
    switch (this.state()) {
      case 'ok':
        return 'bg-[#22C55E]';
      case 'warn':
        return 'bg-amber-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-400';
    }
  }
}
