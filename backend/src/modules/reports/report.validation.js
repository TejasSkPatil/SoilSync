import { z } from 'zod';
import { envConfig } from '../../config/index.js';
import {
  MAX_COMPARISON_REPORTS,
  MAX_REPORT_TITLE_LENGTH,
  REPORT_SORT_OPTIONS,
  REPORT_STATUSES,
} from './report.constants.js';

export const createReportSchema = z.object({
  analysisId: z
    .string()
    .trim()
    .min(6, 'analysisId is required')
    .max(64, 'Invalid analysisId'),
  title: z
    .string()
    .trim()
    .min(1, 'Report title is required')
    .max(MAX_REPORT_TITLE_LENGTH, `Report title cannot exceed ${MAX_REPORT_TITLE_LENGTH} characters`),
  saveConsent: z.literal(true, {
    errorMap: () => ({ message: 'Explicit save consent is required to store this report.' }),
  }),
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
});

export const updateReportMetadataSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Report title cannot be empty')
      .max(MAX_REPORT_TITLE_LENGTH)
      .optional(),
    favorite: z.boolean().optional(),
  })
  .strict()
  .refine((val) => val.title !== undefined || val.favorite !== undefined, {
    message: 'At least one updatable field (title or favorite) must be provided.',
  });

export const listReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(envConfig.reportMaxPageSize)
    .default(envConfig.reportPageSize),
  search: z.string().trim().max(100).optional().default(''),
  crop: z.string().trim().max(60).optional().default(''),
  status: z.enum(['all', ...REPORT_STATUSES]).optional().default('all'),
  favorite: z.enum(['all', 'true', 'false']).optional().default('all'),
  dateFrom: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  dateTo: z.string().datetime({ offset: true }).optional().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  sort: z.enum(Object.keys(REPORT_SORT_OPTIONS)).optional().default('newest'),
});

export const compareReportsSchema = z.object({
  reportIds: z
    .array(z.string().trim().min(6).max(32))
    .length(MAX_COMPARISON_REPORTS, `Exactly ${MAX_COMPARISON_REPORTS} reports must be selected for comparison.`)
    .refine((ids) => ids[0] !== ids[1], {
      message: 'Please select two distinct reports to compare.',
    }),
});

export const analysisPdfSchema = z.object({
  analysisId: z.string().trim().min(6).max(64),
});
