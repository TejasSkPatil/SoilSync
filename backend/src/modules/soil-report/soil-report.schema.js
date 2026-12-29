import { z } from 'zod';

export const geminiRawParameterSchema = z.object({
  key: z.string().nullable().optional(),
  originalLabel: z.string().min(1),
  rawValue: z.string().nullable().optional(),
  numericValue: z.number().nullable().optional(),
  originalUnit: z.string().nullable().optional(),
  basis: z.string().nullable().optional(),
  measurementType: z.string().nullable().optional(),
  qualifier: z.string().nullable().optional(),
  laboratoryStatus: z.string().nullable().optional(),
  sourcePage: z.number().int().positive().nullable().optional(),
  unreadableOrAmbiguous: z.boolean().nullable().optional(),
});

export const geminiRawSampleSchema = z.object({
  sampleIndex: z.number().int().positive().default(1),
  sampleLabel: z.string().nullable().optional(),
  parameters: z.array(geminiRawParameterSchema),
});

export const geminiRawExtractionSchema = z.object({
  documentType: z.string().min(1),
  language: z.string().nullable().optional(),
  reportMetadata: z
    .object({
      sampleDate: z.string().nullable().optional(),
      reportDate: z.string().nullable().optional(),
      laboratoryName: z.string().nullable().optional(),
      testingMethod: z.string().nullable().optional(),
      samplingDepth: z.string().nullable().optional(),
      cropMentioned: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  samples: z.array(geminiRawSampleSchema),
});
