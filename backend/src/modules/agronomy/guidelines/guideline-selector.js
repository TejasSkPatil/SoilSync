import { GUIDELINE_REGISTRY } from './guideline-registry.js';

export function selectApplicableGuideline(farmingContext, customRegistry = GUIDELINE_REGISTRY) {
  const crop = farmingContext?.crop?.type?.toLowerCase();
  const state = farmingContext?.farm?.location?.state?.toLowerCase();
  const season = farmingContext?.farm?.season?.toLowerCase();
  const irrigation = farmingContext?.irrigation?.method?.toLowerCase();

  if (!crop || !state) {
    return { guideline: null, reason: 'MISSING_CROP_OR_REGION', conflicts: [] };
  }

  const candidates = customRegistry.filter((g) => {
    if (g.crop.toLowerCase() !== crop) return false;
    if (g.state.toLowerCase() !== state) return false;
    if (
      season &&
      season !== 'unknown' &&
      Array.isArray(g.seasons) &&
      g.seasons.length > 0 &&
      !g.seasons.includes(season)
    ) {
      return false;
    }
    if (
      irrigation &&
      irrigation !== 'unknown' &&
      Array.isArray(g.irrigationMethods) &&
      g.irrigationMethods.length > 0 &&
      !g.irrigationMethods.includes(irrigation)
    ) {
      return false;
    }
    return true;
  });

  if (candidates.length === 0) {
    return { guideline: null, reason: 'GUIDELINE_NOT_FOUND', conflicts: [] };
  }

  // Prefer approved guidelines over pending_review/draft
  const approved = candidates.filter((g) => g.reviewStatus === 'approved');
  if (approved.length > 1) {
    return {
      guideline: null,
      reason: 'GUIDELINE_CONFLICT',
      conflicts: approved.map((g) => g.id),
    };
  }

  const selected = approved[0] ?? candidates[0];
  return {
    guideline: selected,
    reason: selected.reviewStatus === 'approved' ? 'APPROVED' : 'GUIDELINE_REVIEW_REQUIRED',
    conflicts: [],
  };
}
