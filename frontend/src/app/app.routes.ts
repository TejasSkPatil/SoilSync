import { Routes } from '@angular/router';
import { questionnaireGuard, resultsGuard, verifyGuard } from './core';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.component').then((m) => m.HomeComponent),
    title: 'SoilSync — Home',
  },
  {
    path: 'upload',
    loadComponent: () =>
      import('./pages/upload-report/upload-report.component').then(
        (m) => m.UploadReportComponent
      ),
    title: 'SoilSync — Upload Soil Report',
  },
  {
    path: 'manual-entry',
    loadComponent: () =>
      import('./pages/manual-entry/manual-entry.component').then(
        (m) => m.ManualEntryComponent
      ),
    title: 'SoilSync — Manual Soil Entry',
  },
  {
    path: 'verify',
    canActivate: [verifyGuard],
    loadComponent: () =>
      import('./pages/verify-report/verify-report.component').then(
        (m) => m.VerifyReportComponent
      ),
    title: 'SoilSync — Verify Soil Parameters',
  },
  {
    path: 'questionnaire',
    canActivate: [questionnaireGuard],
    loadChildren: () =>
      import('./features/questionnaire/questionnaire.routes').then(
        (m) => m.QUESTIONNAIRE_ROUTES
      ),
  },
  {
    path: 'results',
    canActivate: [resultsGuard],
    loadComponent: () =>
      import('./pages/results/results.component').then((m) => m.ResultsComponent),
    title: 'SoilSync — Analysis Results',
  },
  {
    path: 'history',
    loadComponent: () =>
      import('./pages/history/history.component').then((m) => m.HistoryComponent),
    title: 'SoilSync — My Reports',
  },
  {
    path: 'history/compare',
    loadComponent: () =>
      import('./features/history/pages/report-comparison/report-comparison.component').then(
        (m) => m.ReportComparisonComponent
      ),
    title: 'SoilSync — Compare Reports',
  },
  {
    path: 'history/:id',
    loadComponent: () =>
      import('./pages/report-detail/report-detail.component').then(
        (m) => m.ReportDetailComponent
      ),
    title: 'SoilSync — Report Details',
  },
  {
    path: 'about',
    loadComponent: () =>
      import('./pages/about/about.component').then((m) => m.AboutComponent),
    title: 'SoilSync — About',
  },
  {
    path: 'help',
    loadComponent: () =>
      import('./pages/help/help.component').then((m) => m.HelpComponent),
    title: 'SoilSync — Help & FAQ',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/not-found/not-found.component').then(
        (m) => m.NotFoundComponent
      ),
    title: 'SoilSync — Page Not Found',
  },
];
