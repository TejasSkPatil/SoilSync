export const EXTRACTION_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  EXTRACTED: 'extracted',
  PARTIAL: 'partial',
  NEEDS_REVIEW: 'needs_review',
  UNSUPPORTED: 'unsupported',
  FAILED: 'failed',
};

export const VERIFICATION_STATUS = {
  EXTRACTED: 'extracted',
  NEEDS_REVIEW: 'needs_review',
  UNVERIFIED: 'unverified',
  MISSING: 'missing',
  UNREADABLE: 'unreadable',
  AMBIGUOUS: 'ambiguous',
  INVALID: 'invalid',
  CORRECTED: 'corrected',
  VERIFIED: 'verified',
};

export const ALLOWED_UPLOAD_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_IMAGE_WIDTH = 10000;
export const MAX_IMAGE_HEIGHT = 10000;

export * from './registry/soil-parameter.registry.js';
export * from '../../shared/units/normalize-unit.js';
