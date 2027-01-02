import { envConfig } from '../../config/index.js';
import { resolveExtractionProvider } from './extraction/extraction-provider.js';
import { runExtraction } from './extraction/extraction-orchestrator.js';
import { ERROR_CODES, HTTP_STATUS } from '../../shared/index.js';
import {
  VERIFICATION_STATUS,
  normalizeUnit,
  isUnitCompatible,
  resolveSoilParameterDefinition,
} from './soil-report.constants.js';
import {
  SoilReportValidationError,
  validateMeasurementValue,
  validateUploadedReportFile,
} from './soil-report.validation.js';

export function getExtractionProviderInfo() {
  const { name, displayName } = resolveExtractionProvider(envConfig.soilExtractionProvider);
  return { name, displayName };
}

export async function extractSoilReport({ file, consent, consentProvider, signal }) {
  const hasConsent = consent === true || consent === 'true';
  // Older uploads consented specifically to the original provider.
  const expectedProvider = consentProvider === undefined ? 'gemini' : consentProvider;
  if (!hasConsent || expectedProvider !== envConfig.soilExtractionProvider) {
    throw new SoilReportValidationError({
      code: ERROR_CODES.CONSENT_REQUIRED,
      message:
        'Please confirm permission to process your soil report with the configured extraction provider.',
      statusCode: HTTP_STATUS.BAD_REQUEST,
    });
  }

  const fileInfo = await validateUploadedReportFile(file);

  return runExtraction({ document: { ...fileInfo, buffer: file.buffer }, signal });
}

export function validateReviewedSoilParameters(parameters) {
  const allErrors = [];
  const allWarnings = [];
  let hasAnyValue = false;

  const validatedParameters = parameters.map((param) => {
    const def = resolveSoilParameterDefinition(param.key, param.key);
    const unitInfo = normalizeUnit(param.unit);
    const { unit } = unitInfo;
    const hasVal = param.value !== null && param.value !== undefined && param.value !== '';

    if (hasVal) {
      hasAnyValue = true;
    }

    const check = validateMeasurementValue(param.key, param.value, param.unit, def, unitInfo);
    allErrors.push(...check.errors);
    allWarnings.push(...check.warnings);

    const value =
      hasVal && def?.isNumeric && check.valid ? Number(param.value) : hasVal ? param.value : null;
    const corrected =
      param.originalValue !== undefined &&
      (value !== param.originalValue || unit !== normalizeUnit(param.originalUnit).unit);
    let verificationStatus = VERIFICATION_STATUS.MISSING;
    if (hasVal) {
      if (!check.valid) {
        verificationStatus = VERIFICATION_STATUS.INVALID;
      } else if (!isUnitCompatible(def, unit)) {
        verificationStatus = VERIFICATION_STATUS.AMBIGUOUS;
      } else if (corrected) {
        verificationStatus = VERIFICATION_STATUS.CORRECTED;
      } else {
        // Legacy clients use verified for a successful value check. An ID
        // supplied by the browser cannot authenticate an extracted reading.
        verificationStatus =
          param.readingId || param.sampleId || param.evidenceIds
            ? VERIFICATION_STATUS.UNVERIFIED
            : VERIFICATION_STATUS.VERIFIED;
      }
    }

    return {
      ...param,
      provenanceTrusted: false,
      corrected,
      key: def ? def.key : param.key,
      value,
      unit,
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
