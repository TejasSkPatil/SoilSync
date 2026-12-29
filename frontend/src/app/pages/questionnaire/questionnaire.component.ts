import { Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../shared';

@Component({
  selector: 'app-questionnaire',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  template: `
    <app-feature-placeholder
      title="Farmer Questionnaire"
      description="Personalized crop, irrigation, and field condition questions will be available here in Phase 2."
    />
  `,
})
export class QuestionnaireComponent {}
