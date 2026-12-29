import {
  CORE_SOIL_PARAMETER_KEYS,
  EXTRACTION_STATUS,
  VERIFICATION_STATUS,
  normalizeUnit,
  resolveSoilParameterDefinition,
} from './soil-report.constants.js';
import { validateMeasurementValue } from './soil-report.validation.js';

export function mapGeminiExtractionToResponse(validatedGemini) {
  const isUnsupported = validatedGemini.documentType === 'unsupported_document';

  if (isUnsupported) {
    return {
      documentType: 'unsupported_document',
      language: validatedGemini.language ?? null,
      extractionStatus: EXTRACTION_STATUS.UNSUPPORTED,
      reportMetadata: {
        sampleDate: null,
        reportDate: null,
        laboratoryName: null,
        testingMethod: null,
        samplingDepth: null,
        cropMentioned: null,
      },
      samples: [],
    };
  }

  let hasAnyWarningOrAmbiguous = false;
  let totalDetected = 0;

  const samples = (validatedGemini.samples || []).map((rawSample, idx) => {
    const seenKeys = new Set();
    const mappedParameters = [];
    const sampleWarnings = [];

    for (const rawParam of rawSample.parameters || []) {
      const def = resolveSoilParameterDefinition(rawParam.key, rawParam.originalLabel);
      const key = def ? def.key : (rawParam.key || rawParam.originalLabel).toLowerCase().replace(/\s+/g, '_');
      const displayName = def ? def.displayName : rawParam.originalLabel;

      const { unit, isKnown: unitIsKnown } = normalizeUnit(rawParam.originalUnit);
      const value =
        rawParam.numericValue !== undefined && rawParam.numericValue !== null
          ? rawParam.numericValue
          : rawParam.rawValue ?? null;

      const warnings = [];
      let verificationStatus = VERIFICATION_STATUS.UNVERIFIED;

      if (rawParam.unreadableOrAmbiguous) {
        verificationStatus = VERIFICATION_STATUS.AMBIGUOUS;
        warnings.push('Value was flagged as ambiguous or difficult to read; please verify against your report.');
      }

      if (value === null || value === '') {
        verificationStatus = VERIFICATION_STATUS.MISSING;
        warnings.push('This measurement was not found or could not be read.');
      } else {
        const valCheck = validateMeasurementValue(key, value, rawParam.originalUnit);
        if (!valCheck.valid) {
          verificationStatus = VERIFICATION_STATUS.INVALID;
          warnings.push(...valCheck.errors);
        } else if (valCheck.warnings.length > 0 || (rawParam.originalUnit && !unitIsKnown)) {
          if (verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
            verificationStatus = VERIFICATION_STATUS.AMBIGUOUS;
          }
          warnings.push(...valCheck.warnings);
        }
      }

      if (seenKeys.has(key)) {
        warnings.push('Duplicate measurement detected for this parameter in the same sample.');
        if (verificationStatus === VERIFICATION_STATUS.UNVERIFIED) {
          verificationStatus = VERIFICATION_STATUS.AMBIGUOUS;
        }
      }
      seenKeys.add(key);

      if (warnings.length > 0) {
        hasAnyWarningOrAmbiguous = true;
      }
      if (value !== null && value !== '') {
        totalDetected++;
      }

      mappedParameters.push({
        key,
        displayName,
        originalLabel: rawParam.originalLabel,
        rawValue: rawParam.rawValue ?? (value !== null ? String(value) : null),
        value,
        unit: key === 'ph' && !unit ? 'pH' : unit,
        originalUnit: rawParam.originalUnit ?? null,
        basis: rawParam.basis ?? null,
        measurementType: rawParam.measurementType ?? 'measured',
        qualifier: rawParam.qualifier ?? null,
        laboratoryStatus: rawParam.laboratoryStatus ?? null,
        sourcePage: rawParam.sourcePage ?? null,
        source: 'gemini',
        verificationStatus,
        warnings,
      });
    }

    const missingParameters = CORE_SOIL_PARAMETER_KEYS.filter((k) => !seenKeys.has(k));
    if (samplesNeedReview(mappedParameters, missingParameters)) {
      sampleWarnings.push('Some core soil parameters are missing or require your review.');
    }

    return {
      sampleIndex: rawSample.sampleIndex || idx + 1,
      sampleLabel: rawSample.sampleLabel ?? `Sample ${idx + 1}`,
      parameters: mappedParameters,
      missingParameters,
      warnings: sampleWarnings,
    };
  });

  let extractionStatus = EXTRACTION_STATUS.EXTRACTED;
  if (totalDetected === 0) {
    extractionStatus = EXTRACTION_STATUS.FAILED;
  } else if (hasAnyWarningOrAmbiguous || samples.some((s) => s.missingParameters.length > 0)) {
    extractionStatus = EXTRACTION_STATUS.NEEDS_REVIEW;
  }

  return {
    documentType: validatedGemini.documentType || 'soil_test_report',
    language: validatedGemini.language ?? null,
    extractionStatus,
    reportMetadata: {
      sampleDate: validatedGemini.reportMetadata?.sampleDate ?? null,
      reportDate: validatedGemini.reportMetadata?.reportDate ?? null,
      laboratoryName: validatedGemini.reportMetadata?.laboratoryName ?? null,
      testingMethod: validatedGemini.reportMetadata?.testingMethod ?? null,
      samplingDepth: validatedGemini.reportMetadata?.samplingDepth ?? null,
      cropMentioned: validatedGemini.reportMetadata?.cropMentioned ?? null,
    },
    samples,
  };
}

function samplesNeedReview(parameters, missingParameters) {
  return (
    missingParameters.length > 0 ||
    parameters.some((p) => p.verificationStatus !== VERIFICATION_STATUS.UNVERIFIED)
  );
}
