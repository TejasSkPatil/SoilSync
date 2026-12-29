import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { UploadReportComponent } from './pages/upload-report/upload-report.component';
import { VerifyReportComponent } from './pages/verify-report/verify-report.component';
import { QuestionnaireComponent } from './pages/questionnaire/questionnaire.component';
import { ResultsComponent } from './pages/results/results.component';
import { HistoryComponent } from './pages/history/history.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'SoilSync — Home' },
  { path: 'upload', component: UploadReportComponent, title: 'SoilSync — Upload Report' },
  { path: 'verify', component: VerifyReportComponent, title: 'SoilSync — Verify Report' },
  { path: 'questionnaire', component: QuestionnaireComponent, title: 'SoilSync — Questionnaire' },
  { path: 'results', component: ResultsComponent, title: 'SoilSync — Results' },
  { path: 'history', component: HistoryComponent, title: 'SoilSync — History' },
  { path: '**', component: NotFoundComponent, title: 'SoilSync — Page Not Found' },
];
