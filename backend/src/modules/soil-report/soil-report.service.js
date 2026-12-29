import { extractSoilReportFromBuffer } from '../../integrations/gemini/gemini.service.js';
import { ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';
import {
  EXTRACTION_STATUS,
  VERIFICATION_STATUS,
  normalizeUnit,
  resolveSoilParameterDefinition,
} from './soil-report.constants.js';
import { mapGeminiExtractionToResponse } from './soil-report.mapper.js';
import { geminiRawExtractionSchema } from './soil-report.schema.js';
import {
  SoilReportValidationError,
  validateMeasurementValue,
  validateUploadedReportFile,
} from './soil-report.validation.js';

export async function extractSoilReport({ file, consent, signal }) {
  const hasConsent = consent === true || consent === 'true';
  if (!hasConsent) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.CONSENT_REQUIRED,
      message: 'Please confirm permission to process your soil report with Google Gemini.',
      statusCode: HTTP_STATUS.BAD_REQUEST,
    });
  }

  const fileInfo = await validateUploadedReportFile(file);

  const { rawResult, meta } = await extractSoilReportFromBuffer({
    buffer: file.buffer,
    mimeType: fileInfo.mimeType,
    signal,
  });

  const parsed = geminiRawExtractionSchema.safeParse(rawResult);
  if (!parsed.success) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.INVALID_EXTRACTION_RESPONSE,
      message: "We couldn't read some measurements. You can upload a clearer report or enter the values manually.",
      statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
  }

  const mapped = mapGeminiExtractionToResponse(parsed.data);

  if (mapped.extractionStatus === EXTRACTION_STATUS.UNSUPPORTED) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.UNSUPPORTED_DOCUMENT,
      message: 'This document does not appear to be a soil testing report.',
      statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
    });
  }

  return {
    extraction: mapped,
    meta: {
      ...meta,
      fileMimeType: fileInfo.mimeType,
      pageCount: fileInfo.pageCount,
    },
  };
}

export function validateReviewedSoilParameters(parameters) {
  const allErrors = [];
  const allWarnings = [];
  let hasAnyValue = false;

  const validatedParameters = parameters.map((param) => {
    const def = resolveSoilParameterDefinition(param.key, param.key);
    const { unit, isKnown } = normalizeUnit(param.unit);
    const hasVal = param.value !== null && param.value !== undefined && param.value !== '';

    if (hasVal) {
      hasAnyValue = true;
    }

    const check = validateMeasurementValue(param.key, param.value, param.unit);
    allErrors.push(...check.errors);
    allWarnings.push(...check.warnings);

    let verificationStatus = VERIFICATION_STATUS.MISSING;
    if (hasVal) {
      if (!check.valid) {
        verificationStatus = VERIFICATION_STATUS.INVALID;
      } else if (param.unit && !isKnown) {
        verificationStatus = VERIFICATION_STATUS.AMBIGUOUS;
      } else if (
        param.originalValue !== undefined &&
        (param.value !== param.originalValue || param.unit !== param.originalUnit)
      ) {
        verificationStatus = VERIFICATION_STATUS.CORRECTED;
      } else {
        verificationStatus = VERIFICATION_STATUS.VERIFIED;
      }
    }

    return {
      key: def ? def.key : param.key,
      value: hasVal && def?.isNumeric ? Number(param.value) : param.value ?? null,
      unit: unit ?? param.unit ?? null,
      verificationStatus,
      warnings: check.warnings,
      errors: check.errors,
    };
  });

  if (!hasAnyValue) {
    allErrors.push('At least one soil measurement is required.');
  }

  return {
    valid: allErrors.length === 0,
    parameters: validatedParameters,
    warnings: allWarnings,
    errors: allErrors,
  };
}
