import { z } from 'zod';

const fraction = z.number().finite().min(0).max(1);
const id = z.string().trim().min(1).max(100);
const text = z.string().max(256).nullish();
const contextText = z.string().max(100).nullish();
const page = z.number().int().positive();
const box = z
  .object({
    x: fraction,
    y: fraction,
    width: fraction.positive(),
    height: fraction.positive(),
  })
  .strict()
  .refine((b) => b.x + b.width <= 1 && b.y + b.height <= 1, 'Box leaves page');

export const sourceEvidenceSchema = z
  .object({
    evidenceId: id,
    cellId: id.nullish(),
    role: z.enum(['name', 'value', 'unit', 'sample', 'basis', 'qualifier']).optional(),
    pageNumber: page,
    originalText: text,
    boundingBox: box.nullish(),
    coordinateSystem: z.literal('normalized').default('normalized'),
    origin: z.literal('top-left').default('top-left'),
    rotation: z.number().finite().min(0).lt(360).nullish(),
    ocrConfidence: fraction.nullish(),
  })
  .strict();

const candidate = z.object({
  key: text,
  originalLabel: z
    .string()
    .max(256)
    .refine((value) => !!value.trim()),
  rawValue: text,
  numericValue: z.number().finite().nullish(),
  originalUnit: contextText,
  basis: contextText,
  measurementType: contextText,
  qualifier: contextText,
  laboratoryStatus: contextText,
  sourcePage: page.nullish(),
  unreadableOrAmbiguous: z.boolean().nullish(),
  confidence: fraction.nullish(),
  evidence: z.array(sourceEvidenceSchema).max(12).default([]),
});

const sample = z.object({
  sampleIndex: page.max(100).optional(),
  sampleLabel: text,
  parameters: z.array(candidate).max(200),
});

export const providerResultSchema = z
  .object({
    data: z.object({
      documentType: z.enum(['soil_test_report', 'soil_health_card', 'unsupported_document']),
      language: text,
      reportMetadata: z
        .object({
          sampleDate: text,
          reportDate: text,
          laboratoryName: text,
          reportNumber: text,
          testingMethod: text,
          samplingDepth: text,
          cropMentioned: text,
        })
        .nullish(),
      samples: z.array(sample).max(100),
    }),
    metadata: z
      .object({ model: id.optional(), promptVersion: id.optional(), schemaVersion: id.optional() })
      .default({}),
    warnings: z.array(z.string().max(256)).max(20).default([]),
  })
  .superRefine(({ data }, ctx) => {
    const indices = new Set();
    let total = 0;
    for (const [i, item] of data.samples.entries()) {
      const index = item.sampleIndex ?? i + 1;
      total += item.parameters.length;
      if (indices.has(index) || total > 1000) {
        ctx.addIssue({ code: 'custom', message: 'Invalid sample collection' });
        return;
      }
      indices.add(index);
    }
  });
