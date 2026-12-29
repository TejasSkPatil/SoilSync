import { z } from 'zod';

export const agronomyContextSchema = z.object({
  farmingContext: z.object({
    schemaVersion: z.string().optional().default('1.0'),
    crop: z.object({
      type: z.string().nullable().optional(),
      stage: z.string().nullable().optional(),
    }),
    farm: z.object({
      area: z.object({
        value: z.number().nullable().optional(),
        unit: z.string().nullable().optional(),
      }),
      location: z.object({
        state: z.string().nullable().optional(),
        district: z.string().nullable().optional(),
      }),
      season: z.string().nullable().optional(),
    }),
    irrigation: z
      .object({
        method: z.string().nullable().optional(),
      })
      .optional(),
    soil: z
      .object({
        selectedSampleIndex: z.number().optional(),
        verifiedParameters: z.array(z.any()).optional().default([]),
      })
      .optional(),
    history: z
      .object({
        fertilizerApplications: z.array(z.any()).optional().default([]),
        organicApplications: z.array(z.any()).optional().default([]),
      })
      .optional(),
  }),
  bagWeightKg: z.number().positive().nullable().optional(),
});
