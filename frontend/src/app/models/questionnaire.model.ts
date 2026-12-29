export type QuestionType =
  | 'crop_cards'
  | 'single_choice'
  | 'multiple_choice'
  | 'numeric_unit'
  | 'location'
  | 'searchable_select'
  | 'yes_no_details';

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
}

export interface QuestionnaireQuestion {
  id: string;
  stepNumber: number;
  title: string;
  explanation: string;
  icon: string;
  type: QuestionType;
  required: boolean;
  options?: readonly QuestionOption[];
  units?: readonly string[];
  allowNotSure?: boolean;
  dependsOn?: {
    questionId: string;
    expectedValue: string;
  };
}

export type QuestionnaireAnswerValue =
  | string
  | number
  | string[]
  | Record<string, unknown>
  | null;

export interface QuestionnaireAnswer {
  questionId: string;
  value: QuestionnaireAnswerValue;
}
