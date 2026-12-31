import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { ToastService } from '../../services/toast.service';

export const verifyGuard: CanActivateFn = () => {
  const state = inject(AnalysisStateService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (state.hasSoilInput()) {
    return true;
  }

  toast.show('Please upload a soil report or enter soil values first.', 'warning');
  return router.createUrlTree(['/upload']);
};

export const questionnaireGuard: CanActivateFn = () => {
  const state = inject(AnalysisStateService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (!state.hasSoilInput()) {
    toast.show('Please upload a soil report or enter soil values first.', 'warning');
    return router.createUrlTree(['/upload']);
  }

  if (!state.hasVerifiedSoil()) {
    toast.show('Please verify your soil parameters before answering farming questions.', 'warning');
    return router.createUrlTree(['/verify']);
  }

  return true;
};

export const resultsGuard: CanActivateFn = () => {
  const state = inject(AnalysisStateService);
  const router = inject(Router);
  const toast = inject(ToastService);

  if (state.pendingField() || state.analysisResult() !== null || state.unifiedRecommendation() !== null) {
    return true;
  }

  if (!state.hasSoilInput()) {
    toast.show('Start by uploading a soil report or viewing a sample analysis.', 'warning');
    return router.createUrlTree(['/upload']);
  }

  if (!state.hasVerifiedSoil()) {
    toast.show('Please verify your soil parameters first.', 'warning');
    return router.createUrlTree(['/verify']);
  }

  toast.show('Complete the farming questionnaire and review step to view results.', 'warning');
  return router.createUrlTree(['/questionnaire']);
};
