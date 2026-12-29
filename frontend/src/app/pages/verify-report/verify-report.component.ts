import { Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../shared';

@Component({
  selector: 'app-verify-report',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  template: `
    <app-feature-placeholder
      title="Verify Soil Parameters"
      description="Review and confirm extracted pH, Organic Carbon, Nitrogen, Phosphorus, Potassium, and micronutrient readings here in Phase 2."
    />
  `,
})
export class VerifyReportComponent {}
