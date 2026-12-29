import { FeatureItem, NavLink, WorkflowStep } from '../../models';

export const APP_CONSTANTS = {
  appName: 'SoilSync',
  appSubtitle: 'Smart Soil Intelligence',
  tagline: 'AI-powered soil analysis and fertilizer recommendations for Indian farmers.',
  phase: 3,
} as const;

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Home', path: '/', exact: true },
  { label: 'How It Works', path: '/#how-it-works' },
  { label: 'My Reports', path: '/history' },
  { label: 'About', path: '/about' },
  { label: 'Help', path: '/help' },
];

export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    stepNumber: 1,
    title: 'Upload Your Soil Report',
    description:
      'Upload a PDF or photo of your Soil Health Card or enter soil test values manually.',
  },
  {
    stepNumber: 2,
    title: 'Verify Soil Parameters',
    description:
      'Review and confirm pH, organic carbon, N, P, K, and micronutrient units.',
  },
  {
    stepNumber: 3,
    title: 'Answer Farming Questions',
    description:
      'Share your planned crop, farm area, irrigation method, and field conditions.',
  },
  {
    stepNumber: 4,
    title: 'Get Your Fertilizer Plan',
    description:
      'View soil health insights, fertilizer quantities, and stage-wise application schedules.',
  },
];

export const KEY_FEATURES: readonly (FeatureItem & { status: 'available' | 'planned'; icon: string })[] = [
  {
    title: 'AI Soil Report Reading',
    description: 'Upload PDF or image soil reports with client-side validation and preview.',
    status: 'planned',
    icon: 'file-text',
  },
  {
    title: 'Soil Health Analysis',
    description: 'Structured verification of primary nutrients, soil properties, and micronutrients.',
    status: 'available',
    icon: 'flask',
  },
  {
    title: 'Personalized Fertilizer Recommendations',
    description: 'Crop-specific nutrient calculation layout tailored to your farm area and season.',
    status: 'planned',
    icon: 'sprout',
  },
  {
    title: 'Custom Machine Learning',
    description: 'Scikit-learn microservice connected for future trained agronomic predictions.',
    status: 'planned',
    icon: 'cpu',
  },
  {
    title: 'Stage-Wise Application Schedule',
    description: 'Clear basal and top-dressing timeline across crop growth stages.',
    status: 'available',
    icon: 'calendar',
  },
  {
    title: 'Downloadable Reports',
    description: 'Print-ready report view with server-generated PDF downloads scheduled for Phase 8.',
    status: 'available',
    icon: 'download',
  },
];
