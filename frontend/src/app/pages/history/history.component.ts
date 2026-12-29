import { Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../shared';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  template: `
    <app-feature-placeholder
      title="Analysis History"
      description="Your past soil analysis reports and fertilizer recommendations will be listed here in Phase 2."
    />
  `,
})
export class HistoryComponent {}
