import { Routes } from '@angular/router';
import {
  authGuard,
  guestGuard,
  questionnaireGuard,
  resultsGuard,
  verifyGuard,
} from './core';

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
    path: 're4sult', redirectTo: 'results', pathMatch: 'full',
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
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
    title: 'SoilSync — Sign In',
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/register/register.component').then((m) => m.RegisterComponent),
    title: 'SoilSync — Create Account',
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
    title: 'SoilSync — Forgot Password',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/pages/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
    title: 'SoilSync — Reset Password',
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/pages/verify-email/verify-email.component').then(
        (m) => m.VerifyEmailComponent
      ),
    title: 'SoilSync — Verify Email',
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/pages/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent
      ),
    title: 'SoilSync — Farmer Dashboard',
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/pages/profile/profile.component').then(
        (m) => m.ProfileComponent
      ),
    title: 'SoilSync — Farmer Profile',
  },
  {
    path: 'profile/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/pages/profile/profile.component').then(
        (m) => m.ProfileComponent
      ),
    title: 'SoilSync — Edit Profile',
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/pages/settings/settings.component').then(
        (m) => m.SettingsComponent
      ),
    title: 'SoilSync — Account Settings',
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
