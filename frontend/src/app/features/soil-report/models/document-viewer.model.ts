import { BoundingBox } from '../../../models';

export type HighlightVisualState =
  | 'extracted'
  | 'active'
  | 'needs_review'
  | 'invalid'
  | 'corrected';

export interface HighlightRegion {
  id: string;
  evidenceId: string;
  readingId: string;
  sampleId?: string;
  parameterKey: string;
  parameterLabel: string;
  role: 'name' | 'value' | 'unit' | 'sample' | 'basis' | 'qualifier';
  pageNumber: number;
  boundingBox: BoundingBox;
  rotation: number;
  state: HighlightVisualState;
  originalText?: string | null;
  ocrConfidence?: number | null;
  ariaLabel: string;
}

export type SelectionOrigin = 'field' | 'document' | 'issue_nav' | 'sample_switch' | null;

export interface EvidenceSelectionState {
  sampleId: string | null;
  readingId: string | null;
  evidenceId: string | null;
  pageNumber: number;
  origin: SelectionOrigin;
}
