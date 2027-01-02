import { z } from 'zod';

const cellId = z.string().trim().min(1).max(64);
const optionalCellId = cellId.nullish();
const shortText = z.string().trim().max(120).nullish();

export const nvidiaMeasurementSchema = z
  .object({
    parameterKey: z.string().trim().min(1).max(100),
    labelCellId: cellId,
    extraLabelCellIds: z.array(cellId).max(4).optional(),
    valueCellId: optionalCellId,
    unitCellId: optionalCellId,
    tableHeaderCellId: optionalCellId,
    sampleHeaderCellId: optionalCellId,
    unitHeaderCellId: optionalCellId,
    basisCellId: optionalCellId,
    statusCellId: optionalCellId,
    basis: shortText,
    measurementType: z
      .enum([
        'measured',
        'measurement',
        'result',
        'available',
        'total',
        'exchangeable',
        'reference',
        'recommended',
        'status',
      ])
      .nullish(),
    qualifier: z.enum(['<', '>', '<=', '>=', '≤', '≥', 'ND', 'trace']).nullish(),
    laboratoryStatus: shortText,
    valueTextSpan: shortText,
    unitTextSpan: shortText,
    reviewRequired: z.boolean().default(false),
  })
  .strict();

export const nvidiaSampleSchema = z
  .object({
    sampleRef: z.string().trim().min(1).max(64),
    sampleLabel: shortText,
    sampleHeaderCellId: optionalCellId,
    measurements: z.array(nvidiaMeasurementSchema).max(200),
  })
  .strict();

export const nvidiaUnrecognizedMeasurementSchema = z
  .object({
    labelCellId: cellId,
    valueCellId: optionalCellId,
    unitCellId: optionalCellId,
    sampleRef: shortText,
    reason: z.string().trim().max(200).nullish(),
  })
  .strict();

export const nvidiaExtractionResponseSchema = z
  .object({
    documentType: z.enum(['soil_report', 'soil_test_report', 'soil_health_card', 'unsupported_document']),
    language: z.string().trim().max(64).nullish(),
    reportMetadata: z
      .object({
        sampleDate: shortText,
        reportDate: shortText,
        laboratoryName: shortText,
        reportNumber: shortText,
        testingMethod: shortText,
        samplingDepth: shortText,
        cropMentioned: shortText,
      })
      .nullish(),
    samples: z.array(nvidiaSampleSchema).max(100),
    unrecognizedMeasurements: z.array(nvidiaUnrecognizedMeasurementSchema).max(100).default([]),
    warnings: z.array(z.string().trim().max(256)).max(25).default([]),
  })
  .strict();

export function buildNvidiaJsonSchemaFormat() {
  return {
    type: 'json_schema',
    json_schema: {
      name: 'soil_report_extraction',
      strict: true,
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['documentType', 'language', 'reportMetadata', 'samples', 'unrecognizedMeasurements', 'warnings'],
        properties: {
          documentType: {
            type: 'string',
            enum: ['soil_report', 'soil_test_report', 'soil_health_card', 'unsupported_document'],
          },
          language: { type: ['string', 'null'] },
          reportMetadata: { type: ['object', 'null'], additionalProperties: true },
          samples: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['sampleRef', 'sampleLabel', 'measurements'],
              properties: {
                sampleRef: { type: 'string' },
                sampleLabel: { type: ['string', 'null'] },
                sampleHeaderCellId: { type: ['string', 'null'] },
                measurements: {
                  type: 'array',
                  items: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['parameterKey', 'labelCellId', 'valueCellId', 'unitCellId', 'reviewRequired'],
                    properties: {
                      parameterKey: { type: 'string' },
                      labelCellId: { type: 'string' },
                      valueCellId: { type: ['string', 'null'] },
                      unitCellId: { type: ['string', 'null'] },
                      basis: { type: ['string', 'null'] },
                      measurementType: {
                        type: ['string', 'null'],
                        enum: ['measured', 'measurement', 'result', 'available', 'total', 'exchangeable', 'reference', 'recommended', 'status', null],
                      },
                      qualifier: {
                        type: ['string', 'null'],
                        enum: ['<', '>', '<=', '>=', '≤', '≥', 'ND', 'trace', null],
                      },
                      laboratoryStatus: { type: ['string', 'null'] },
                      reviewRequired: { type: 'boolean' },
                    },
                  },
                },
              },
            },
          },
          unrecognizedMeasurements: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['labelCellId'],
              properties: {
                labelCellId: { type: 'string' },
                valueCellId: { type: ['string', 'null'] },
                unitCellId: { type: ['string', 'null'] },
                sampleRef: { type: ['string', 'null'] },
                reason: { type: ['string', 'null'] },
              },
            },
          },
          warnings: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  };
}
