import { Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../shared';

@Component({
  selector: 'app-results',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  template: `
    <app-feature-placeholder
      title="Fertilizer Recommendations"
      description="Detailed fertilizer dosage, application schedule, and soil health insights will appear here in Phase 2."
    />
  `,
})
export class ResultsComponent {}
