import { cropNameSchema } from '../../shared/crop-name.js';
import { z } from 'zod';
import { convertArea } from '../../shared/units/unit-converter.js';

const text = z.string().trim().max(100).nullish();
const quantity = z.number().finite().nonnegative().max(1e9).nullish();
const amount = z.object({ value: quantity, unit: text });
const application = z.object({
  product: text, manureType: text, quantity, unit: text, bagWeightKg: quantity,
  approximateWeightKg: quantity, areaCovered: amount.nullish(), applicationPeriod: text,
  samplingRelation: text,
});
const applied = z.union([z.boolean(), z.literal('unknown')]).nullish();
const reading = z.object({
  key: z.string().trim().min(1).max(60),
  value: z.union([z.number().finite(), z.string().trim().max(80)]).nullish(),
  unit: text, basis: text, fraction: text, qualifier: text, laboratoryStatus: text, verificationStatus: text,
});
const parameter = z.preprocess(input => {
  if (!input?.measurement || typeof input.measurement !== 'object') return input;
  const { key, measurement, laboratoryStatus } = input;
  return { ...measurement, key, laboratoryStatus };
}, reading);

// Only allow agronomic fields into the provider prompt and the trusted snapshot.
export const agronomyContextSchema = z.object({
  farmingContext: z.object({
    crop: z.object({
      type: cropNameSchema, stage: text, variety: text, sowingDate: text,
      targetYield: amount.nullish(),
    }),
    farm: z.object({
      area: amount.refine(({ value, unit }) => convertArea(value, unit).areaHectares > 0,
        'Enter a positive area in acres or hectares.'),
      location: z.object({ state: text, district: text }),
      season: text, rainfallConditions: text,
    }),
    irrigation: z.object({
      method: text, frequency: text, waterAvailability: text, drainage: text, source: text,
    }).optional(),
    soil: z.object({
      selectedSampleIndex: z.number().int().min(1).max(100).default(1),
      texture: text, soilType: text,
      verifiedParameters: z.array(parameter).min(1).max(80)
        .refine(rows => rows.some(row => row.value != null && row.value !== ''), 'Verify a soil reading first.'),
    }),
    history: z.object({
      previousCrop: z.union([cropNameSchema, z.literal('unknown')]).nullish(), residueHandling: text, fallowDuration: text,
      fertilizerApplied: applied, organicManureApplied: applied,
      fertilizerApplications: z.array(application).max(40).default([]),
      organicApplications: z.array(application).max(40).default([]),
    }).optional(),
    farmingProblems: z.array(z.string().trim().max(120)).max(40).optional(),
    dataQuality: z.object({
      questionnaireComplete: z.boolean().optional(), missingFields: z.array(text).max(100).optional(),
    }).optional(),
  }),
});
