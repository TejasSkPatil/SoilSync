import { Type } from '@google/genai';

export const SOIL_EXTRACTION_SCHEMA_VERSION = '1.0';

export const SOIL_EXTRACTION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: ['documentType', 'samples'],
  properties: {
    documentType: {
      type: Type.STRING,
      description: 'soil_test_report, soil_health_card, or unsupported_document',
    },
    language: {
      type: Type.STRING,
      nullable: true,
    },
    reportMetadata: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        sampleDate: { type: Type.STRING, nullable: true },
        reportDate: { type: Type.STRING, nullable: true },
        laboratoryName: { type: Type.STRING, nullable: true },
        testingMethod: { type: Type.STRING, nullable: true },
        samplingDepth: { type: Type.STRING, nullable: true },
        cropMentioned: { type: Type.STRING, nullable: true },
      },
    },
    samples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ['sampleIndex', 'parameters'],
        properties: {
          sampleIndex: { type: Type.INTEGER },
          sampleLabel: { type: Type.STRING, nullable: true },
          parameters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              required: ['originalLabel'],
              properties: {
                key: { type: Type.STRING, nullable: true },
                originalLabel: { type: Type.STRING },
                rawValue: { type: Type.STRING, nullable: true },
                numericValue: { type: Type.NUMBER, nullable: true },
                originalUnit: { type: Type.STRING, nullable: true },
                basis: { type: Type.STRING, nullable: true },
                measurementType: { type: Type.STRING, nullable: true },
                qualifier: { type: Type.STRING, nullable: true },
                laboratoryStatus: { type: Type.STRING, nullable: true },
                sourcePage: { type: Type.INTEGER, nullable: true },
                unreadableOrAmbiguous: { type: Type.BOOLEAN, nullable: true },
              },
            },
          },
        },
      },
    },
  },
};
