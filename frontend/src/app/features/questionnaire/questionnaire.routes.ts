import { Routes } from '@angular/router';
import { QuestionnairePageComponent } from './pages/questionnaire/questionnaire.component';
import { QuestionnaireReviewPageComponent } from './pages/questionnaire-review/questionnaire-review.component';

export const QUESTIONNAIRE_ROUTES: Routes = [
  {
    path: '',
    component: QuestionnairePageComponent,
    title: 'SoilSync — Farming Questionnaire',
  },
  {
    path: 'review',
    component: QuestionnaireReviewPageComponent,
    title: 'SoilSync — Review Farm Details',
  },
];
