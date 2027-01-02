import { fileTypeFromBuffer } from 'file-type';
import { PDFDocument } from 'pdf-lib';
import { imageSize } from 'image-size';
import { z } from 'zod';
import { envConfig } from '../../config/index.js';
import { ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_IMAGE_HEIGHT,
  MAX_IMAGE_WIDTH,
  resolveSoilParameterDefinition,
  isUnitCompatible,
  normalizeUnit,
} from './soil-report.constants.js';

export class SoilReportValidationError extends Error {
  constructor({ code, message, statusCode = HTTP_STATUS.BAD_REQUEST, details }) {
    super(message);
    this.name = 'SoilReportValidationError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export async function validateUploadedReportFile(file) {
  if (!file) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.FILE_REQUIRED,
      message: 'Please select a soil report file to upload.',
      statusCode: HTTP_STATUS.BAD_REQUEST,
    });
  }

  if (!file.buffer || file.size === 0 || file.buffer.length === 0) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.EMPTY_FILE,
      message: 'The uploaded file is empty. Please choose a valid soil report.',
      statusCode: HTTP_STATUS.BAD_REQUEST,
    });
  }

  if (file.size > envConfig.maxUploadSizeBytes) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.FILE_TOO_LARGE,
      message: 'Your report exceeds the supported file size. Please choose a smaller file.',
      statusCode: HTTP_STATUS.PAYLOAD_TOO_LARGE,
    });
  }

  const detected = await fileTypeFromBuffer(file.buffer);
  if (!detected || !ALLOWED_UPLOAD_MIME_TYPES.includes(detected.mime)) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.INVALID_FILE_TYPE,
      message: 'Please upload a PDF, JPG or PNG soil report.',
      statusCode: HTTP_STATUS.BAD_REQUEST,
    });
  }

  let pageCount = null;
  if (detected.mime === 'application/pdf') {
    try {
      const pdfDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
      pageCount = pdfDoc.getPageCount();
    } catch (err) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('encrypted') || msg.includes('password')) {
        throw new SoilReportValidationError({
          code: ERROR_CODES.PASSWORD_PROTECTED_PDF,
          message:
            'Password-protected PDF files cannot be processed. Please upload an unlocked PDF or image.',
          statusCode: HTTP_STATUS.BAD_REQUEST,
        });
      }
      throw new SoilReportValidationError({
        code: ERROR_CODES.CORRUPTED_FILE,
        message: 'The uploaded PDF appears to be corrupted or unreadable.',
        statusCode: HTTP_STATUS.BAD_REQUEST,
      });
    }

    if (pageCount > envConfig.maxPdfPages) {
      throw new SoilReportValidationError({
        code: ERROR_CODES.PDF_PAGE_LIMIT_EXCEEDED,
        message: `Your PDF has ${pageCount} pages, which exceeds the ${envConfig.maxPdfPages}-page limit.`,
        statusCode: HTTP_STATUS.BAD_REQUEST,
      });
    }
  } else {
    try {
      const dimensions = imageSize(file.buffer);
      if (
        !dimensions.width ||
        !dimensions.height ||
        dimensions.width > MAX_IMAGE_WIDTH ||
        dimensions.height > MAX_IMAGE_HEIGHT
      ) {
        throw new SoilReportValidationError({
          code: ERROR_CODES.CORRUPTED_FILE,
          message: 'The uploaded image dimensions are invalid or exceed supported limits.',
          statusCode: HTTP_STATUS.BAD_REQUEST,
        });
      }
    } catch (err) {
      if (err instanceof SoilReportValidationError) throw err;
      throw new SoilReportValidationError({
        code: ERROR_CODES.CORRUPTED_FILE,
        message: 'The uploaded image appears to be corrupted or unreadable.',
        statusCode: HTTP_STATUS.BAD_REQUEST,
      });
    }
  }

  return {
    mimeType: detected.mime,
    extension: detected.ext,
    pageCount,
  };
}

export function validateMeasurementValue(
  key,
  value,
  unit,
  def = resolveSoilParameterDefinition(key, key),
  unitInfo = normalizeUnit(unit),
) {
  const warnings = [];
  const errors = [];

  if (value === null || value === undefined || value === '') {
    return { valid: true, warnings, errors };
  }

  if (def?.isNumeric) {
    const num = Number(value);
    if (
      !Number.isFinite(num) ||
      (typeof value === 'string' && !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))
    ) {
      errors.push(`${def.displayName} must be a valid number.`);
      return { valid: false, warnings, errors };
    }

    if (def.min !== undefined && num < def.min) {
      errors.push(`${def.displayName} cannot be less than ${def.min}.`);
    }
    if (def.max !== undefined && num > def.max) {
      errors.push(`${def.displayName} cannot exceed ${def.max}.`);
    }
    if (unitInfo.unit === '%' && (num < 0 || num > 100)) {
      errors.push(`${def.displayName} percentage must be between 0 and 100.`);
    }
    if (def.key !== 'ph' && num === 0) {
      warnings.push(`${def.displayName} is 0; please confirm this is an actual measured value.`);
    }
  }

  if (!def) {
    warnings.push('Unknown parameter. Review before use.');
  } else if (!isUnitCompatible(def, unitInfo.unit)) {
    warnings.push(
      !unitInfo.unit
        ? 'Measurement unit is missing for ' + def.displayName
        : unitInfo.isKnown
          ? 'Incompatible measurement unit for ' + def.displayName
          : 'Unknown measurement unit. Please confirm.',
    );
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}

const reviewText = z.string().max(256).nullish();
const reviewValue = z.union([z.number().finite(), z.string().max(256), z.null()]);
const reviewId = z.string().trim().min(1).max(100);
const additionalParamSchema = z.object({
  key: reviewId.optional(),
  originalLabel: z.string().trim().min(1).max(120),
  value: reviewValue,
  unit: reviewText,
  sampleId: reviewId.optional(),
  readingId: reviewId.optional(),
});

export const validateReportPayloadSchema = z
  .object({
    selectedSampleId: reviewId.optional(),
    confirmed: z.boolean().optional(),
    excludedReadingIds: z.array(reviewId).max(100).optional(),
    additionalParameters: z.array(additionalParamSchema).max(50).optional(),
    parameters: z
      .array(
        z.object({
          key: reviewId,
          value: reviewValue,
          unit: reviewText,
          originalValue: reviewValue.optional(),
          originalUnit: reviewText,
          sampleId: reviewId.optional(),
          readingId: reviewId.optional(),
          originalValueText: reviewText,
          originalLabel: reviewText,
          basis: reviewText,
          originalBasis: reviewText,
          fraction: reviewText,
          qualifier: reviewText,
          laboratoryStatus: reviewText,
          measurementType: z
            .enum(['measured', 'available', 'total', 'exchangeable', 'measurement', 'result'])
            .nullish(),
          evidenceIds: z.array(reviewId).max(12).optional(),
          sourcePage: z.number().int().positive().nullish(),
        }),
      )
      .min(1)
      .max(200),
  })
  .refine(({ parameters }) => {
    const ids = parameters.map((p) => p.readingId).filter(Boolean);
    return (
      new Set(ids).size === ids.length &&
      new Set(parameters.map((p) => p.sampleId).filter(Boolean)).size <= 1
    );
  }, 'Review one sample at a time with unique reading IDs.');
