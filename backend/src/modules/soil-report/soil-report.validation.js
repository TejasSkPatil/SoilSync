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
  SOIL_PARAMETER_DICTIONARY,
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
          message: 'Password-protected PDF files cannot be processed. Please upload an unlocked PDF or image.',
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

export function validateMeasurementValue(key, value, unit) {
  const warnings = [];
  const errors = [];
  const def = SOIL_PARAMETER_DICTIONARY.find((d) => d.key === key);

  if (value === null || value === undefined || value === '') {
    return { valid: true, warnings, errors };
  }

  if (def && def.isNumeric) {
    const num = Number(value);
    if (Number.isNaN(num) || !Number.isFinite(num)) {
      errors.push(`${def.displayName} must be a valid number.`);
      return { valid: false, warnings, errors };
    }

    if (def.min !== undefined && num < def.min) {
      errors.push(`${def.displayName} cannot be less than ${def.min}.`);
    }
    if (def.max !== undefined && num > def.max) {
      errors.push(`${def.displayName} cannot exceed ${def.max}.`);
    }
    if (unit === '%' && (num < 0 || num > 100)) {
      errors.push(`${def.displayName} percentage must be between 0 and 100.`);
    }
    if (key !== 'ph' && num === 0) {
      warnings.push(`${def.displayName} is 0; please confirm this is an actual measured value.`);
    }
  }

  if (unit) {
    const unitInfo = normalizeUnit(unit);
    if (!unitInfo.isKnown) {
      warnings.push(`Unknown measurement unit "${unit}"; please confirm before continuing.`);
    }
  } else if (key !== 'ph' && def?.isNumeric) {
    warnings.push(`Measurement unit is missing for ${def.displayName}; please confirm the unit.`);
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}

export const validateReportPayloadSchema = z.object({
  parameters: z
    .array(
      z.object({
        key: z.string().min(1),
        value: z.union([z.number(), z.string(), z.null()]),
        unit: z.string().nullable().optional(),
        originalValue: z.union([z.number(), z.string(), z.null()]).optional(),
        originalUnit: z.string().nullable().optional(),
      })
    )
    .min(1, 'At least one parameter entry is required'),
});
