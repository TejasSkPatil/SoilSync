export interface NavLink {
  label: string;
  path: string;
  exact?: boolean;
}

export interface WorkflowStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface FeatureItem {
  title: string;
  description: string;
}
