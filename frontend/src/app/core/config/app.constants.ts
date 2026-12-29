import { FeatureItem, NavLink, WorkflowStep } from '../../models';

export const APP_CONSTANTS = {
  appName: 'SoilSync',
  appSubtitle: 'Smart Soil Care',
  tagline: 'AI-powered soil analysis and fertilizer recommendations for Indian farmers.',
  phase: 1,
} as const;

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Home', path: '/', exact: true },
  { label: 'Upload Report', path: '/upload' },
  { label: 'History', path: '/history' },
];

export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    stepNumber: 1,
    title: 'Upload Soil Report',
    description:
      'Upload a photo or PDF of your Soil Health Card or laboratory soil test report.',
  },
  {
    stepNumber: 2,
    title: 'Verify Parameters',
    description:
      'Review and confirm extracted pH, organic carbon, N, P, K, and micronutrient values.',
  },
  {
    stepNumber: 3,
    title: 'Answer Field Questions',
    description:
      'Share your planned crop, farm area, irrigation method, and regional growing conditions.',
  },
  {
    stepNumber: 4,
    title: 'Get Fertilizer Plan',
    description:
      'Receive practical, verified fertilizer quantities and application timing for your crop.',
  },
];

export const KEY_FEATURES: readonly FeatureItem[] = [
  {
    title: 'AI Report Extraction',
    description:
      'Reads diverse Indian soil testing formats and lets farmers verify every number before calculation.',
  },
  {
    title: 'Verified Nutrient Engine',
    description:
      'Combines machine learning insights with deterministic agricultural formulas to prevent over-fertilization.',
  },
  {
    title: 'Farmer-First Experience',
    description:
      'Clean mobile-friendly interface with clear guidance and saved analysis history for future seasons.',
  },
];
