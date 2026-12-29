import { Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../shared';

@Component({
  selector: 'app-upload-report',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  template: `
    <app-feature-placeholder
      title="Upload Soil Report"
      description="Soil report upload and AI-assisted parameter extraction will be enabled in Phase 2. You will be able to upload PDF or image files of your Soil Health Card here."
    />
  `,
})
export class UploadReportComponent {}
